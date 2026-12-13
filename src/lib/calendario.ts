import type { Oportunidade } from '../data/oportunidades';
import { parseData } from './dates';

export interface DataMarcada {
  data: string; // AAAA-MM-DD
  tipo: 'abre' | 'encerra';
  o: Oportunidade;
}

/** Todas as datas confirmadas (abertura e encerramento de inscrições), em ordem. */
export function getDatas(lista: Oportunidade[]): DataMarcada[] {
  const datas: DataMarcada[] = [];
  for (const o of lista) {
    if (o.inscricaoInicio) datas.push({ data: o.inscricaoInicio, tipo: 'abre', o });
    if (o.inscricaoFim) datas.push({ data: o.inscricaoFim, tipo: 'encerra', o });
  }
  return datas.sort((a, b) => a.data.localeCompare(b.data) || a.o.titulo.localeCompare(b.o.titulo, 'pt-BR'));
}

const dois = (n: number) => String(n).padStart(2, '0');
export const isoDe = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const chaveMes = (ano: number, mes: number) => `${ano}-${dois(mes + 1)}`;

/** Semanas do mês (domingo a sábado). Dias de fora do mês são null. */
export function semanasDoMes(ano: number, mes: number): (string | null)[][] {
  const primeiro = new Date(ano, mes, 1);
  const total = new Date(ano, mes + 1, 0).getDate();
  const celulas: (string | null)[] = Array(primeiro.getDay()).fill(null);
  for (let d = 1; d <= total; d++) celulas.push(isoDe(new Date(ano, mes, d)));
  while (celulas.length % 7) celulas.push(null);
  const semanas: (string | null)[][] = [];
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7));
  return semanas;
}

export const NOMES_MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const nomeDoMes = (ano: number, mes: number) => `${NOMES_MESES[mes]} de ${ano}`;

/* ---------- Arquivo de calendário (.ics) ---------- */

const escapar = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const compacta = (iso: string) => iso.replace(/-/g, '');
const diaSeguinte = (iso: string) => {
  const d = parseData(iso);
  d.setDate(d.getDate() + 1);
  return compacta(isoDe(d));
};

/**
 * Gera um arquivo .ics (abre no Google Agenda, Apple, Outlook) com as datas confirmadas.
 * Cada encerramento tem lembretes 7 dias e 1 dia antes: são os alertas de prazo no seu celular.
 */
export function gerarIcs(lista: Oportunidade[], agora: Date = new Date()): string {
  const carimbo = agora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Oportuna//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const d of getDatas(lista)) {
    const titulo = d.tipo === 'abre' ? `Abrem as inscrições: ${d.o.titulo}` : `Encerram as inscrições: ${d.o.titulo}`;
    linhas.push(
      'BEGIN:VEVENT',
      `UID:${d.o.id}-${d.tipo}-${compacta(d.data)}@oportuna`,
      `DTSTAMP:${carimbo}`,
      `DTSTART;VALUE=DATE:${compacta(d.data)}`,
      `DTEND;VALUE=DATE:${diaSeguinte(d.data)}`,
      `SUMMARY:${escapar(titulo)}`,
      `DESCRIPTION:${escapar(`Confira no site oficial: ${d.o.linkOficial}`)}`,
      `URL:${d.o.linkOficial}`,
    );
    if (d.tipo === 'encerra') {
      for (const antes of ['-P7D', '-P1D']) {
        linhas.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(titulo)}`, `TRIGGER:${antes}`, 'END:VALARM');
      }
    }
    linhas.push('END:VEVENT');
  }
  linhas.push('END:VCALENDAR');
  return linhas.join('\r\n') + '\r\n';
}

/** Baixa o arquivo .ics no aparelho. */
export function baixarIcs(nomeArquivo: string, conteudo: string): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
