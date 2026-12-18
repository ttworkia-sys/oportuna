/**
 * Item da fonte → linha da tabela `oportunidades_coletadas` (ou o motivo do descarte).
 * Função pura, testada no `npm test`.
 */
import {
  avisaEncerramento,
  classificarCategoria,
  extrairPrazo,
  modalidadeDoTexto,
  pareceOportunidade,
  type CategoriaColeta,
  type ItemBruto,
} from './classificar.ts';
import type { Fonte } from './fontes.ts';
import { chaveDoTitulo, dominioPermitido, hash, resumir, slugificar, urlCanonica } from './texto.ts';

export interface Registro {
  id: string;
  slug: string;
  fonte_id: string;
  fonte_nome: string;
  fonte_url: string;
  titulo: string;
  resumo: string;
  instituicao: string;
  categoria: CategoriaColeta;
  local: string;
  uf: string | null;
  modalidade: 'Online' | null;
  inscricao_inicio: string | null;
  inscricao_fim: string | null;
  prazo_trecho: string | null;
  link_oficial: string;
  chave_url: string;
  chave_titulo: string;
  encerrada_na_fonte: boolean;
  publicado_na_fonte: string | null;
}

export type Descarte =
  | 'link-invalido'
  | 'fora-do-dominio'
  | 'titulo-curto'
  | 'nao-e-oportunidade'
  | 'sem-categoria'
  | 'antigo';

const DIA = 86_400_000;

/** Nome curto do site, para buscas sem instituição definida: "https://www.ufpe.br/x" → "ufpe.br". */
export function dominioDe(link: string): string {
  return new URL(link).hostname.replace(/^www\./, '');
}

export function transformar(item: ItemBruto, fonte: Fonte, hojeIso: string): Registro | Descarte {
  const chaveUrl = urlCanonica(item.link);
  if (!chaveUrl) return 'link-invalido';
  if (!dominioPermitido(item.link, fonte.dominios)) return 'fora-do-dominio';

  const titulo = item.titulo.replace(/\s+/g, ' ').trim();
  if (titulo.length < 12) return 'titulo-curto';

  const maxDias = fonte.maxDias ?? 120;
  if (item.publicadoEm) {
    const idade = (Date.parse(`${hojeIso}T00:00:00Z`) - Date.parse(`${item.publicadoEm}T00:00:00Z`)) / DIA;
    if (idade > maxDias) return 'antigo';
  }

  if (!pareceOportunidade(titulo, item.texto)) return 'nao-e-oportunidade';
  const categoria = classificarCategoria(titulo, item.texto, fonte.categoriaPadrao);
  if (!categoria) return 'sem-categoria';

  const prazo = extrairPrazo(`${titulo}. ${item.texto}`, item.publicadoEm ?? hojeIso);
  const instituicao = fonte.instituicao || dominioDe(item.link);
  const h = hash(chaveUrl);

  return {
    id: `c-${h.slice(0, 12)}`,
    slug: `${slugificar(titulo)}-${h.slice(0, 6)}`,
    fonte_id: fonte.id,
    fonte_nome: fonte.nome,
    fonte_url: fonte.pagina,
    titulo: resumir(titulo, 160),
    resumo: resumir(item.texto || titulo, 360),
    instituicao,
    categoria,
    local: fonte.local,
    uf: fonte.uf,
    modalidade: modalidadeDoTexto(titulo, item.texto) ?? null,
    inscricao_inicio: prazo?.inicio ?? null,
    inscricao_fim: prazo?.fim ?? null,
    prazo_trecho: prazo ? resumir(prazo.trecho, 300) : null,
    link_oficial: item.link,
    chave_url: chaveUrl,
    chave_titulo: chaveDoTitulo(instituicao, titulo),
    encerrada_na_fonte: avisaEncerramento(titulo, item.texto),
    publicado_na_fonte: item.publicadoEm ?? null,
  };
}

/** Tira repetidos dentro de uma mesma coleta (mesmo link ou mesmo título da mesma instituição). */
export function semRepetidos(registros: Registro[]): Registro[] {
  const urls = new Set<string>();
  const titulos = new Set<string>();
  return registros.filter((r) => {
    if (urls.has(r.chave_url) || titulos.has(r.chave_titulo)) return false;
    urls.add(r.chave_url);
    titulos.add(r.chave_titulo);
    return true;
  });
}
