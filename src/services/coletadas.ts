/**
 * Oportunidades coletadas automaticamente em fontes oficiais de todo o Brasil.
 * Vêm da tabela `oportunidades_coletadas` do Supabase (leitura pública, só as visíveis)
 * e ficam guardadas no navegador para a próxima visita abrir na hora.
 * Sem servidor configurado, a lista fica vazia e o site mostra só as conferidas à mão.
 */
import { CATEGORIAS, type CategoriaId } from '../data/categorias';
import type { Modalidade, Oportunidade } from '../data/oportunidades';
import { normalizar } from '../lib/search';
import { lerPublico } from './servidor';
import { gravar, ler } from './storage';

/** Linha da tabela, como a API devolve. */
export interface LinhaColetada {
  id: string;
  slug: string;
  fonte_nome: string;
  fonte_url: string;
  titulo: string;
  resumo: string;
  instituicao: string;
  categoria: string;
  local: string;
  uf: string | null;
  modalidade: string | null;
  inscricao_inicio: string | null;
  inscricao_fim: string | null;
  prazo_trecho: string | null;
  link_oficial: string;
  situacao: string;
  primeira_coleta: string;
  visto_em: string;
  link_verificado_em: string | null;
}

const COLUNAS =
  'id,slug,fonte_nome,fonte_url,titulo,resumo,instituicao,categoria,local,uf,modalidade,inscricao_inicio,inscricao_fim,prazo_trecho,link_oficial,situacao,primeira_coleta,visto_em,link_verificado_em';

const MODALIDADES: Modalidade[] = ['Online', 'Presencial', 'Presencial e online'];
const linkSeguro = (u: string) => /^https?:\/\//i.test(u);

/** Linha do banco → oportunidade do site. Linhas incompletas ou estranhas são deixadas de fora. */
export function paraOportunidade(l: LinhaColetada): Oportunidade | null {
  if (!CATEGORIAS.some((c) => c.id === l.categoria)) return null;
  if (!l.id || !l.slug || !l.titulo || !linkSeguro(l.link_oficial)) return null;
  const dia = (v: string | null) => (v ? v.slice(0, 10) : undefined);
  const visto = dia(l.link_verificado_em) ?? dia(l.visto_em);
  return {
    id: l.id,
    slug: l.slug,
    titulo: l.titulo,
    instituicao: l.instituicao,
    categoria: l.categoria as CategoriaId,
    // Sem datas, a situação vem do banco (a fonte avisou que encerrou).
    status: l.situacao === 'encerrada' ? 'encerrada' : undefined,
    inscricaoInicio: dia(l.inscricao_inicio),
    inscricaoFim: dia(l.inscricao_fim),
    local: l.local,
    uf: l.uf ?? undefined,
    modalidade: MODALIDADES.find((m) => m === l.modalidade),
    custo: 'Confira no edital',
    resumo: l.resumo,
    requisitos: [],
    documentos: [],
    passoAPasso: [],
    linkOficial: l.link_oficial,
    verificadoEm: visto,
    fonte: {
      tipo: 'automatica',
      nome: l.fonte_nome,
      url: linkSeguro(l.fonte_url) ? l.fonte_url : l.link_oficial,
      coletadaEm: dia(l.primeira_coleta),
    },
    prazoTrecho: l.prazo_trecho ?? undefined,
  };
}

/** Link sem "www.", sem barra no fim e sem #âncora (para comparar). */
function linkComparavel(u: string): string {
  try {
    const x = new URL(u);
    return `${x.hostname.replace(/^www\./, '')}${x.pathname.replace(/\/+$/, '')}${x.search}`.toLowerCase();
  } catch {
    return u;
  }
}

/**
 * Junta as conferidas à mão com as coletadas, sem repetir:
 * coletada com o mesmo link oficial, ou o mesmo título, de uma conferida à mão fica de fora
 * (a conferida à mão tem mais detalhes). Entre coletadas, vale o primeiro id/slug.
 */
export function juntar(curadas: Oportunidade[], coletadas: Oportunidade[]): Oportunidade[] {
  const links = new Set(curadas.map((o) => linkComparavel(o.linkOficial)));
  const titulos = new Set(curadas.map((o) => normalizar(o.titulo)));
  const ids = new Set(curadas.map((o) => o.id));
  const slugs = new Set(curadas.map((o) => o.slug));
  const extras: Oportunidade[] = [];
  for (const o of coletadas) {
    const link = linkComparavel(o.linkOficial);
    const titulo = normalizar(o.titulo);
    if (links.has(link) || titulos.has(titulo) || ids.has(o.id) || slugs.has(o.slug)) continue;
    links.add(link);
    titulos.add(titulo);
    ids.add(o.id);
    slugs.add(o.slug);
    extras.push(o);
  }
  return [...curadas, ...extras];
}

interface Cache {
  em: number;
  linhas: LinhaColetada[];
}

const CHAVE_CACHE = 'coletadas';

/** O que ficou guardado da última visita (vazio na primeira). */
export function coletadasGuardadas(): Oportunidade[] {
  const c = ler<Cache | null>(CHAVE_CACHE, null);
  if (!c || !Array.isArray(c.linhas)) return [];
  return c.linhas.map(paraOportunidade).filter((o): o is Oportunidade => o !== null);
}

/** Busca as coletadas visíveis no servidor (as mais recentes primeiro) e guarda no navegador. */
export async function buscarColetadas(sinal?: AbortSignal): Promise<Oportunidade[]> {
  const linhas = await lerPublico<LinhaColetada[]>(
    `oportunidades_coletadas?select=${COLUNAS}&order=primeira_coleta.desc&limit=1000`,
    sinal,
  );
  gravar<Cache>(CHAVE_CACHE, { em: Date.now(), linhas });
  return linhas.map(paraOportunidade).filter((o): o is Oportunidade => o !== null);
}
