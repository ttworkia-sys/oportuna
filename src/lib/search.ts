import { getCategoria } from '../data/categorias';
import type { Oportunidade } from '../data/oportunidades';

/** Minúsculas e sem acentos: "Olimpíada" vira "olimpiada". */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function palavras(texto: string): string[] {
  return normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean);
}

/** Distância de edição: quantas letras trocar, tirar, pôr ou inverter ("bolssa" → "bolsas" = 1). */
function distancia(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Pontua uma palavra digitada contra as palavras do texto (0 = não combina). */
function pontuarPalavra(termo: string, alvo: string[]): number {
  let melhor = 0;
  const tolerancia = termo.length >= 7 ? 2 : termo.length >= 4 ? 1 : 0;
  for (const p of alvo) {
    if (p === termo) return 3;
    if (p.startsWith(termo)) melhor = Math.max(melhor, 2);
    else if (tolerancia > 0) {
      // compara com o começo da palavra, para aceitar erro no meio da digitação
      const trecho = p.slice(0, Math.max(termo.length, Math.min(p.length, termo.length + 1)));
      if (distancia(termo, trecho) <= tolerancia || distancia(termo, p) <= tolerancia) melhor = Math.max(melhor, 1);
    }
  }
  return melhor;
}

const cache = new WeakMap<Oportunidade, { titulo: string[]; resto: string[] }>();

function indice(o: Oportunidade) {
  let i = cache.get(o);
  if (!i) {
    i = {
      titulo: palavras(o.titulo),
      resto: palavras(`${o.instituicao} ${getCategoria(o.categoria).nome} ${o.resumo} ${o.local}`),
    };
    cache.set(o, i);
  }
  return i;
}

/** Pontuação de uma oportunidade para a busca. 0 = fora do resultado. */
export function pontuar(o: Oportunidade, consulta: string): number {
  const termos = palavras(consulta);
  if (termos.length === 0) return 1;
  const { titulo, resto } = indice(o);
  let total = 0;
  for (const t of termos) {
    const p = Math.max(pontuarPalavra(t, titulo) * 2, pontuarPalavra(t, resto));
    if (p === 0) return 0; // todas as palavras precisam combinar
    total += p;
  }
  return total;
}

/** Busca com tolerância a erro de digitação e sem acento, do mais relevante ao menos. */
export function buscar(lista: Oportunidade[], consulta: string): Oportunidade[] {
  if (!consulta.trim()) return lista;
  return lista
    .map((o) => ({ o, p: pontuar(o, consulta) }))
    .filter((x) => x.p > 0)
    .sort((a, b) => b.p - a.p)
    .map((x) => x.o);
}
