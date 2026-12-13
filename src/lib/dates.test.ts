import { describe, expect, it } from 'vitest';
import { op, REF } from '../test/fabrica';
import { compararPorPrazo, getFracaoRestante, getPrazo, getStatus, monograma } from './dates';

describe('getStatus', () => {
  it('sem datas e sem status = null (Prazo no edital)', () => {
    expect(getStatus(op({ id: 'a' }), REF)).toBeNull();
  });
  it('início no futuro = em breve', () => {
    expect(getStatus(op({ id: 'a', inscricaoInicio: '2027-01-10', inscricaoFim: '2027-02-10' }), REF)).toBe('em-breve');
  });
  it('fim no futuro = aberta; fim no passado = encerrada', () => {
    expect(getStatus(op({ id: 'a', inscricaoFim: '2026-12-12' }), REF)).toBe('aberta');
    expect(getStatus(op({ id: 'a', inscricaoFim: '2026-12-11' }), REF)).toBe('encerrada');
  });
  it('status manual só vale sem datas', () => {
    expect(getStatus(op({ id: 'a', status: 'aberta' }), REF)).toBe('aberta');
  });
});

describe('getPrazo', () => {
  it('urgente com 7 dias ou menos', () => {
    expect(getPrazo(op({ id: 'a', inscricaoFim: '2026-12-19' }), REF)).toEqual({ texto: 'Encerra em 7 dias', urgente: true });
    expect(getPrazo(op({ id: 'a', inscricaoFim: '2026-12-20' }), REF).urgente).toBe(false);
  });
  it('hoje e amanhã', () => {
    expect(getPrazo(op({ id: 'a', inscricaoFim: '2026-12-12' }), REF).texto).toBe('Encerra hoje');
    expect(getPrazo(op({ id: 'a', inscricaoFim: '2026-12-13' }), REF).texto).toBe('Encerra amanhã');
  });
  it('sem data = Prazo no edital', () => {
    expect(getPrazo(op({ id: 'a' }), REF).texto).toBe('Prazo no edital');
  });
});

describe('compararPorPrazo', () => {
  it('abertas primeiro, encerradas por último', () => {
    const lista = [
      op({ id: 'enc', inscricaoFim: '2026-01-01' }),
      op({ id: 'sem' }),
      op({ id: 'longe', inscricaoFim: '2027-05-01' }),
      op({ id: 'perto', inscricaoFim: '2026-12-20' }),
      op({ id: 'breve', inscricaoInicio: '2027-01-01' }),
    ];
    expect(lista.sort((a, b) => compararPorPrazo(a, b, REF)).map((o) => o.id)).toEqual([
      'perto',
      'longe',
      'breve',
      'sem',
      'enc',
    ]);
  });
});

describe('getFracaoRestante', () => {
  it('sem data = null; encerrada = 0; em breve = 1', () => {
    expect(getFracaoRestante(op({ id: 'a' }), REF)).toBeNull();
    expect(getFracaoRestante(op({ id: 'a', inscricaoFim: '2026-01-01' }), REF)).toBe(0);
    expect(getFracaoRestante(op({ id: 'a', inscricaoInicio: '2027-01-01' }), REF)).toBe(1);
  });
});

describe('monograma', () => {
  it('usa a sigla quando existe', () => {
    expect(monograma('CNPq')).toBe('CNPq');
    expect(monograma('Escola Politécnica da USP')).toBe('USP');
  });
  it('senão, iniciais das duas primeiras palavras', () => {
    expect(monograma('Comissão Fulbright Brasil')).toBe('CF');
  });
});
