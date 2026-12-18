-- Oportunidades de todo o Brasil coletadas automaticamente em fontes oficiais.
--
-- - Quem escreve: só a função `coletar-oportunidades` (chave service_role), uma vez por dia.
-- - Quem lê: qualquer visitante, mas só o que está visível (ativa ou encerrada e não oculta).
-- - Repetidas: o mesmo link (chave_url) ou o mesmo título da mesma instituição (chave_titulo)
--   nunca viram duas linhas.
-- - Nada é inventado: título, resumo e link vêm da fonte; prazo só com o trecho de onde saiu.
-- - Para esconder uma oportunidade: SQL Editor > update public.oportunidades_coletadas set oculta = true where slug = '...';

create table public.oportunidades_coletadas (
  id text primary key check (id ~ '^c-[a-f0-9]{12}$'),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  fonte_id text not null check (char_length(fonte_id) <= 60),
  fonte_nome text not null check (char_length(fonte_nome) <= 120),
  fonte_url text not null check (fonte_url ~* '^https://[^\s]+$'),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  resumo text not null check (char_length(resumo) <= 600),
  instituicao text not null check (char_length(btrim(instituicao)) between 1 and 120),
  categoria text not null check (
    categoria in ('vestibulares', 'bolsas', 'cursos', 'eventos', 'competicoes', 'intercambios', 'programas', 'estagios')
  ),
  local text not null check (char_length(local) <= 120),
  uf text check (uf is null or uf ~ '^[A-Z]{2}$'),
  modalidade text check (modalidade is null or modalidade in ('Online', 'Presencial', 'Presencial e online')),
  inscricao_inicio date,
  inscricao_fim date,
  prazo_trecho text check (prazo_trecho is null or char_length(prazo_trecho) <= 400),
  link_oficial text not null check (link_oficial ~* '^https?://[^\s]+$' and char_length(link_oficial) <= 1000),
  chave_url text not null unique,
  chave_titulo text not null unique,
  encerrada_na_fonte boolean not null default false,
  publicado_na_fonte date,
  -- ativa | encerrada (prazo passou ou a fonte avisou) | arquivada (antiga) | removida (link sumiu)
  situacao text not null default 'ativa' check (situacao in ('ativa', 'encerrada', 'arquivada', 'removida')),
  oculta boolean not null default false,
  primeira_coleta timestamptz not null default now(),
  visto_em timestamptz not null default now(),
  link_verificado_em date,
  falhas_link smallint not null default 0,
  check (inscricao_inicio is null or inscricao_fim is null or inscricao_inicio <= inscricao_fim)
);

create index oportunidades_coletadas_visiveis_idx on public.oportunidades_coletadas (primeira_coleta desc)
  where situacao in ('ativa', 'encerrada') and not oculta;
create index oportunidades_coletadas_link_idx on public.oportunidades_coletadas (link_verificado_em nulls first)
  where situacao in ('ativa', 'encerrada');

alter table public.oportunidades_coletadas enable row level security;

create policy "todos veem as oportunidades visíveis" on public.oportunidades_coletadas
  for select to anon, authenticated using (situacao in ('ativa', 'encerrada') and not oculta);

revoke all on public.oportunidades_coletadas from anon, authenticated;
grant select (
  id, slug, fonte_id, fonte_nome, fonte_url, titulo, resumo, instituicao, categoria, local, uf, modalidade,
  inscricao_inicio, inscricao_fim, prazo_trecho, link_oficial, situacao, primeira_coleta, visto_em, link_verificado_em
) on public.oportunidades_coletadas to anon, authenticated;

-- Registro de cada coleta (para acompanhar quais fontes funcionam). Só o servidor vê.
create table public.coletas (
  id bigint generated always as identity primary key,
  feita_em timestamptz not null default now(),
  resumo jsonb not null
);
alter table public.coletas enable row level security;
revoke all on public.coletas from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Gravar o que foi coletado, sem repetir.
-- Se já existe (mesmo link ou mesmo título da mesma instituição), só atualiza:
-- id e slug ficam os mesmos (links e salvos continuam funcionando) e `oculta` nunca muda.
-- ---------------------------------------------------------------------------
create function public.registrar_coletadas(itens jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  existente text;
  novos int := 0;
  atualizados int := 0;
begin
  for r in
    select * from jsonb_to_recordset(itens) as x(
      id text, slug text, fonte_id text, fonte_nome text, fonte_url text, titulo text, resumo text,
      instituicao text, categoria text, local text, uf text, modalidade text, inscricao_inicio date,
      inscricao_fim date, prazo_trecho text, link_oficial text, chave_url text, chave_titulo text,
      encerrada_na_fonte boolean, publicado_na_fonte date
    )
  loop
    select o.id into existente from public.oportunidades_coletadas o
      where o.chave_url = r.chave_url or o.chave_titulo = r.chave_titulo or o.id = r.id
      limit 1;

    if existente is null then
      insert into public.oportunidades_coletadas (
        id, slug, fonte_id, fonte_nome, fonte_url, titulo, resumo, instituicao, categoria, local, uf, modalidade,
        inscricao_inicio, inscricao_fim, prazo_trecho, link_oficial, chave_url, chave_titulo,
        encerrada_na_fonte, publicado_na_fonte
      ) values (
        r.id, r.slug, r.fonte_id, r.fonte_nome, r.fonte_url, r.titulo, r.resumo, r.instituicao, r.categoria, r.local,
        r.uf, r.modalidade, r.inscricao_inicio, r.inscricao_fim, r.prazo_trecho, r.link_oficial, r.chave_url,
        r.chave_titulo, coalesce(r.encerrada_na_fonte, false), r.publicado_na_fonte
      )
      on conflict do nothing;
      if found then novos := novos + 1; end if;
    else
      update public.oportunidades_coletadas o set
        titulo = r.titulo,
        resumo = r.resumo,
        modalidade = coalesce(r.modalidade, o.modalidade),
        -- Prazo: o novo texto vale se trouxer datas; senão fica o que já tinha.
        inscricao_inicio = case when r.inscricao_fim is not null then r.inscricao_inicio else o.inscricao_inicio end,
        inscricao_fim = coalesce(r.inscricao_fim, o.inscricao_fim),
        prazo_trecho = case when r.inscricao_fim is not null then r.prazo_trecho else o.prazo_trecho end,
        encerrada_na_fonte = o.encerrada_na_fonte or coalesce(r.encerrada_na_fonte, false),
        visto_em = now()
      where o.id = existente;
      atualizados := atualizados + 1;
    end if;
  end loop;
  return jsonb_build_object('novos', novos, 'atualizados', atualizados);
end;
$$;

-- ---------------------------------------------------------------------------
-- Situação de cada oportunidade (roda depois de cada coleta, horário de Brasília).
-- ---------------------------------------------------------------------------
create function public.atualizar_situacoes(ref date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  hoje date := coalesce(ref, (now() at time zone 'America/Sao_Paulo')::date);
  encerradas int;
  reabertas int;
  arquivadas int;
begin
  -- Prazo passou, ou a fonte disse que encerrou (sem data que diga o contrário).
  update public.oportunidades_coletadas set situacao = 'encerrada'
    where situacao = 'ativa'
      and (inscricao_fim < hoje or (encerrada_na_fonte and (inscricao_fim is null or inscricao_fim < hoje)));
  get diagnostics encerradas = row_count;

  -- Prazo corrigido pela fonte (data nova no futuro).
  update public.oportunidades_coletadas set situacao = 'ativa'
    where situacao = 'encerrada' and not encerrada_na_fonte and inscricao_fim >= hoje;
  get diagnostics reabertas = row_count;

  -- Saem da lista: encerradas há mais de 60 dias, e sem prazo publicadas há mais de 150 dias
  -- (sem data, não dá para garantir que continuam abertas).
  update public.oportunidades_coletadas set situacao = 'arquivada'
    where (situacao = 'encerrada'
           and coalesce(inscricao_fim, publicado_na_fonte, primeira_coleta::date) < hoje - 60)
       or (situacao = 'ativa' and inscricao_fim is null
           and coalesce(publicado_na_fonte, primeira_coleta::date) < hoje - 150);
  get diagnostics arquivadas = row_count;

  return jsonb_build_object('encerradas', encerradas, 'reabertas', reabertas, 'arquivadas', arquivadas);
end;
$$;

-- Links a conferir (os conferidos há mais tempo primeiro).
create function public.links_para_conferir(quantos int default 40)
returns table (id text, link_oficial text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.link_oficial from public.oportunidades_coletadas o
  where o.situacao in ('ativa', 'encerrada')
    and (o.link_verificado_em is null or o.link_verificado_em < (now() at time zone 'America/Sao_Paulo')::date - 6)
  order by o.link_verificado_em nulls first, o.primeira_coleta
  limit least(greatest(quantos, 1), 200);
$$;

-- Resultado da conferência. O link só sai do site depois de sumir (404/410) duas vezes seguidas.
create function public.marcar_link(oportunidade text, existe boolean) returns void
language sql security definer set search_path = '' as $$
  update public.oportunidades_coletadas set
    link_verificado_em = case when existe then (now() at time zone 'America/Sao_Paulo')::date else link_verificado_em end,
    falhas_link = case when existe then 0 else falhas_link + 1 end,
    situacao = case when not existe and falhas_link + 1 >= 2 then 'removida' else situacao end
  where id = oportunidade;
$$;

create function public.registrar_coleta(resumo jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.coletas (resumo) values (resumo);
  delete from public.coletas where feita_em < now() - interval '90 days';
$$;

revoke all on function public.registrar_coletadas(jsonb) from public, anon, authenticated;
revoke all on function public.atualizar_situacoes(date) from public, anon, authenticated;
revoke all on function public.links_para_conferir(int) from public, anon, authenticated;
revoke all on function public.marcar_link(text, boolean) from public, anon, authenticated;
revoke all on function public.registrar_coleta(jsonb) from public, anon, authenticated;
grant execute on function public.registrar_coletadas(jsonb) to service_role;
grant execute on function public.atualizar_situacoes(date) to service_role;
grant execute on function public.links_para_conferir(int) to service_role;
grant execute on function public.marcar_link(text, boolean) to service_role;
grant execute on function public.registrar_coleta(jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- Tarefa diária: 6h20 (horário de Brasília) = 9h20 UTC.
-- Usa os mesmos dois segredos do Vault dos avisos (supabase/configurar-agendamento.sql).
-- ---------------------------------------------------------------------------
create function public.disparar_coleta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  url text;
  senha text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'oportuna_url_projeto';
  select decrypted_secret into senha from vault.decrypted_secrets where name = 'oportuna_senha_cron';
  if url is null or senha is null then
    raise notice 'Coleta: configure oportuna_url_projeto e oportuna_senha_cron no Vault.';
    return;
  end if;
  perform net.http_post(
    url := rtrim(url, '/') || '/functions/v1/coletar-oportunidades',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-oportuna-cron', senha),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  );
end;
$$;

revoke all on function public.disparar_coleta() from public, anon, authenticated;

select cron.schedule('oportuna-coletar-oportunidades', '20 9 * * *', 'select public.disparar_coleta()');

-- ---------------------------------------------------------------------------
-- Nova categoria "Estágios": também pode ser escolhida nos interesses do perfil.
-- ---------------------------------------------------------------------------
alter table public.perfis drop constraint if exists perfis_interesses_check;
alter table public.perfis add constraint perfis_interesses_check check (
  cardinality(interesses) <= 20
  and interesses <@ array['vestibulares', 'bolsas', 'cursos', 'eventos', 'competicoes', 'intercambios', 'programas', 'estagios']
);
