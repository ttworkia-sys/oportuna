import type { CategoriaId } from '../data/categorias';
import type { Oportunidade } from '../data/oportunidades';
import type { Nivel } from '../services/profile';
import { compararPorPrazo, getStatus, hoje } from './dates';

export interface Sinais {
  interesses: CategoriaId[];
  nivel: Nivel;
  /** Ids salvos: não são recomendados de novo, mas suas categorias contam. */
  salvos: string[];
}

/**
 * Recomendações simples e explicáveis, calculadas neste navegador:
 * categoria de interesse (+3), mesma categoria de algo salvo (+2),
 * nível de ensino compatível (+2), inscrição aberta (+2) ou em breve (+1).
 * Encerradas e já salvas ficam de fora.
 */
export function recomendar(todas: Oportunidade[], s: Sinais, limite = 6, ref: Date = hoje()): Oportunidade[] {
  const catsSalvas = new Set(todas.filter((o) => s.salvos.includes(o.id)).map((o) => o.categoria));
  const pontos = (o: Oportunidade) => {
    let p = 0;
    if (s.interesses.includes(o.categoria)) p += 3;
    if (catsSalvas.has(o.categoria)) p += 2;
    if (s.nivel && o.publico?.includes(s.nivel)) p += 2;
    const st = getStatus(o, ref);
    if (st === 'aberta') p += 2;
    else if (st === 'em-breve') p += 1;
    return p;
  };
  return todas
    .filter((o) => !s.salvos.includes(o.id) && getStatus(o, ref) !== 'encerrada')
    .map((o) => ({ o, p: pontos(o) }))
    .sort((a, b) => b.p - a.p || compararPorPrazo(a.o, b.o, ref))
    .slice(0, limite)
    .map(({ o }) => o);
}

/** Há algum sinal da pessoa (interesses, nível ou salvos)? Sem sinais, mostramos as mais próximas. */
export function temSinais(s: Sinais): boolean {
  return s.interesses.length > 0 || Boolean(s.nivel) || s.salvos.length > 0;
}
