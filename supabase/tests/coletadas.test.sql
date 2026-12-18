-- Testes do banco: oportunidades coletadas (leitura pública só do visível, sem repetidas,
-- situação pelo prazo, link que sumiu sai do site, visitante não escreve).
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

create function pg_temp.item(id text, titulo text, link text, fim date default null) returns jsonb language sql as $$
  select jsonb_build_object(
    'id', id, 'slug', 'item-' || substr(id, 3), 'fonte_id', 'teste', 'fonte_nome', 'Fonte teste',
    'fonte_url', 'https://uteste.edu.br', 'titulo', titulo, 'resumo', 'Texto da fonte.',
    'instituicao', 'Universidade Teste', 'categoria', 'bolsas', 'local', 'Recife (PE)', 'uf', 'PE',
    'modalidade', null, 'inscricao_inicio', null, 'inscricao_fim', fim, 'prazo_trecho', null,
    'link_oficial', link, 'chave_url', regexp_replace(link, '^https://(www\.)?', 'https://'),
    'chave_titulo', 'universidade teste ' || lower(titulo), 'encerrada_na_fonte', false,
    'publicado_na_fonte', '2026-12-10'
  );
$$;

-- ---------- Servidor grava (como a função de coleta) ----------
set local role service_role;
select pg_temp.confere(
  public.registrar_coletadas(jsonb_build_array(
    pg_temp.item('c-aaaaaaaaaaaa', 'Bolsas de extensao', 'https://uteste.edu.br/bolsas', '2026-12-20'),
    pg_temp.item('c-bbbbbbbbbbbb', 'Curso de python', 'https://uteste.edu.br/python'),
    pg_temp.item('c-cccccccccccc', 'Olimpiada de quimica', 'https://uteste.edu.br/olimpiada', '2026-12-05')
  )) = '{"novos": 3, "atualizados": 0}'::jsonb,
  'grava três oportunidades novas'
);

-- Mesmo link (com www) e mesmo título com outro link: atualizam, não duplicam.
select pg_temp.confere(
  public.registrar_coletadas(jsonb_build_array(
    pg_temp.item('c-dddddddddddd', 'Bolsas de extensao', 'https://www.uteste.edu.br/bolsas', '2027-01-10'),
    pg_temp.item('c-eeeeeeeeeeee', 'Curso de python', 'https://uteste.edu.br/outra-pagina')
  )) = '{"novos": 0, "atualizados": 2}'::jsonb,
  'repetidas só atualizam'
);
reset role;
select pg_temp.confere((select count(*) from public.oportunidades_coletadas) = 3, 'continuam três linhas');
select pg_temp.confere(
  (select inscricao_fim from public.oportunidades_coletadas where id = 'c-aaaaaaaaaaaa') = '2027-01-10',
  'prazo novo da fonte substitui o antigo, mantendo id e slug'
);

-- ---------- Situação pelo prazo ----------
set local role service_role;
select public.atualizar_situacoes('2026-12-18');
reset role;
select pg_temp.confere(
  (select situacao from public.oportunidades_coletadas where id = 'c-cccccccccccc') = 'encerrada',
  'prazo vencido vira encerrada'
);
select pg_temp.confere(
  (select situacao from public.oportunidades_coletadas where id = 'c-aaaaaaaaaaaa') = 'ativa',
  'prazo no futuro continua ativa'
);
set local role service_role;
select public.atualizar_situacoes('2027-03-01');
reset role;
select pg_temp.confere(
  (select situacao from public.oportunidades_coletadas where id = 'c-cccccccccccc') = 'arquivada',
  'encerrada há mais de 60 dias é arquivada'
);

-- ---------- Link que sumiu ----------
set local role service_role;
select public.marcar_link('c-bbbbbbbbbbbb', false);
reset role;
select pg_temp.confere(
  (select situacao from public.oportunidades_coletadas where id = 'c-bbbbbbbbbbbb') = 'ativa',
  'uma falha só não tira do site'
);
set local role service_role;
select public.marcar_link('c-bbbbbbbbbbbb', false);
reset role;
select pg_temp.confere(
  (select situacao from public.oportunidades_coletadas where id = 'c-bbbbbbbbbbbb') = 'removida',
  'duas falhas seguidas tiram do site'
);

-- ---------- Visitante (anon) ----------
update public.oportunidades_coletadas set situacao = 'ativa', falhas_link = 0 where id = 'c-bbbbbbbbbbbb';
update public.oportunidades_coletadas set oculta = true where id = 'c-bbbbbbbbbbbb';
set local role anon;
select pg_temp.confere(
  (select array_agg(id order by id) from public.oportunidades_coletadas) = array['c-aaaaaaaaaaaa'],
  'visitante vê só as visíveis (nem arquivada, nem oculta)'
);

do $$ begin
  insert into public.oportunidades_coletadas (id, slug, fonte_id, fonte_nome, fonte_url, titulo, resumo, instituicao,
    categoria, local, link_oficial, chave_url, chave_titulo)
  values ('c-ffffffffffff', 'x', 'x', 'x', 'https://x.br', 'x', 'x', 'x', 'bolsas', 'x', 'https://x.br', 'x', 'x');
  raise exception 'FALHOU: visitante gravou';
exception when insufficient_privilege then raise notice 'ok - visitante não grava';
end $$;

do $$ begin
  perform public.registrar_coletadas('[]'::jsonb);
  raise exception 'FALHOU: visitante chamou a função de gravar';
exception when insufficient_privilege then raise notice 'ok - visitante não chama as funções do servidor';
end $$;

do $$ begin
  perform count(*) from public.coletas;
  raise exception 'FALHOU: visitante leu o registro das coletas';
exception when insufficient_privilege then raise notice 'ok - registro das coletas é só do servidor';
end $$;

do $$ begin
  perform chave_titulo from public.oportunidades_coletadas;
  raise exception 'FALHOU: visitante leu coluna interna';
exception when insufficient_privilege then raise notice 'ok - colunas internas ficam escondidas';
end $$;
reset role;

-- ---------- Nova categoria nos interesses do perfil ----------
insert into auth.users (id, email, email_confirmed_at, aud, role) values
  ('00000000-0000-0000-0000-0000000000c1', 'cris@teste.local', now(), 'authenticated', 'authenticated');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
insert into public.perfis (nome, interesses) values ('Cris', '{estagios,bolsas}');
select pg_temp.confere((select interesses from public.perfis) = '{estagios,bolsas}', 'perfil aceita o interesse Estágios');
reset role;

rollback;
