import { describe, expect, it } from 'vitest';
import { op, REF } from '../test/fabrica';
import { recomendar, temSinais } from './recomendacoes';

const lista = [
  op({ id: 'bolsa-aberta', categoria: 'bolsas', status: 'aberta' }),
  op({ id: 'bolsa', categoria: 'bolsas' }),
  op({ id: 'olimpiada-medio', categoria: 'competicoes', publico: ['medio'] }),
  op({ id: 'curso', categoria: 'cursos' }),
  op({ id: 'encerrada', categoria: 'bolsas', inscricaoFim: '2026-01-01' }),
];

describe('recomendações', () => {
  it('prioriza interesses e nível', () => {
    const r = recomendar(lista, { interesses: ['bolsas'], nivel: 'medio', salvos: [] }, 3, REF);
    expect(r.map((o) => o.id)).toEqual(['bolsa-aberta', 'bolsa', 'olimpiada-medio']);
  });
  it('não recomenda salvas nem encerradas', () => {
    const r = recomendar(lista, { interesses: [], nivel: '', salvos: ['bolsa'] }, 10, REF).map((o) => o.id);
    expect(r).not.toContain('bolsa');
    expect(r).not.toContain('encerrada');
    expect(r[0]).toBe('bolsa-aberta'); // mesma categoria de um salvo + aberta
  });
  it('sabe quando não há sinais', () => {
    expect(temSinais({ interesses: [], nivel: '', salvos: [] })).toBe(false);
  });
});
