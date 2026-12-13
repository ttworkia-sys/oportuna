import { describe, expect, it } from 'vitest';
import { op } from '../test/fabrica';
import { buscar, normalizar } from './search';

const lista = [
  op({ id: 'mat', titulo: 'Olimpíada de Matemática', categoria: 'competicoes' }),
  op({ id: 'bolsa', titulo: 'Bolsas de mestrado', categoria: 'bolsas' }),
  op({ id: 'curso', titulo: 'Curso de inglês', categoria: 'cursos' }),
];

describe('busca', () => {
  it('ignora acentos e maiúsculas', () => {
    expect(normalizar('OLIMPÍADA')).toBe('olimpiada');
    expect(buscar(lista, 'olimpiada')[0].id).toBe('mat');
  });
  it('aceita erro de digitação', () => {
    expect(buscar(lista, 'bolssa').map((o) => o.id)).toContain('bolsa');
    expect(buscar(lista, 'matematcia').map((o) => o.id)).toContain('mat');
  });
  it('não devolve o que não combina', () => {
    expect(buscar(lista, 'xyzqwk')).toEqual([]);
  });
});
