import { CATEGORIAS, type CategoriaId } from '../data/categorias';
import type { Oportunidade, Status } from '../data/oportunidades';
import { compararPorPrazo, getStatus, hoje, parseData } from './dates';
import { buscar } from './search';

/** Filtros da tela Explorar. Ficam no endereço (URL), então dá para compartilhar o link. */
export type PrazoFiltro = 7 | 30 | 90;
export type Ordem = 'prazo' | 'az';

export interface Filtros {
  q: string;
  cat: CategoriaId | null;
  situacao: Status[];
  prazo: PrazoFiltro | null;
  ordem: Ordem;
}

export const SITUACOES: { id: Status; nome: string }[] = [
  { id: 'aberta', nome: 'Aberta' },
  { id: 'em-breve', nome: 'Em breve' },
  { id: 'encerrada', nome: 'Encerrada' },
];

export const PRAZOS: { id: PrazoFiltro; nome: string }[] = [
  { id: 7, nome: 'Até 7 dias' },
  { id: 30, nome: 'Até 30 dias' },
  { id: 90, nome: 'Até 3 meses' },
];

export const FILTROS_VAZIOS: Filtros = { q: '', cat: null, situacao: [], prazo: null, ordem: 'prazo' };

export function lerFiltros(p: URLSearchParams): Filtros {
  const cat = p.get('cat');
  const prazo = Number(p.get('prazo'));
  return {
    q: p.get('q') ?? '',
    cat: CATEGORIAS.some((c) => c.id === cat) ? (cat as CategoriaId) : null,
    situacao: (p.get('situacao') ?? '')
      .split(',')
      .filter((s): s is Status => SITUACOES.some((x) => x.id === s)),
    prazo: PRAZOS.some((x) => x.id === prazo) ? (prazo as PrazoFiltro) : null,
    ordem: p.get('ordem') === 'az' ? 'az' : 'prazo',
  };
}

export function paraParams(f: Filtros): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set('q', f.q);
  if (f.cat) p.set('cat', f.cat);
  if (f.situacao.length) p.set('situacao', f.situacao.join(','));
  if (f.prazo) p.set('prazo', String(f.prazo));
  if (f.ordem === 'az') p.set('ordem', 'az');
  return p;
}

/** Quantos filtros do painel estão ativos (para o botão "Filtros (n)"). */
export function contarFiltrosPainel(f: Filtros): number {
  return f.situacao.length + (f.prazo ? 1 : 0);
}

/** Inscrição ainda aberta e que termina dentro de N dias. */
function terminaEm(o: Oportunidade, dias: number, ref: Date): boolean {
  if (!o.inscricaoFim || getStatus(o, ref) !== 'aberta') return false;
  const diff = (parseData(o.inscricaoFim).getTime() - ref.getTime()) / 86_400_000;
  return diff >= 0 && diff <= dias;
}

export function aplicarFiltros(lista: Oportunidade[], f: Filtros, ref: Date = hoje()): Oportunidade[] {
  let r = buscar(lista, f.q);
  if (f.cat) r = r.filter((o) => o.categoria === f.cat);
  if (f.situacao.length) r = r.filter((o) => {
    const s = getStatus(o, ref);
    return s !== null && f.situacao.includes(s);
  });
  if (f.prazo) {
    const dias = f.prazo;
    r = r.filter((o) => terminaEm(o, dias, ref));
  }
  return [...r].sort((a, b) =>
    f.ordem === 'az' ? a.titulo.localeCompare(b.titulo, 'pt-BR') : compararPorPrazo(a, b, ref),
  );
}
