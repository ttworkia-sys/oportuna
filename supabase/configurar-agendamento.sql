-- Rode UMA vez no Supabase: SQL Editor > New query > cole tudo > Run.
-- Troque os dois textos entre aspas antes de rodar:
--   1) o endereço do seu projeto (Project Settings > API > Project URL)
--   2) a mesma senha que você colocou no segredo CRON_SECRET da função
-- Isso liga a tarefa que roda a cada hora e envia os avisos.
select vault.create_secret('https://SEU-PROJETO.supabase.co', 'oportuna_url_projeto');
select vault.create_secret('COLE-AQUI-A-MESMA-SENHA-DO-CRON_SECRET', 'oportuna_senha_cron');

-- Para conferir se a tarefa está agendada (deve aparecer "oportuna-enviar-avisos"):
select jobname, schedule from cron.job;
