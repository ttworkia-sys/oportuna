import { CATEGORIAS, type CategoriaId } from '../data/categorias';
import { getFonte, getUf, type Oportunidade, type Status } from '../data/oportunidades';
import { compararPorPrazo, getStatus, hoje, parseData } from './dates';
import { buscar } from './search';

/** Filtros da tela Explorar. Ficam no endereço (URL), então dá para compartilhar o link. */
export type PrazoFiltro = 7 | 30 | 90;
export type Ordem = 'prazo' | 'az' | 'recentes';
export type Origem = 'curadoria' | 'automatica';

export interface Filtros {
  q: string;
  cat: CategoriaId | null;
  situacao: Status[];
  prazo: PrazoFiltro | null;
  /** Estado (sigla). Mostra as do estado e as de todo o Brasil/online. */
  uf: string | null;
  origem: Origem | null;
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

export const ORIGENS: { id: Origem; nome: string }[] = [
  { id: 'curadoria', nome: 'Conferidas pela Oportuna' },
  { id: 'automatica', nome: 'Encontradas em sites oficiais' },
];

/** Os 26 estados e o Distrito Federal. */
export const ESTADOS: { uf: string; nome: string }[] = [
  { uf: 'AC', nome: 'Acre' },
  { uf: 'AL', nome: 'Alagoas' },
  { uf: 'AP', nome: 'Amapá' },
  { uf: 'AM', nome: 'Amazonas' },
  { uf: 'BA', nome: 'Bahia' },
  { uf: 'CE', nome: 'Ceará' },
  { uf: 'DF', nome: 'Distrito Federal' },
  { uf: 'ES', nome: 'Espírito Santo' },
  { uf: 'GO', nome: 'Goiás' },
  { uf: 'MA', nome: 'Maranhão' },
  { uf: 'MT', nome: 'Mato Grosso' },
  { uf: 'MS', nome: 'Mato Grosso do Sul' },
  { uf: 'MG', nome: 'Minas Gerais' },
  { uf: 'PA', nome: 'Pará' },
  { uf: 'PB', nome: 'Paraíba' },
  { uf: 'PR', nome: 'Paraná' },
  { uf: 'PE', nome: 'Pernambuco' },
  { uf: 'PI', nome: 'Piauí' },
  { uf: 'RJ', nome: 'Rio de Janeiro' },
  { uf: 'RN', nome: 'Rio Grande do Norte' },
  { uf: 'RS', nome: 'Rio Grande do Sul' },
  { uf: 'RO', nome: 'Rondônia' },
  { uf: 'RR', nome: 'Roraima' },
  { uf: 'SC', nome: 'Santa Catarina' },
  { uf: 'SP', nome: 'São Paulo' },
  { uf: 'SE', nome: 'Sergipe' },
  { uf: 'TO', nome: 'Tocantins' },
];

export const FILTROS_VAZIOS: Filtros = { q: '', cat: null, situacao: [], prazo: null, uf: null, origem: null, ordem: 'prazo' };

export function lerFiltros(p: URLSearchParams): Filtros {
  const cat = p.get('cat');
  const prazo = Number(p.get('prazo'));
  const uf = (p.get('uf') ?? '').toUpperCase();
  const origem = p.get('origem');
  const ordem = p.get('ordem');
  return {
    q: p.get('q') ?? '',
    cat: CATEGORIAS.some((c) => c.id === cat) ? (cat as CategoriaId) : null,
    situacao: (p.get('situacao') ?? '')
      .split(',')
      .filter((s): s is Status => SITUACOES.some((x) => x.id === s)),
    prazo: PRAZOS.some((x) => x.id === prazo) ? (prazo as PrazoFiltro) : null,
    uf: ESTADOS.some((e) => e.uf === uf) ? uf : null,
    origem: ORIGENS.some((x) => x.id === origem) ? (origem as Origem) : null,
    ordem: ordem === 'az' || ordem === 'recentes' ? ordem : 'prazo',
  };
}

export function paraParams(f: Filtros): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set('q', f.q);
  if (f.cat) p.set('cat', f.cat);
  if (f.situacao.length) p.set('situacao', f.situacao.join(','));
  if (f.prazo) p.set('prazo', String(f.prazo));
  if (f.uf) p.set('uf', f.uf);
  if (f.origem) p.set('origem', f.origem);
  if (f.ordem !== 'prazo') p.set('ordem', f.ordem);
  return p;
}

/** Quantos filtros do painel estão ativos (para o botão "Filtros (n)"). */
export function contarFiltrosPainel(f: Filtros): number {
  return f.situacao.length + (f.prazo ? 1 : 0) + (f.uf ? 1 : 0) + (f.origem ? 1 : 0);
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
  if (f.uf) {
    const uf = f.uf;
    r = r.filter((o) => {
      const dela = getUf(o);
      return !dela || dela === uf;
    });
  }
  if (f.origem) r = r.filter((o) => getFonte(o).tipo === f.origem);
  const recente = (o: Oportunidade) => o.fonte?.coletadaEm ?? o.verificadoEm ?? '';
  return [...r].sort((a, b) =>
    f.ordem === 'az'
      ? a.titulo.localeCompare(b.titulo, 'pt-BR')
      : f.ordem === 'recentes'
        ? recente(b).localeCompare(recente(a)) || compararPorPrazo(a, b, ref)
        : compararPorPrazo(a, b, ref),
  );
}
