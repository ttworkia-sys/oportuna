-- Salvos e perfil acompanham a conta (antes ficavam só no navegador).
-- Cada pessoa só vê e muda os próprios dados (RLS). Apagar a conta apaga tudo (on delete cascade).

-- Oportunidades salvas (o coração).
create table public.salvos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  oportunidade_id text not null check (oportunidade_id ~ '^[a-z0-9-]{1,60}$'),
  criado_em timestamptz not null default now(),
  primary key (user_id, oportunidade_id)
);

alter table public.salvos enable row level security;

create policy "ver os próprios salvos" on public.salvos
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "salvar para si" on public.salvos
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "remover os próprios salvos" on public.salvos
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.salvos from anon;
revoke all on public.salvos from authenticated;
grant select, insert, delete on public.salvos to authenticated;

-- Perfil (nome, foto pequena, nível, interesses, cidade). O e-mail vem da conta.
create table public.perfis (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 80),
  foto text not null default '' check (foto = '' or (foto like 'data:image/jpeg;base64,%' and char_length(foto) <= 150000)),
  nivel text not null default '' check (nivel in ('', 'fundamental', 'medio', 'tecnico', 'graduacao', 'pos')),
  interesses text[] not null default '{}' check (
    cardinality(interesses) <= 20
    and interesses <@ array['vestibulares', 'bolsas', 'cursos', 'eventos', 'competicoes', 'intercambios', 'programas']
  ),
  cidade text not null default '' check (char_length(cidade) <= 80),
  estado text not null default '' check (estado = '' or estado ~ '^[A-Z]{2}$'),
  atualizado_em timestamptz not null default now()
);

alter table public.perfis enable row level security;

create policy "ver o próprio perfil" on public.perfis
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "criar o próprio perfil" on public.perfis
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mudar o próprio perfil" on public.perfis
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.perfis from anon;
revoke all on public.perfis from authenticated;
grant select on public.perfis to authenticated;
grant insert (user_id, nome, foto, nivel, interesses, cidade, estado) on public.perfis to authenticated;
grant update (nome, foto, nivel, interesses, cidade, estado) on public.perfis to authenticated;

-- atualizado_em e dono fixo (mesmos gatilhos dos lembretes).
create trigger perfis_tocar_atualizado_em before update on public.perfis
  for each row execute function public.tocar_atualizado_em();
