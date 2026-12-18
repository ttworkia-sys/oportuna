/**
 * FONTES de oportunidades coletadas automaticamente todo dia.
 *
 * Para adicionar uma fonte nova, copie um bloco e troque os valores (veja o README,
 * seção "Oportunidades de todo o Brasil"). Regras:
 * - Só sites oficiais: governo, universidades, institutos federais, fundações de
 *   pesquisa e organizações responsáveis pela própria oportunidade.
 * - `dominios`: os links aceitos dessa fonte. Item com link de outro site é descartado.
 * - `uf`: estado da instituição ('PE', 'SP'...) ou null quando a abrangência é nacional.
 * - Depois de adicionar, rode Actions > Testar fontes para ver se o endereço responde.
 *
 * Endereços ainda não conferidos por um teste aparecem com `conferida: false`.
 * Eles ficam ligados: se não responderem, a coleta só registra o erro e segue.
 */
import type { CategoriaColeta } from './classificar.ts';

export type TipoFonte = 'rss' | 'wordpress' | 'busca';

export interface Fonte {
  id: string;
  /** Nome mostrado no site, em "Fonte". */
  nome: string;
  /** Quem oferece as oportunidades dessa fonte. Vazio = usa o domínio do link (buscas). */
  instituicao: string;
  tipo: TipoFonte;
  /** Endereço do feed RSS/Atom, da API do WordPress (raiz do site) ou da API de busca. */
  url: string;
  /** Página pública da fonte (para o link "Fonte" no site). */
  pagina: string;
  dominios: string[];
  uf: string | null;
  /** O que mostrar em "Local" quando a fonte não diz nada mais específico. */
  local: string;
  /** Categoria usada quando as palavras do item não indicam outra (fontes de um tipo só). */
  categoriaPadrao?: CategoriaColeta;
  /** Termos de busca (WordPress e busca). */
  termos?: string[];
  /** Ignora itens publicados há mais de N dias (padrão 120). */
  maxDias?: number;
  ativa: boolean;
  /** true depois que o endereço foi testado e devolveu itens. */
  conferida: boolean;
}

/** Domínios oficiais aceitos nos resultados da busca na web. */
export const DOMINIOS_OFICIAIS = ['gov.br', 'edu.br', 'leg.br', 'jus.br', 'mp.br', 'fiocruz.br', 'embrapa.br', 'cnpq.br', 'capes.gov.br'];

export const FONTES: Fonte[] = [
  // ---------------------------------------------------------------- Nacional (governo)
  {
    id: 'capes-noticias',
    nome: 'CAPES, notícias',
    instituicao: 'CAPES',
    tipo: 'rss',
    url: 'https://www.gov.br/capes/pt-br/assuntos/noticias/RSS',
    pagina: 'https://www.gov.br/capes/pt-br/assuntos/noticias',
    dominios: ['gov.br'],
    uf: null,
    local: 'Consulte o edital',
    ativa: true,
    conferida: false,
  },
  {
    id: 'cnpq-noticias',
    nome: 'CNPq, notícias',
    instituicao: 'CNPq',
    tipo: 'rss',
    url: 'https://www.gov.br/cnpq/pt-br/assuntos/noticias/RSS',
    pagina: 'https://www.gov.br/cnpq/pt-br/assuntos/noticias',
    dominios: ['gov.br', 'cnpq.br'],
    uf: null,
    local: 'Consulte o edital',
    ativa: true,
    conferida: false,
  },
  {
    id: 'mec-noticias',
    nome: 'Ministério da Educação, notícias',
    instituicao: 'Ministério da Educação',
    tipo: 'rss',
    url: 'https://www.gov.br/mec/pt-br/assuntos/noticias/RSS',
    pagina: 'https://www.gov.br/mec/pt-br/assuntos/noticias',
    dominios: ['gov.br'],
    uf: null,
    local: 'Consulte o edital',
    ativa: true,
    conferida: false,
  },
  {
    id: 'inep-noticias',
    nome: 'Inep, notícias',
    instituicao: 'Inep',
    tipo: 'rss',
    url: 'https://www.gov.br/inep/pt-br/assuntos/noticias/RSS',
    pagina: 'https://www.gov.br/inep/pt-br/assuntos/noticias',
    dominios: ['gov.br'],
    uf: null,
    local: 'Consulte o edital',
    ativa: true,
    conferida: false,
  },

  // ---------------------------------------------------------------- Universidades e institutos
  {
    id: 'usp-jornal',
    nome: 'Jornal da USP',
    instituicao: 'USP',
    tipo: 'wordpress',
    url: 'https://jornal.usp.br',
    pagina: 'https://jornal.usp.br',
    dominios: ['usp.br'],
    uf: 'SP',
    local: 'São Paulo (SP)',
    termos: ['inscrições abertas', 'edital', 'seleção'],
    ativa: true,
    conferida: false,
  },
  {
    id: 'fapesp-agencia',
    nome: 'Agência FAPESP',
    instituicao: 'FAPESP',
    tipo: 'rss',
    url: 'https://agencia.fapesp.br/rss/',
    pagina: 'https://agencia.fapesp.br',
    dominios: ['fapesp.br'],
    uf: 'SP',
    local: 'São Paulo (SP)',
    ativa: true,
    conferida: false,
  },
  {
    id: 'ifsp-noticias',
    nome: 'IFSP, notícias',
    instituicao: 'Instituto Federal de São Paulo',
    tipo: 'rss',
    url: 'https://www.ifsp.edu.br/?format=feed&type=rss',
    pagina: 'https://www.ifsp.edu.br',
    dominios: ['ifsp.edu.br'],
    uf: 'SP',
    local: 'São Paulo (SP)',
    ativa: true,
    conferida: false,
  },
  {
    id: 'unb-noticias',
    nome: 'UnB Notícias',
    instituicao: 'Universidade de Brasília',
    tipo: 'rss',
    url: 'https://noticias.unb.br/?format=feed&type=rss',
    pagina: 'https://noticias.unb.br',
    dominios: ['unb.br'],
    uf: 'DF',
    local: 'Brasília (DF)',
    ativa: true,
    conferida: false,
  },
  {
    id: 'ufrj-noticias',
    nome: 'UFRJ, notícias',
    instituicao: 'UFRJ',
    tipo: 'rss',
    url: 'https://ufrj.br/feed/',
    pagina: 'https://ufrj.br',
    dominios: ['ufrj.br'],
    uf: 'RJ',
    local: 'Rio de Janeiro (RJ)',
    ativa: true,
    conferida: false,
  },
  {
    id: 'ufsc-noticias',
    nome: 'UFSC, notícias',
    instituicao: 'UFSC',
    tipo: 'rss',
    url: 'https://noticias.ufsc.br/feed/',
    pagina: 'https://noticias.ufsc.br',
    dominios: ['ufsc.br'],
    uf: 'SC',
    local: 'Florianópolis (SC)',
    ativa: true,
    conferida: false,
  },

  // ---------------------------------------------------------------- Busca na web (todo o Brasil)
  // Só funciona com o segredo BRAVE_SEARCH_API_KEY. Aceita apenas links de domínios oficiais.
  {
    id: 'busca-web',
    nome: 'Busca em sites oficiais',
    instituicao: '',
    tipo: 'busca',
    url: 'https://api.search.brave.com/res/v1/web/search',
    pagina: 'https://search.brave.com',
    dominios: DOMINIOS_OFICIAIS,
    uf: null,
    local: 'Consulte o edital',
    maxDias: 60,
    termos: [
      'inscrições abertas bolsas para estudantes edital',
      'inscrições abertas curso gratuito estudantes instituto federal',
      'inscrições abertas olimpíada estudantes',
      'edital intercâmbio estudantes inscrições abertas',
      'seleção estágio estudantes inscrições abertas universidade',
      'processo seletivo vestibular inscrições abertas universidade federal',
      'inscrições abertas iniciação científica edital',
      'inscrições abertas programa educacional estudantes ensino médio',
    ],
    ativa: true,
    conferida: false,
  },
];
