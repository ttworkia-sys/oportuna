import { gravar, ler, remover } from './storage';

/** Lista de ids salvos, guardada por dono (conta ou visitante 'guest'). */
export function lerSalvos(dono: string): string[] {
  return ler<string[]>(`favorites:${dono}`, []);
}

export function gravarSalvos(dono: string, ids: string[]): void {
  gravar(`favorites:${dono}`, ids);
}

/** Ao entrar, o que o visitante salvou passa para a conta. */
export function mesclarSalvosDoVisitante(id: string): void {
  const visitante = lerSalvos('guest');
  if (visitante.length === 0) return;
  gravarSalvos(id, Array.from(new Set([...visitante, ...lerSalvos(id)])));
  remover('favorites:guest');
}
