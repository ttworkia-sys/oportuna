import { describe, expect, it } from 'vitest';
import { op, REF } from '../test/fabrica';
import { getAlertas, textoAlerta } from './alertas';

describe('alertas de prazo', () => {
  const lista = [
    op({ id: 'urgente', inscricaoFim: '2026-12-15' }),
    op({ id: 'mes', inscricaoFim: '2027-01-05' }),
    op({ id: 'longe', inscricaoFim: '2027-06-01' }),
    op({ id: 'abre', inscricaoInicio: '2026-12-20', inscricaoFim: '2027-01-30' }),
    op({ id: 'passou', inscricaoFim: '2026-12-01' }),
    op({ id: 'sem' }),
  ];
  const alertas = getAlertas(lista, REF);

  it('só prazos dos próximos 30 dias, do mais próximo ao mais distante', () => {
    expect(alertas.map((a) => a.o.id)).toEqual(['urgente', 'abre', 'mes']);
  });
  it('urgente só quando encerra em 7 dias ou menos', () => {
    expect(alertas.find((a) => a.o.id === 'urgente')?.urgente).toBe(true);
    expect(alertas.find((a) => a.o.id === 'abre')?.urgente).toBe(false);
  });
  it('texto claro', () => {
    expect(textoAlerta(alertas[0])).toBe('Inscrições encerram em 3 dias');
    expect(textoAlerta(alertas[1])).toBe('Inscrições abrem em 8 dias');
  });
});
