/**
 * Testes do coletor de oportunidades (código do servidor, sem internet).
 */
import { describe, expect, it } from 'vitest';
import {
  avisaEncerramento,
  classificarCategoria,
  extrairPrazo,
  pareceOportunidade,
} from '../../supabase/functions/_shared/coleta/classificar';
import { coletarTudo } from '../../supabase/functions/_shared/coleta/coletar';
import { dataIso, lerBuscaBrave, lerFeed, lerWordPress } from '../../supabase/functions/_shared/coleta/feeds';
import { FONTES, type Fonte } from '../../supabase/functions/_shared/coleta/fontes';
import { semRepetidos, transformar, type Registro } from '../../supabase/functions/_shared/coleta/processar';
import {
  chaveDoTitulo,
  dominioPermitido,
  hash,
  resumir,
  slugificar,
  textoLimpo,
  urlCanonica,
} from '../../supabase/functions/_shared/coleta/texto';

const fonte: Fonte = {
  id: 'teste',
  nome: 'Universidade Teste, notícias',
  instituicao: 'Universidade Teste',
  tipo: 'rss',
  url: 'https://www.uteste.edu.br/feed/',
  pagina: 'https://www.uteste.edu.br',
  dominios: ['uteste.edu.br'],
  uf: 'PE',
  local: 'Recife (PE)',
  ativa: true,
  conferida: true,
};

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel><title>Notícias</title>
<item>
  <title><![CDATA[Inscrições abertas para bolsas de iniciação científica]]></title>
  <link>https://www.uteste.edu.br/noticias/bolsas-ic?utm_source=rss</link>
  <pubDate>Mon, 14 Dec 2026 10:00:00 -0300</pubDate>
  <description><![CDATA[<p>A universidade abre seleção. As inscrições vão de 10/12/2026 a 15/01/2027, pelo site.</p>]]></description>
</item>
<item>
  <title>Resultado final da seleção de monitores</title>
  <link>https://www.uteste.edu.br/noticias/resultado</link>
  <pubDate>Mon, 14 Dec 2026 09:00:00 -0300</pubDate>
  <description>Confira a lista.</description>
</item>
<item>
  <title>Reitora visita laboratório de química</title>
  <link>https://www.uteste.edu.br/noticias/visita</link>
  <description>Visita aconteceu nesta segunda.</description>
</item>
<item>
  <title>Curso gratuito de programação tem inscrições abertas</title>
  <link>https://outro-site.com.br/curso</link>
  <description>Inscreva-se até 20 de janeiro.</description>
</item>
</channel></rss>`;

const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom"><title>X</title>
<entry><title>Olimpíada de física: inscrições até 30 de março</title>
<link rel="alternate" href="https://www.uteste.edu.br/olimpiada"/>
<published>2027-02-01T12:00:00Z</published>
<summary>Estudantes do ensino médio podem participar.</summary></entry>
</feed>`;

describe('texto', () => {
  it('limpa HTML e entidades', () => {
    expect(textoLimpo('<p>Inscri&ccedil;&otilde;es &amp; <b>bolsas</b></p><script>x()</script>')).toBe('Inscri&ccedil;&otilde;es & bolsas');
    expect(textoLimpo('Ol&#225; &#xE9; &quot;ok&quot;')).toBe('Olá é "ok"');
  });
  it('resume sem cortar palavra', () => {
    expect(resumir('uma frase bem comprida para cortar', 20)).toBe('uma frase bem…');
    expect(resumir('curta', 20)).toBe('curta');
  });
  it('acha o mesmo link escrito de outro jeito', () => {
    expect(urlCanonica('http://www.UFPE.br/noticia/?utm_source=x&b=2&a=1#topo')).toBe('https://ufpe.br/noticia?a=1&b=2');
    expect(urlCanonica('https://ufpe.br/noticia')).toBe('https://ufpe.br/noticia');
    expect(urlCanonica('javascript:alert(1)')).toBeNull();
    expect(urlCanonica('não é link')).toBeNull();
  });
  it('confere o domínio oficial', () => {
    expect(dominioPermitido('https://portal.ifpe.edu.br/x', ['ifpe.edu.br'])).toBe(true);
    expect(dominioPermitido('https://ifpe.edu.br.golpe.com/x', ['ifpe.edu.br'])).toBe(false);
    expect(dominioPermitido('https://naoifpe.edu.br/x', ['ifpe.edu.br'])).toBe(false);
    expect(dominioPermitido('https://www.gov.br/capes', ['gov.br'])).toBe(true);
  });
  it('hash estável e slug amigável', () => {
    expect(hash('abc')).toBe(hash('abc'));
    expect(hash('abc')).not.toBe(hash('abd'));
    expect(hash('abc')).toMatch(/^[a-f0-9]{16}$/);
    expect(slugificar('Bolsas de Mestrado 2027!')).toBe('bolsas-de-mestrado-2027');
    expect(chaveDoTitulo('UFPE', 'Inscrições abertas: Bolsas de extensão')).toBe(chaveDoTitulo('ufpe', 'inscricoes abertas bolsas extensao'));
  });
});

describe('classificação', () => {
  it('reconhece oportunidades e descarta o resto', () => {
    expect(pareceOportunidade('Inscrições abertas para curso de inglês', '')).toBe(true);
    expect(pareceOportunidade('Edital de bolsas de extensão', '')).toBe(true);
    expect(pareceOportunidade('Resultado final das bolsas', 'inscrições')).toBe(false);
    expect(pareceOportunidade('Concurso público para docentes', 'inscrições abertas')).toBe(false);
    expect(pareceOportunidade('Reitor participa de reunião', 'reunião sobre orçamento')).toBe(false);
  });
  it('escolhe a categoria pelas palavras', () => {
    expect(classificarCategoria('Seleção de estágio na reitoria', '')).toBe('estagios');
    expect(classificarCategoria('Bolsas de intercâmbio para Portugal', '')).toBe('intercambios');
    expect(classificarCategoria('Olimpíada de Química abre inscrições', '')).toBe('competicoes');
    expect(classificarCategoria('Vestibular 2027: inscrições abertas', '')).toBe('vestibulares');
    expect(classificarCategoria('Edital de iniciação científica', '')).toBe('bolsas');
    expect(classificarCategoria('Curso gratuito de Python', '')).toBe('cursos');
    expect(classificarCategoria('Congresso de engenharia recebe trabalhos', '')).toBe('eventos');
    expect(classificarCategoria('Inscrições abertas', 'nada específico')).toBeNull();
    expect(classificarCategoria('Inscrições abertas', 'nada específico', 'programas')).toBe('programas');
  });
  it('percebe inscrição encerrada', () => {
    expect(avisaEncerramento('Inscrições encerradas para o curso', '')).toBe(true);
    expect(avisaEncerramento('Inscrições abertas', '')).toBe(false);
  });
});

// Casos reais do primeiro teste das fontes (Jornal da USP, Agência FAPESP, UFSC), dez/2026.
describe('casos reais do teste das fontes', () => {
  it('ficam de fora: para professores, voluntários, residência médica, listas e notícias sem chamada', () => {
    const fora: [string, string][] = [
      ['Programa do Imperial College London oferece bolsas para professores da USP em início de carreira', 'O envio das candidaturas vai até 19 de março de 2027.'],
      ['Professores da USP podem submeter projetos ao Programa Unificado de Bolsas até 3 de janeiro', 'Estudantes farão sua inscrição no Sistema Janus.'],
      ['Pesquisa sobre exercício e alimentação busca voluntárias', 'Interessadas podem fazer a inscrição pelo formulário.'],
      ['Faculdade de Medicina da USP em Bauru abre seleção para residências médicas em 20 especialidades', 'As inscrições vão até 15 de janeiro de 2027.'],
      ['Com apoio da USP, estudantes levam projetos científicos a competições pelo mundo', 'Os estudantes passaram por seleção e inscrição em feiras.'],
      ['Divulgada lista de supervisores para bolsas FAPESP e Unesco-TWAS', 'Candidatos devem consultar a lista antes da inscrição.'],
      ['Vestibular Unificado UFSC/IFC 2027 divulga boletim de desempenho individual preliminar', 'Os candidatos inscritos podem consultar.'],
      ['Professor da UFSC fala sobre relações entre crises demográfica e climática no TEDx Erechim', 'Evento com inscrições gratuitas.'],
      ['50 anos de Fuvest: livro resgata a história do vestibular e seus impactos na sociedade', 'Milhões de inscrições ao longo de meio século.'],
    ];
    for (const [titulo, texto] of fora) expect(pareceOportunidade(titulo, texto), titulo).toBe(false);
  });
  it('continuam: chamadas de verdade para estudantes', () => {
    const dentro: [string, string][] = [
      ['Curso pré-vestibular gratuito da Faculdade de Medicina da USP abre inscrições para 2027', ''],
      ['Projeto Comunicar Ciência oferece bolsas a universitários para divulgação científica', 'Estão abertas até o dia 22 de janeiro de 2027, as inscrições para o edital Comunicar Ciência.'],
      ['UFSC sedia Seminário Interdisciplinar de Pesquisa em Saúde Coletiva em fevereiro de 2027', 'As inscrições devem ser feitas até 15 de fevereiro, pelo formulário online.'],
      ['Centro de Práticas Esportivas da USP lança concurso de slogans com vagas gratuitas em esportes', 'As inscrições já estão abertas.'],
    ];
    for (const [titulo, texto] of dentro) expect(pareceOportunidade(titulo, texto), titulo).toBe(true);
  });
  it('data do evento não vira prazo de inscrição', () => {
    expect(
      extrairPrazo(
        'Estão abertas as inscrições para o 16º Congresso Internacional de Ciências Farmacêuticas (Cifarp 2027), promovido pela Faculdade de Ciências Farmacêuticas de Ribeirão Preto (FCFRP) da USP, que será de 21 a 24 de setembro de 2027.',
      ),
    ).toBeNull();
  });
  it('prazos reais lidos certo', () => {
    expect(extrairPrazo('As inscrições devem ser realizadas exclusivamente no site da Fuvest até as 12h do dia 15 de janeiro de 2027 (horário de Brasília).')?.fim).toBe('2027-01-15');
    expect(extrairPrazo('Estão abertas até o dia 22 de janeiro de 2027, as inscrições para o edital Comunicar Ciência.')?.fim).toBe('2027-01-22');
    expect(
      extrairPrazo('As inscrições estão abertas a partir desta terça, dia 8 de dezembro, e vão até o dia 8 de janeiro pelo site da Fuvest.', '2026-12-08')?.fim,
    ).toBe('2027-01-08');
  });
});

describe('prazo dito pela fonte', () => {
  it('lê período completo', () => {
    expect(extrairPrazo('As inscrições vão de 10/12/2026 a 15/01/2027, pelo site.')).toEqual({
      inicio: '2026-12-10',
      fim: '2027-01-15',
      trecho: 'As inscrições vão de 10/12/2026 a 15/01/2027, pelo site.',
    });
  });
  it('lê "até" com mês por extenso e completa o ano pela publicação', () => {
    expect(extrairPrazo('Inscrições até 20 de janeiro.', '2026-12-14')?.fim).toBe('2027-01-20');
    expect(extrairPrazo('Inscrições até o dia 5 de março de 2027 no portal.')?.fim).toBe('2027-03-05');
    expect(extrairPrazo('As inscrições podem ser feitas até as 23h59 do dia 10/02/2027.')?.fim).toBe('2027-02-10');
  });
  it('lê "entre X e Y de mês"', () => {
    const p = extrairPrazo('Inscrições entre 3 e 14 de fevereiro de 2027.');
    expect(p).toMatchObject({ inicio: '2027-02-03', fim: '2027-02-14' });
  });
  it('não chuta quando não tem certeza', () => {
    expect(extrairPrazo('A prova será em 15/03/2027.')).toBeNull(); // não fala de inscrição
    expect(extrairPrazo('Inscrições até 20 de janeiro.')).toBeNull(); // sem ano e sem data de publicação
    expect(extrairPrazo('Inscrições até 31/02/2027.')).toBeNull(); // data que não existe
    expect(extrairPrazo('Inscrições até 10 de julho.', '2026-12-14')).toBeNull(); // longe demais da publicação
  });
});

describe('leitura das fontes', () => {
  it('lê RSS', () => {
    const itens = lerFeed(RSS);
    expect(itens).toHaveLength(4);
    expect(itens[0]).toMatchObject({
      titulo: 'Inscrições abertas para bolsas de iniciação científica',
      link: 'https://www.uteste.edu.br/noticias/bolsas-ic?utm_source=rss',
      publicadoEm: '2026-12-14',
    });
    expect(itens[0].texto).toContain('10/12/2026 a 15/01/2027');
  });
  it('lê Atom', () => {
    expect(lerFeed(ATOM)).toEqual([
      {
        titulo: 'Olimpíada de física: inscrições até 30 de março',
        link: 'https://www.uteste.edu.br/olimpiada',
        texto: 'Estudantes do ensino médio podem participar.',
        publicadoEm: '2027-02-01',
      },
    ]);
  });
  it('lê WordPress e busca', () => {
    expect(
      lerWordPress([{ link: 'https://x.br/a', date: '2026-12-01T10:00:00', title: { rendered: 'Edital &#8211; bolsas' }, excerpt: { rendered: '<p>Resumo</p>' } }]),
    ).toEqual([{ titulo: 'Edital – bolsas', link: 'https://x.br/a', texto: 'Resumo', publicadoEm: '2026-12-01' }]);
    expect(lerWordPress({ erro: 1 })).toEqual([]);
    expect(lerBuscaBrave({ web: { results: [{ title: 'A', url: 'https://ufpe.br/a', description: '<strong>b</strong>' }] } })).toEqual([
      { titulo: 'A', link: 'https://ufpe.br/a', texto: 'b', publicadoEm: undefined },
    ]);
    expect(dataIso('lixo')).toBeUndefined();
  });
});

describe('item → oportunidade', () => {
  const hoje = '2026-12-18';
  it('monta a linha com dados só da fonte', () => {
    const [item] = lerFeed(RSS);
    const r = transformar(item, fonte, hoje) as Registro;
    expect(r).toMatchObject({
      titulo: 'Inscrições abertas para bolsas de iniciação científica',
      instituicao: 'Universidade Teste',
      categoria: 'bolsas',
      uf: 'PE',
      inscricao_inicio: '2026-12-10',
      inscricao_fim: '2027-01-15',
      link_oficial: 'https://www.uteste.edu.br/noticias/bolsas-ic?utm_source=rss',
      chave_url: 'https://uteste.edu.br/noticias/bolsas-ic',
      fonte_id: 'teste',
      encerrada_na_fonte: false,
    });
    expect(r.id).toMatch(/^c-[a-f0-9]{12}$/);
    expect(r.slug).toMatch(/^inscricoes-abertas-para-bolsas-de-iniciacao-cie[a-z-]*-[a-f0-9]{6}$/);
    expect(r.prazo_trecho).toContain('10/12/2026 a 15/01/2027');
  });
  it('descarta resultado, notícia comum, link de outro site e item antigo', () => {
    const [, resultado, visita, outroSite] = lerFeed(RSS);
    expect(transformar(resultado, fonte, hoje)).toBe('nao-e-oportunidade');
    expect(transformar(visita, fonte, hoje)).toBe('nao-e-oportunidade');
    expect(transformar(outroSite, fonte, hoje)).toBe('fora-do-dominio');
    const [bolsas] = lerFeed(RSS);
    expect(transformar(bolsas, fonte, '2027-08-01')).toBe('antigo');
  });
  it('tira repetidos pelo link e pelo título', () => {
    const [item] = lerFeed(RSS);
    const a = transformar(item, fonte, hoje) as Registro;
    const mesmoLink = transformar({ ...item, link: 'http://uteste.edu.br/noticias/bolsas-ic/' }, fonte, hoje) as Registro;
    const mesmoTitulo = transformar({ ...item, link: 'https://www.uteste.edu.br/outra-pagina' }, fonte, hoje) as Registro;
    expect(mesmoLink.id).toBe(a.id);
    expect(semRepetidos([a, mesmoLink, mesmoTitulo])).toHaveLength(1);
  });
});

describe('coleta completa (internet simulada)', () => {
  it('junta as fontes, conta descartes e segue quando uma fonte falha', async () => {
    const fetcher = (async (url: string) => {
      if (url.includes('quebrada')) return new Response('erro', { status: 500 });
      return new Response(RSS, { status: 200 });
    }) as unknown as typeof fetch;
    const quebrada: Fonte = { ...fonte, id: 'quebrada', url: 'https://quebrada.edu.br/feed' };
    const { registros, relatorio } = await coletarTudo([fonte, quebrada], { hojeIso: '2026-12-18', fetcher });
    expect(registros).toHaveLength(1);
    expect(relatorio[0]).toMatchObject({ fonte: 'teste', ok: true, itens: 4, aceitos: 1 });
    expect(relatorio[0].descartes).toEqual({ 'nao-e-oportunidade': 2, 'fora-do-dominio': 1 });
    expect(relatorio[1]).toMatchObject({ fonte: 'quebrada', ok: false, erro: 'respondeu 500' });
  });
  it('rejeita página HTML no lugar do feed', async () => {
    const fetcher = (async () => new Response('<html><body>Oi</body></html>')) as unknown as typeof fetch;
    const { relatorio } = await coletarTudo([fonte], { hojeIso: '2026-12-18', fetcher });
    expect(relatorio[0].erro).toMatch(/feed/);
  });
  it('a busca na web só roda com chave', async () => {
    const busca = FONTES.find((f) => f.tipo === 'busca')!;
    const { relatorio } = await coletarTudo([busca], { hojeIso: '2026-12-18' });
    expect(relatorio).toHaveLength(0);
  });
});

describe('lista de fontes', () => {
  it('ids únicos, endereços https e domínios oficiais', () => {
    expect(new Set(FONTES.map((f) => f.id)).size).toBe(FONTES.length);
    for (const f of FONTES) {
      expect(f.url).toMatch(/^https:\/\//);
      expect(f.pagina).toMatch(/^https:\/\//);
      expect(f.dominios.length).toBeGreaterThan(0);
      if (f.uf) expect(f.uf).toMatch(/^[A-Z]{2}$/);
      if (f.tipo !== 'busca') expect(dominioPermitido(f.url, f.dominios)).toBe(true);
    }
  });
});
