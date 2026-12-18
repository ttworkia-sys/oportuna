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
 * `conferida: true` = o endereço respondeu com um feed no teste de fontes (data no comentário).
 * Fonte que deixar de responder só aparece como erro no relatório; a coleta das outras continua.
 *
 * Testados e deixados de fora em 18/12/2026: feeds de notícias da CAPES, CNPq, MEC e Inep
 * (os endereços RSS do gov.br respondem 404), IFSP (bloqueia acesso automático, 403),
 * Fiocruz, UFBA e UFPE (não responderam a tempo), UFU, UFOP e UFPA (feeds parados há meses).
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
  // Conferidas no teste de fontes de 18/12/2026.

  // ---------------------------------------------------------------- Sudeste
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
    conferida: true,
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
    conferida: true,
  },
  {
    id: 'unesp-jornal',
    nome: 'Jornal da Unesp',
    instituicao: 'Unesp',
    tipo: 'rss',
    url: 'https://jornal.unesp.br/feed/',
    pagina: 'https://jornal.unesp.br',
    dominios: ['unesp.br'],
    uf: 'SP',
    local: 'São Paulo (SP)',
    ativa: true,
    conferida: true,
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
    conferida: true,
  },
  {
    id: 'ufjf-noticias',
    nome: 'UFJF, notícias',
    instituicao: 'UFJF',
    tipo: 'rss',
    url: 'https://www2.ufjf.br/noticias/feed/',
    pagina: 'https://www2.ufjf.br/noticias',
    dominios: ['ufjf.br'],
    uf: 'MG',
    local: 'Juiz de Fora (MG)',
    ativa: true,
    conferida: true,
  },
  {
    id: 'ufes-noticias',
    nome: 'Ufes, notícias',
    instituicao: 'Ufes',
    tipo: 'rss',
    url: 'https://www.ufes.br/rss.xml',
    pagina: 'https://www.ufes.br',
    dominios: ['ufes.br'],
    uf: 'ES',
    local: 'Vitória (ES)',
    ativa: true,
    conferida: true,
  },

  // ---------------------------------------------------------------- Sul
  {
    id: 'ufpr-noticias',
    nome: 'UFPR, notícias',
    instituicao: 'UFPR',
    tipo: 'rss',
    url: 'https://ufpr.br/feed/',
    pagina: 'https://ufpr.br',
    dominios: ['ufpr.br'],
    uf: 'PR',
    local: 'Curitiba (PR)',
    ativa: true,
    conferida: true,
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
    conferida: true,
  },
  {
    id: 'ufrgs-jornal',
    nome: 'Jornal da UFRGS',
    instituicao: 'UFRGS',
    tipo: 'rss',
    url: 'https://www.ufrgs.br/jornal/feed/',
    pagina: 'https://www.ufrgs.br/jornal',
    dominios: ['ufrgs.br'],
    uf: 'RS',
    local: 'Porto Alegre (RS)',
    ativa: true,
    conferida: true,
  },
  {
    id: 'ufsm-noticias',
    nome: 'UFSM, notícias',
    instituicao: 'UFSM',
    tipo: 'rss',
    url: 'https://www.ufsm.br/feed',
    pagina: 'https://www.ufsm.br',
    dominios: ['ufsm.br'],
    uf: 'RS',
    local: 'Santa Maria (RS)',
    ativa: true,
    conferida: true,
  },

  // ---------------------------------------------------------------- Centro-Oeste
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
    conferida: true,
  },
  {
    id: 'ufg-jornal',
    nome: 'Jornal UFG',
    instituicao: 'UFG',
    tipo: 'rss',
    url: 'https://jornal.ufg.br/feed/',
    pagina: 'https://jornal.ufg.br',
    dominios: ['ufg.br'],
    uf: 'GO',
    local: 'Goiânia (GO)',
    ativa: true,
    conferida: true,
  },
  {
    id: 'ufms-noticias',
    nome: 'UFMS, notícias',
    instituicao: 'UFMS',
    tipo: 'rss',
    url: 'https://www.ufms.br/feed/',
    pagina: 'https://www.ufms.br',
    dominios: ['ufms.br'],
    uf: 'MS',
    local: 'Campo Grande (MS)',
    ativa: true,
    conferida: true,
  },

  // ---------------------------------------------------------------- Nordeste
  {
    id: 'ifpe-noticias',
    nome: 'IFPE, notícias',
    instituicao: 'IFPE',
    tipo: 'rss',
    url: 'https://portal.ifpe.edu.br/feed/',
    pagina: 'https://portal.ifpe.edu.br',
    dominios: ['ifpe.edu.br'],
    uf: 'PE',
    local: 'Pernambuco (PE)',
    ativa: true,
    conferida: true,
  },

  // ---------------------------------------------------------------- Norte
  {
    id: 'ufam-noticias',
    nome: 'Ufam, notícias',
    instituicao: 'Ufam',
    tipo: 'rss',
    url: 'https://ufam.edu.br/ultimas-noticias.feed?type=rss',
    pagina: 'https://ufam.edu.br',
    dominios: ['ufam.edu.br'],
    uf: 'AM',
    local: 'Manaus (AM)',
    ativa: true,
    conferida: true,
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
