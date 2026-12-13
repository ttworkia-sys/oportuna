import { describe, expect, it } from 'vitest';
import { op } from '../test/fabrica';
import { gerarIcs, getDatas, semanasDoMes } from './calendario';

describe('calendário', () => {
  it('semanas começam no domingo e cobrem o mês inteiro', () => {
    const s = semanasDoMes(2027, 8); // setembro de 2027 começa numa quarta
    expect(s[0].slice(0, 4)).toEqual([null, null, null, '2027-09-01']);
    expect(s.flat().filter(Boolean)).toHaveLength(30);
    s.forEach((semana) => expect(semana).toHaveLength(7));
  });
  it('lista abertura e encerramento em ordem', () => {
    const d = getDatas([op({ id: 'a', inscricaoInicio: '2027-02-01', inscricaoFim: '2027-03-01' }), op({ id: 'b' })]);
    expect(d.map((x) => `${x.tipo}:${x.data}`)).toEqual(['abre:2027-02-01', 'encerra:2027-03-01']);
  });
  it('gera .ics válido com lembretes antes do encerramento', () => {
    const ics = gerarIcs([op({ id: 'a', titulo: 'Bolsa, com vírgula', inscricaoFim: '2027-03-01' })], new Date(Date.UTC(2026, 11, 12)));
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270301');
    expect(ics).toContain('DTEND;VALUE=DATE:20270302');
    expect(ics).toContain('SUMMARY:Encerram as inscrições: Bolsa\\, com vírgula');
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });
});
