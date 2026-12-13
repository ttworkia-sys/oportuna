import { describe, expect, it } from 'vitest';
import { op, REF } from '../test/fabrica';
import { aplicarFiltros, FILTROS_VAZIOS, lerFiltros, paraParams } from './url-filters';

describe('filtros na URL', () => {
  it('ida e volta preserva os filtros', () => {
    const f = { ...FILTROS_VAZIOS, q: 'enem', cat: 'bolsas' as const, situacao: ['aberta' as const], prazo: 30 as const };
    expect(lerFiltros(paraParams(f))).toEqual(f);
  });
  it('valores inválidos são ignorados', () => {
    expect(lerFiltros(new URLSearchParams('cat=xx&prazo=5&situacao=nada'))).toEqual(FILTROS_VAZIOS);
  });
  it('filtra por categoria e por prazo', () => {
    const lista = [
      op({ id: 'a', categoria: 'bolsas', inscricaoFim: '2026-12-15' }),
      op({ id: 'b', categoria: 'bolsas', inscricaoFim: '2027-06-01' }),
      op({ id: 'c', categoria: 'cursos', inscricaoFim: '2026-12-15' }),
    ];
    const r = aplicarFiltros(lista, { ...FILTROS_VAZIOS, cat: 'bolsas', prazo: 7 }, REF);
    expect(r.map((o) => o.id)).toEqual(['a']);
  });
});
