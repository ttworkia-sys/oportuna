import { describe, expect, it } from 'vitest';
import { diferenca, juntarFila, juntarListas } from './sincronizar';

describe('sincronizar salvos', () => {
  it('acha o que foi salvo e o que foi removido', () => {
    expect(diferenca(['a', 'b'], ['b', 'c'])).toEqual([
      { id: 'c', acao: 'add' },
      { id: 'a', acao: 'del' },
    ]);
    expect(diferenca(['a'], ['a'])).toEqual([]);
  });

  it('na fila, vale a última ação de cada oportunidade', () => {
    const fila = juntarFila([{ id: 'a', acao: 'add' }, { id: 'b', acao: 'add' }], [{ id: 'a', acao: 'del' }]);
    expect(fila).toEqual([
      { id: 'b', acao: 'add' },
      { id: 'a', acao: 'del' },
    ]);
  });

  it('primeira vez no aparelho: junta os dois lados sem repetir', () => {
    expect(juntarListas(['a', 'b'], ['b', 'c'], true)).toEqual(['a', 'b', 'c']);
  });

  it('depois: a conta manda (o removido em outro aparelho some aqui)', () => {
    expect(juntarListas(['a', 'b'], ['c', 'b'], false)).toEqual(['b', 'c']);
  });
});
