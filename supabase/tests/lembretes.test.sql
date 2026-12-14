-- Testes do banco: privacidade (RLS) e cálculo dos avisos.
-- Rodar com: npm run test:db   (precisa do Supabase local: npx supabase start)
-- Tudo roda dentro de uma transação desfeita no final: não deixa sujeira.
\set ON_ERROR_STOP on
begin;

create function pg_temp.confere(ok boolean, nome text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FALHOU: %', nome; end if;
  raise notice 'ok - %', nome;
end;
$$;

-- Duas pessoas e uma terceira sem e-mail confirmado.
insert into auth.users (id, email, email_confirmed_at, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.local', now(), 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.local', now(), 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'caio@teste.local', null, 'authenticated', 'authenticated');

-- ---------- Como Ana ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

insert into public.lembretes (id, titulo, data, categoria, avisos)
values ('10000000-0000-0000-0000-000000000001', 'Prova da Fuvest', '2027-01-10', 'prova', '{0,1,3,7}');

select pg_temp.confere((select count(*) from public.lembretes) = 1, 'Ana vê o próprio lembrete');

-- Ana não consegue criar lembrete em nome do Beto.
do $$ begin
  insert into public.lembretes (user_id, titulo, data) values ('00000000-0000-0000-0000-00000000000b', 'Intruso', '2027-01-01');
  raise exception 'FALHOU: Ana criou lembrete para o Beto';
exception when insufficient_privilege then raise notice 'ok - Ana não cria lembrete para outra pessoa';
end $$;

-- Validações do banco.
do $$ begin
  insert into public.lembretes (titulo, data) values ('   ', '2027-01-01');
  raise exception 'FALHOU: aceitou título vazio';
exception when check_violation then raise notice 'ok - título vazio é recusado';
end $$;
do $$ begin
  insert into public.lembretes (titulo, data, avisos) values ('X', '2027-01-01', '{2}');
  raise exception 'FALHOU: aceitou aviso de 2 dias';
exception when check_violation then raise notice 'ok - só aceita avisos 0, 1, 3 e 7';
end $$;
do $$ begin
  insert into public.lembretes (titulo, data, link) values ('X', '2027-01-01', 'javascript:alert(1)');
  raise exception 'FALHOU: aceitou link javascript:';
exception when check_violation then raise notice 'ok - link precisa começar com http(s)';
end $$;

-- Ana não consegue ler o registro de envios nem chamar as funções do servidor.
do $$ begin
  perform * from public.avisos_enviados;
  raise exception 'FALHOU: Ana leu avisos_enviados';
exception when insufficient_privilege then raise notice 'ok - avisos_enviados é só do servidor';
end $$;
do $$ begin
  perform * from public.avisos_pendentes();
  raise exception 'FALHOU: Ana chamou avisos_pendentes';
exception when insufficient_privilege then raise notice 'ok - avisos_pendentes é só do servidor';
end $$;

insert into public.preferencias_aviso (user_id) values ('00000000-0000-0000-0000-00000000000a');
do $$ begin
  perform token_descadastro from public.preferencias_aviso;
  raise exception 'FALHOU: Ana leu o token de descadastro';
exception when insufficient_privilege then raise notice 'ok - o token de descadastro não aparece no site';
end $$;

-- ---------- Como Beto ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select pg_temp.confere((select count(*) from public.lembretes) = 0, 'Beto não vê os lembretes da Ana');

update public.lembretes set titulo = 'Hackeado' where id = '10000000-0000-0000-0000-000000000001';
delete from public.lembretes where id = '10000000-0000-0000-0000-000000000001';
insert into public.lembretes (id, titulo, data, hora, categoria, avisos)
values ('20000000-0000-0000-0000-000000000002', 'Inscrição do Sisu', '2027-01-04', '07:00', 'inscricao', '{0}');
select pg_temp.confere((select count(*) from public.lembretes) = 1, 'Beto vê só o dele');

-- ---------- Visitante (sem conta) ----------
reset role;
set local role anon;
do $$ begin
  perform * from public.lembretes;
  raise exception 'FALHOU: visitante leu lembretes';
exception when insufficient_privilege then raise notice 'ok - visitante não lê lembretes';
end $$;

-- ---------- Servidor ----------
reset role;
select pg_temp.confere(
  (select titulo from public.lembretes where id = '10000000-0000-0000-0000-000000000001') = 'Prova da Fuvest',
  'Beto não conseguiu editar nem excluir o lembrete da Ana');

-- Lembrete do Caio (e-mail não confirmado) nunca gera aviso.
insert into public.lembretes (user_id, titulo, data, avisos)
values ('00000000-0000-0000-0000-00000000000c', 'Sem confirmação', '2027-01-10', '{0,1,3,7}');

set local role service_role;
select public.garantir_preferencias();

-- 03/01/2027 07:59 em São Paulo (10:59 UTC): ainda não é hora do aviso de 7 dias.
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-03 10:59+00')) = 0, 'antes das 8h não envia');
-- 03/01/2027 08:00 em São Paulo: sai o aviso de 7 dias antes da Fuvest.
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-03 11:00+00') where dias_antes = 7 and enviar_email) = 1,
  'às 8h de São Paulo sai o aviso de 7 dias antes');
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-03 11:00+00') where titulo = 'Sem confirmação') = 0,
  'quem não confirmou o e-mail não recebe aviso');

-- Reservar duas vezes: a segunda é recusada (não repete aviso).
select pg_temp.confere(public.reservar_aviso('10000000-0000-0000-0000-000000000001', 7::smallint, '2027-01-10', 'email'), 'primeira reserva funciona');
select pg_temp.confere(not public.reservar_aviso('10000000-0000-0000-0000-000000000001', 7::smallint, '2027-01-10', 'email'), 'segunda reserva é recusada');
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-03 15:00+00') where dias_antes = 7 and enviar_email) = 0,
  'aviso já enviado não volta na hora seguinte');

-- No dia seguinte, o aviso de 7 dias não é enviado atrasado.
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-04 15:00+00') where titulo = 'Prova da Fuvest') = 0,
  'aviso de um dia que já passou não sai atrasado');

-- Sisu às 7h no dia 04/01: o aviso "no dia" sai às 5h (2h antes), e não depois das 7h.
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-04 08:00+00') where titulo = 'Inscrição do Sisu') = 1,
  'compromisso cedo: aviso no dia sai 2h antes');
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-04 10:30+00') where titulo = 'Inscrição do Sisu') = 0,
  'compromisso que já passou não gera aviso');

-- Mudar a data: os avisos acompanham.
reset role;
update public.lembretes set data = '2027-01-12' where id = '10000000-0000-0000-0000-000000000001';
set local role service_role;
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-07 12:00+00') where titulo = 'Prova da Fuvest' and dias_antes = 3) = 0,
  'data mudou: o aviso de 3 dias da data antiga some');
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-05 12:00+00') where titulo = 'Prova da Fuvest' and dias_antes = 7 and enviar_email) = 1,
  'data mudou: o aviso de 7 dias da data nova sai, mesmo já tendo saído o da antiga');

-- Desligar o lembrete ou os e-mails da conta.
reset role;
update public.lembretes set avisos_ativos = false where id = '10000000-0000-0000-0000-000000000001';
set local role service_role;
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-05 12:00+00') where titulo = 'Prova da Fuvest') = 0,
  'lembrete com avisos desligados não gera aviso');
reset role;
update public.lembretes set avisos_ativos = true where id = '10000000-0000-0000-0000-000000000001';

set local role anon;
select pg_temp.confere(not public.descadastrar_email(gen_random_uuid()), 'token errado não descadastra ninguém');
reset role;
select pg_temp.confere(
  public.descadastrar_email((select token_descadastro from public.preferencias_aviso where user_id = '00000000-0000-0000-0000-00000000000a')),
  'link de descadastro funciona');
set local role service_role;
select pg_temp.confere(
  (select count(*) from public.avisos_pendentes('2027-01-05 12:00+00') where titulo = 'Prova da Fuvest' and enviar_email) = 0,
  'depois do descadastro, não sai mais e-mail');

-- Excluir: some tudo, inclusive o registro de envios.
reset role;
delete from public.lembretes where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.confere(
  (select count(*) from public.avisos_enviados where lembrete_id = '10000000-0000-0000-0000-000000000001') = 0,
  'excluir o lembrete apaga os avisos dele');

-- Excluir a própria conta: só a própria, e leva os lembretes junto.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select public.excluir_minha_conta();
reset role;
select pg_temp.confere(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000b'), 'Beto excluiu a própria conta');
select pg_temp.confere(not exists (select 1 from public.lembretes where id = '20000000-0000-0000-0000-000000000002'), 'os lembretes do Beto foram junto');
select pg_temp.confere(exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 'a conta da Ana continua lá');
set local role anon;
do $$ begin
  perform public.excluir_minha_conta();
  raise exception 'FALHOU: visitante chamou excluir_minha_conta';
exception when insufficient_privilege then raise notice 'ok - visitante não exclui conta nenhuma';
end $$;
reset role;

rollback;
