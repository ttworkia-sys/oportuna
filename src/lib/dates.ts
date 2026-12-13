import type { Oportunidade, Status } from '../data/oportunidades';

const DIA = 86_400_000;

/** Lê 'AAAA-MM-DD' como data local (sem problema de fuso). */
export function parseData(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function hoje(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

export function formatarData(iso: string): string {
  return parseData(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function diasAte(iso: string, ref: Date): number {
  return Math.round((parseData(iso).getTime() - ref.getTime()) / DIA);
}

/** Situação calculada pelas datas. `null` = sem data confirmada. */
export function getStatus(o: Oportunidade, ref: Date = hoje()): Status | null {
  const { inscricaoInicio: ini, inscricaoFim: fim } = o;
  if (ini && diasAte(ini, ref) > 0) return 'em-breve';
  if (fim) return diasAte(fim, ref) < 0 ? 'encerrada' : 'aberta';
  if (ini) return 'aberta';
  return o.status ?? null;
}

export const STATUS_NOME: Record<Status, string> = {
  aberta: 'Aberta',
  'em-breve': 'Em breve',
  encerrada: 'Encerrada',
};

export interface Prazo {
  texto: string;
  urgente: boolean;
}

/** Texto do prazo mostrado no card. Urgente só quando faltam 7 dias ou menos. */
export function getPrazo(o: Oportunidade, ref: Date = hoje()): Prazo {
  const status = getStatus(o, ref);
  const { inscricaoInicio: ini, inscricaoFim: fim } = o;
  if (status === 'aberta' && fim) {
    const d = diasAte(fim, ref);
    const texto = d === 0 ? 'Encerra hoje' : d === 1 ? 'Encerra amanhã' : `Encerra em ${d} dias`;
    return { texto, urgente: d <= 7 };
  }
  if (status === 'em-breve' && ini) return { texto: `Abre em ${formatarData(ini)}`, urgente: false };
  if (status === 'encerrada' && fim) return { texto: `Encerrou em ${formatarData(fim)}`, urgente: false };
  return { texto: 'Prazo no edital', urgente: false };
}

/** Ordena: abertas pelo prazo mais próximo, depois em breve, depois sem data, por fim encerradas. */
export function compararPorPrazo(a: Oportunidade, b: Oportunidade, ref: Date = hoje()): number {
  const peso = (o: Oportunidade) => {
    const s = getStatus(o, ref);
    return s === 'aberta' ? 0 : s === 'em-breve' ? 1 : s === null ? 2 : 3;
  };
  const pa = peso(a);
  const pb = peso(b);
  if (pa !== pb) return pa - pb;
  const chave = (o: Oportunidade) => (pa === 1 ? o.inscricaoInicio : o.inscricaoFim) ?? '9999';
  return chave(a).localeCompare(chave(b)) || a.titulo.localeCompare(b.titulo, 'pt-BR');
}

/**
 * Quanto do prazo ainda resta, de 0 a 1 (para a barra do card).
 * Em breve = 1 (cheia). Encerrada = 0. Sem data = null (barra vazia, só o trilho).
 */
export function getFracaoRestante(o: Oportunidade, ref: Date = hoje()): number | null {
  const status = getStatus(o, ref);
  if (status === 'em-breve') return 1;
  if (status === 'encerrada') return 0;
  if (status !== 'aberta' || !o.inscricaoFim) return null;
  const resta = Math.max(0, diasAte(o.inscricaoFim, ref));
  const total = o.inscricaoInicio ? Math.max(1, diasAte(o.inscricaoFim, parseData(o.inscricaoInicio))) : 30;
  return Math.min(1, Math.max(0.04, resta / total));
}

/** Monograma da instituição: uma sigla em maiúsculas, se houver; senão as iniciais. */
export function monograma(instituicao: string): string {
  const palavras = instituicao.split(/[\s/]+/).filter(Boolean);
  // Sigla: palavra curta com pelo menos 2 maiúsculas (USP, IMPA, CNPq).
  const sigla = palavras.find((p) => p.length <= 5 && (p.match(/[A-ZÀ-Ú]/g) ?? []).length >= 2);
  if (sigla) return sigla;
  const pequenas = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'o', 'a', 'para']);
  return palavras
    .filter((p) => !pequenas.has(p.toLowerCase()))
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}
