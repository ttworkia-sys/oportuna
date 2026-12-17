-- Testes do banco: salvos e perfil (cada pessoa só vê e muda os próprios).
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

insert into auth.users (id, email, email_confirmed_at, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'ana@teste.local', now(), 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b1', 'beto@teste.local', now(), 'authenticated', 'authenticated');

-- ---------- Como Ana ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

insert into public.salvos (oportunidade_id) values ('op-001'), ('op-002');
insert into public.perfis (nome, nivel, interesses, cidade, estado) values ('Ana', 'medio', '{bolsas,cursos}', 'Recife', 'PE');
select pg_temp.confere((select count(*) from public.salvos) = 2, 'Ana vê os próprios salvos');
select pg_temp.confere((select nome from public.perfis) = 'Ana', 'Ana vê o próprio perfil');

do $$ begin
  insert into public.salvos (user_id, oportunidade_id) values ('00000000-0000-0000-0000-0000000000b1', 'op-003');
  raise exception 'FALHOU: Ana salvou para o Beto';
exception when insufficient_privilege then raise notice 'ok - Ana não salva para outra pessoa';
end $$;

do $$ begin
  insert into public.salvos (oportunidade_id) values ('<script>');
  raise exception 'FALHOU: aceitou id estranho';
exception when check_violation then raise notice 'ok - recusa id de oportunidade inválido';
end $$;

do $$ begin
  update public.perfis set nivel = 'doutorado';
  raise exception 'FALHOU: aceitou nível desconhecido';
exception when check_violation then raise notice 'ok - recusa nível desconhecido';
end $$;

do $$ begin
  update public.perfis set foto = 'javascript:alert(1)';
  raise exception 'FALHOU: aceitou foto que não é imagem';
exception when check_violation then raise notice 'ok - foto só aceita imagem jpeg';
end $$;

do $$ begin
  update public.perfis set user_id = '00000000-0000-0000-0000-0000000000b1';
  raise exception 'FALHOU: trocou o dono do perfil';
exception when insufficient_privilege then raise notice 'ok - não troca o dono do perfil';
end $$;

-- ---------- Como Beto ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select pg_temp.confere((select count(*) from public.salvos) = 0, 'Beto não vê os salvos da Ana');
select pg_temp.confere((select count(*) from public.perfis) = 0, 'Beto não vê o perfil da Ana');
delete from public.salvos;
update public.perfis set nome = 'Hacker';

-- ---------- Visitante (sem conta) ----------
reset role;
set local role anon;
do $$ begin
  perform count(*) from public.salvos;
  raise exception 'FALHOU: visitante leu salvos';
exception when insufficient_privilege then raise notice 'ok - visitante não lê salvos';
end $$;

-- ---------- Conferência e exclusão da conta ----------
reset role;
select pg_temp.confere((select count(*) from public.salvos where user_id = '00000000-0000-0000-0000-0000000000a1') = 2, 'Beto não apagou os salvos da Ana');
select pg_temp.confere((select nome from public.perfis where user_id = '00000000-0000-0000-0000-0000000000a1') = 'Ana', 'Beto não mudou o perfil da Ana');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.confere((select count(*) from public.salvos where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'excluir a conta apaga os salvos');
select pg_temp.confere((select count(*) from public.perfis where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'excluir a conta apaga o perfil');

rollback;
