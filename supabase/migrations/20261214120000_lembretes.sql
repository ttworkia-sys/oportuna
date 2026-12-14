-- Lembretes pessoais da Oportuna, com avisos por e-mail e push.
--
-- Privacidade: todas as tabelas têm RLS (Row Level Security). Cada pessoa só
-- lê e altera as próprias linhas, mesmo que alguém mexa no código do site.
-- Os avisos são calculados e enviados só pelo servidor (função enviar-avisos),
-- que usa a chave secreta "service_role" e nunca fica no navegador.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------------
-- Lembretes
-- ---------------------------------------------------------------------------

create type public.categoria_lembrete as enum ('vestibular', 'curso', 'inscricao', 'prova', 'outro');

create table public.lembretes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),
  data date not null,
  hora time,
  categoria public.categoria_lembrete not null default 'outro',
  descricao text check (descricao is null or char_length(descricao) <= 1000),
  link text check (link is null or (link ~* '^https?://[^\s]+$' and char_length(link) <= 500)),
  -- Quantos dias antes avisar: 0 = no dia, 1, 3 ou 7.
  avisos smallint[] not null default '{1}'
    check (avisos <@ array[0, 1, 3, 7]::smallint[] and cardinality(avisos) <= 4),
  avisos_ativos boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index lembretes_user_data_idx on public.lembretes (user_id, data);
create index lembretes_data_idx on public.lembretes (data) where avisos_ativos;

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger lembretes_atualizado_em before update on public.lembretes
for each row execute function public.tocar_atualizado_em();

-- Ninguém troca o dono de um lembrete.
create function public.bloquear_troca_de_dono() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'Não é possível mudar o dono do lembrete.';
  end if;
  return new;
end;
$$;

create trigger lembretes_dono_fixo before update on public.lembretes
for each row execute function public.bloquear_troca_de_dono();

alter table public.lembretes enable row level security;

create policy "Ver os próprios lembretes" on public.lembretes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Criar os próprios lembretes" on public.lembretes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Editar os próprios lembretes" on public.lembretes
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Excluir os próprios lembretes" on public.lembretes
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.lembretes from anon;
grant select, insert, update, delete on public.lembretes to authenticated;

-- ---------------------------------------------------------------------------
-- Preferências de aviso (desligar tudo, por canal) e token de descadastro
-- ---------------------------------------------------------------------------

create table public.preferencias_aviso (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  email_ativo boolean not null default true,
  push_ativo boolean not null default true,
  token_descadastro uuid not null unique default gen_random_uuid(),
  atualizado_em timestamptz not null default now()
);

create trigger preferencias_atualizado_em before update on public.preferencias_aviso
for each row execute function public.tocar_atualizado_em();

alter table public.preferencias_aviso enable row level security;

create policy "Ver as próprias preferências" on public.preferencias_aviso
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Criar as próprias preferências" on public.preferencias_aviso
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Editar as próprias preferências" on public.preferencias_aviso
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.preferencias_aviso from anon, authenticated;
-- O token de descadastro só é criado pelo banco; o site não consegue trocá-lo.
grant select (user_id, email_ativo, push_ativo, atualizado_em) on public.preferencias_aviso to authenticated;
grant insert (user_id, email_ativo, push_ativo) on public.preferencias_aviso to authenticated;
grant update (email_ativo, push_ativo) on public.preferencias_aviso to authenticated;

-- Link de descadastro do e-mail: qualquer pessoa com o token (que só aparece
-- no e-mail daquela conta) desliga os avisos por e-mail dessa conta.
create function public.descadastrar_email(token uuid) returns boolean
language sql security definer set search_path = '' as $$
  with alterado as (
    update public.preferencias_aviso set email_ativo = false
    where token_descadastro = token
    returning 1
  )
  select exists (select 1 from alterado);
$$;

revoke all on function public.descadastrar_email(uuid) from public;
grant execute on function public.descadastrar_email(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Inscrições de push (um registro por navegador/aparelho)
-- ---------------------------------------------------------------------------

create table public.inscricoes_push (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  criado_em timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.inscricoes_push enable row level security;

create policy "Ver as próprias inscrições de push" on public.inscricoes_push
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Criar as próprias inscrições de push" on public.inscricoes_push
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Excluir as próprias inscrições de push" on public.inscricoes_push
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.inscricoes_push from anon;
grant select, insert, delete on public.inscricoes_push to authenticated;

-- ---------------------------------------------------------------------------
-- Registro do que já foi enviado (para nunca repetir um aviso)
-- ---------------------------------------------------------------------------

create table public.avisos_enviados (
  id bigint generated always as identity primary key,
  lembrete_id uuid not null references public.lembretes (id) on delete cascade,
  dias_antes smallint not null,
  -- A data do lembrete no momento do envio: se a pessoa mudar a data,
  -- os avisos da data nova são outros e serão enviados normalmente.
  data_lembrete date not null,
  canal text not null check (canal in ('email', 'push')),
  enviado_em timestamptz not null default now(),
  unique (lembrete_id, dias_antes, data_lembrete, canal)
);

-- RLS ligado e nenhuma regra: só o servidor (service_role) mexe aqui.
alter table public.avisos_enviados enable row level security;
revoke all on public.avisos_enviados from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Cálculo dos avisos (fuso America/Sao_Paulo)
-- ---------------------------------------------------------------------------

-- Horário (em São Paulo) em que um aviso sai: 8h do dia do aviso.
-- Exceção: aviso "no dia" de um compromisso antes das 10h sai 2h antes dele.
create function public.horario_do_aviso(data date, hora time, dias_antes smallint)
returns timestamp language sql immutable set search_path = '' as $$
  select (data - dias_antes) + case
    when dias_antes = 0 and hora is not null and hora < time '10:00'
      then greatest(hora - interval '2 hours', time '00:00')
    else time '08:00'
  end;
$$;

-- Avisos que precisam sair agora. Só considera avisos do dia de hoje (em São
-- Paulo): um aviso de "7 dias antes" criado com 2 dias de antecedência não é
-- enviado atrasado. Edição e exclusão valem na hora, porque tudo é calculado
-- a partir do lembrete como ele está agora.
create function public.avisos_pendentes(agora timestamptz default now())
returns table (
  lembrete_id uuid,
  user_id uuid,
  email text,
  titulo text,
  data date,
  hora time,
  categoria public.categoria_lembrete,
  descricao text,
  link text,
  dias_antes smallint,
  enviar_email boolean,
  enviar_push boolean,
  token_descadastro uuid
)
language sql stable security definer set search_path = '' as $$
  select * from (
  with base as (
    select
      l.*,
      d.dias_antes,
      u.email::text as email,
      coalesce(p.email_ativo, true) as email_ativo,
      coalesce(p.push_ativo, true) as push_ativo,
      p.token_descadastro,
      (agora at time zone 'America/Sao_Paulo') as agora_local
    from public.lembretes l
    cross join lateral unnest(l.avisos) as d(dias_antes)
    join auth.users u on u.id = l.user_id
    left join public.preferencias_aviso p on p.user_id = l.user_id
    where l.avisos_ativos
      and u.email_confirmed_at is not null
      and l.data between (agora at time zone 'America/Sao_Paulo')::date
                     and (agora at time zone 'America/Sao_Paulo')::date + 7
  )
  select
    b.id, b.user_id, b.email, b.titulo, b.data, b.hora, b.categoria, b.descricao, b.link, b.dias_antes,
    b.email_ativo and b.token_descadastro is not null and not exists (
      select 1 from public.avisos_enviados e
      where e.lembrete_id = b.id and e.dias_antes = b.dias_antes and e.data_lembrete = b.data and e.canal = 'email'
    ) as enviar_email,
    b.push_ativo and exists (
      select 1 from public.inscricoes_push s where s.user_id = b.user_id
    ) and not exists (
      select 1 from public.avisos_enviados e
      where e.lembrete_id = b.id and e.dias_antes = b.dias_antes and e.data_lembrete = b.data and e.canal = 'push'
    ) as enviar_push,
    b.token_descadastro
  from base b
  where (b.data - b.dias_antes) = b.agora_local::date
    and public.horario_do_aviso(b.data, b.hora, b.dias_antes) <= b.agora_local
    -- Compromisso com horário que já passou: não avisa mais.
    and (b.hora is null or b.data + b.hora > b.agora_local)
  ) pendentes
  where pendentes.enviar_email or pendentes.enviar_push;
$$;

-- Reserva um envio antes de mandar. Se outra execução já reservou, devolve
-- false e o aviso não sai de novo.
create function public.reservar_aviso(lembrete uuid, dias smallint, data_lembrete date, canal text)
returns boolean language sql security definer set search_path = '' as $$
  with nova as (
    insert into public.avisos_enviados (lembrete_id, dias_antes, data_lembrete, canal)
    values (lembrete, dias, data_lembrete, canal)
    on conflict do nothing
    returning 1
  )
  select exists (select 1 from nova);
$$;

-- Desfaz a reserva quando o envio falhou, para tentar de novo na próxima hora.
create function public.liberar_aviso(lembrete uuid, dias smallint, data_lembrete date, canal text)
returns void language sql security definer set search_path = '' as $$
  delete from public.avisos_enviados e
  where e.lembrete_id = lembrete and e.dias_antes = dias
    and e.data_lembrete = liberar_aviso.data_lembrete and e.canal = liberar_aviso.canal;
$$;

-- Garante preferências (e o token de descadastro) para quem tem lembrete.
create function public.garantir_preferencias() returns void
language sql security definer set search_path = '' as $$
  insert into public.preferencias_aviso (user_id)
  select distinct l.user_id from public.lembretes l
  on conflict (user_id) do nothing;
$$;

revoke all on function public.avisos_pendentes(timestamptz) from public, anon, authenticated;
revoke all on function public.reservar_aviso(uuid, smallint, date, text) from public, anon, authenticated;
revoke all on function public.liberar_aviso(uuid, smallint, date, text) from public, anon, authenticated;
revoke all on function public.garantir_preferencias() from public, anon, authenticated;
grant execute on function public.avisos_pendentes(timestamptz) to service_role;
grant execute on function public.reservar_aviso(uuid, smallint, date, text) to service_role;
grant execute on function public.liberar_aviso(uuid, smallint, date, text) to service_role;
grant execute on function public.garantir_preferencias() to service_role;

-- ---------------------------------------------------------------------------
-- Tarefa agendada: a cada hora, chama a função enviar-avisos.
-- O endereço do projeto e a senha do agendamento ficam no Vault do Supabase
-- (veja supabase/README.md). Sem eles, a tarefa não faz nada.
-- ---------------------------------------------------------------------------

create function public.disparar_avisos() returns void
language plpgsql security definer set search_path = '' as $$
declare
  url text;
  senha text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'oportuna_url_projeto';
  select decrypted_secret into senha from vault.decrypted_secrets where name = 'oportuna_senha_cron';
  if url is null or senha is null then
    raise notice 'Avisos: configure oportuna_url_projeto e oportuna_senha_cron no Vault.';
    return;
  end if;
  perform net.http_post(
    url := rtrim(url, '/') || '/functions/v1/enviar-avisos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-oportuna-cron', senha),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

revoke all on function public.disparar_avisos() from public, anon, authenticated;

select cron.schedule('oportuna-enviar-avisos', '5 * * * *', 'select public.disparar_avisos()');

-- ---------------------------------------------------------------------------
-- LGPD: a pessoa pode excluir a própria conta (e, junto, lembretes, avisos,
-- preferências e inscrições de push, que somem em cascata).
-- ---------------------------------------------------------------------------

create function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Entre na conta para excluí-la.';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
