import { describe, expect, it } from 'vitest';
import { getFonte, getUf } from '../data/oportunidades';
import { aplicarFiltros, FILTROS_VAZIOS, lerFiltros, paraParams } from '../lib/url-filters';
import { getStatus } from '../lib/dates';
import { op, REF } from '../test/fabrica';
import { juntar, paraOportunidade, type LinhaColetada } from './coletadas';

const linha = (campos: Partial<LinhaColetada> = {}): LinhaColetada => ({
  id: 'c-0123456789ab',
  slug: 'bolsas-de-extensao-0a1b2c',
  fonte_nome: 'Universidade Teste, notícias',
  fonte_url: 'https://uteste.edu.br',
  titulo: 'Bolsas de extensão: inscrições abertas',
  resumo: 'Texto da fonte.',
  instituicao: 'Universidade Teste',
  categoria: 'bolsas',
  local: 'Recife (PE)',
  uf: 'PE',
  modalidade: null,
  inscricao_inicio: null,
  inscricao_fim: '2026-12-20',
  prazo_trecho: 'Inscrições até 20/12/2026.',
  link_oficial: 'https://uteste.edu.br/bolsas',
  situacao: 'ativa',
  primeira_coleta: '2026-12-10T09:20:00+00:00',
  visto_em: '2026-12-11T09:20:00+00:00',
  link_verificado_em: null,
  ...campos,
});

describe('oportunidades coletadas', () => {
  it('viram oportunidades do site sem inventar nada', () => {
    const o = paraOportunidade(linha())!;
    expect(o).toMatchObject({
      id: 'c-0123456789ab',
      categoria: 'bolsas',
      inscricaoFim: '2026-12-20',
      uf: 'PE',
      modalidade: undefined,
      custo: 'Confira no edital',
      requisitos: [],
      documentos: [],
      passoAPasso: [],
      verificadoEm: '2026-12-11',
      prazoTrecho: 'Inscrições até 20/12/2026.',
      fonte: { tipo: 'automatica', nome: 'Universidade Teste, notícias', url: 'https://uteste.edu.br', coletadaEm: '2026-12-10' },
    });
    expect(getStatus(o, REF)).toBe('aberta');
  });
  it('encerrada pela fonte e sem data continua encerrada', () => {
    const o = paraOportunidade(linha({ inscricao_fim: null, situacao: 'encerrada' }))!;
    expect(getStatus(o, REF)).toBe('encerrada');
  });
  it('linhas estranhas ficam de fora', () => {
    expect(paraOportunidade(linha({ categoria: 'nada' }))).toBeNull();
    expect(paraOportunidade(linha({ link_oficial: 'javascript:alert(1)' }))).toBeNull();
    expect(paraOportunidade(linha({ titulo: '' }))).toBeNull();
    expect(paraOportunidade(linha({ fonte_url: 'javascript:x' }))!.fonte!.url).toBe('https://uteste.edu.br/bolsas');
  });
  it('junta sem repetir as conferidas à mão', () => {
    const curada = op({ id: 'op-1', titulo: 'Enem', linkOficial: 'https://www.gov.br/inep/enem/' });
    const mesmoLink = op({ id: 'c-1', titulo: 'Inscrições do Enem', linkOficial: 'https://gov.br/inep/enem' });
    const mesmoTitulo = op({ id: 'c-2', titulo: 'ENEM', linkOficial: 'https://outro.gov.br/x' });
    const nova = op({ id: 'c-3', titulo: 'Bolsas UFPE', linkOficial: 'https://ufpe.br/bolsas' });
    const novaDeNovo = op({ id: 'c-4', titulo: 'Bolsas UFPE', linkOficial: 'https://ufpe.br/bolsas2' });
    expect(juntar([curada], [mesmoLink, mesmoTitulo, nova, novaDeNovo]).map((o) => o.id)).toEqual(['op-1', 'c-3']);
  });
});

describe('fonte e estado', () => {
  it('as conferidas à mão têm como fonte o site oficial', () => {
    expect(getFonte(op({ id: 'a', linkOficial: 'https://www.obmep.org.br/x' }))).toEqual({
      tipo: 'curadoria',
      nome: 'obmep.org.br',
      url: 'https://www.obmep.org.br/x',
    });
  });
  it('estado vem do campo uf ou do local', () => {
    expect(getUf(op({ id: 'a', local: 'Novo Hamburgo (RS)' }))).toBe('RS');
    expect(getUf(op({ id: 'a', local: 'Todo o Brasil' }))).toBeUndefined();
    expect(getUf(op({ id: 'a', local: 'Consulte o edital', uf: 'PE' }))).toBe('PE');
  });
});

describe('filtros novos', () => {
  const lista = [
    op({ id: 'pe', local: 'Recife (PE)' }),
    op({ id: 'sp', local: 'São Paulo (SP)' }),
    op({ id: 'br', local: 'Todo o Brasil' }),
    op({ id: 'auto', local: 'Consulte o edital', uf: 'PE', fonte: { tipo: 'automatica', nome: 'X', url: 'https://x.br', coletadaEm: '2026-12-11' } }),
  ];
  it('estado: as do estado e as de todo o Brasil', () => {
    expect(aplicarFiltros(lista, { ...FILTROS_VAZIOS, uf: 'PE', ordem: 'az' }, REF).map((o) => o.id).sort()).toEqual(['auto', 'br', 'pe']);
  });
  it('origem', () => {
    expect(aplicarFiltros(lista, { ...FILTROS_VAZIOS, origem: 'automatica' }, REF).map((o) => o.id)).toEqual(['auto']);
    expect(aplicarFiltros(lista, { ...FILTROS_VAZIOS, origem: 'curadoria' }, REF)).toHaveLength(3);
  });
  it('mais recentes primeiro', () => {
    expect(aplicarFiltros(lista, { ...FILTROS_VAZIOS, ordem: 'recentes' }, REF)[0].id).toBe('auto');
  });
  it('ficam no endereço', () => {
    const f = { ...FILTROS_VAZIOS, uf: 'PE', origem: 'automatica' as const, ordem: 'recentes' as const };
    expect(lerFiltros(paraParams(f))).toEqual(f);
    expect(lerFiltros(new URLSearchParams('uf=xx&origem=nada&ordem=zzz'))).toEqual(FILTROS_VAZIOS);
  });
});
