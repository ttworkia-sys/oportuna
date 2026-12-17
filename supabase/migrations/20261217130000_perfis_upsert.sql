-- O site grava o perfil com "upsert" (cria ou atualiza), que também reescreve user_id.
-- Liberar a coluna é seguro: a regra "mudar o próprio perfil" (with check) só aceita o próprio id.
grant update (user_id) on public.perfis to authenticated;
