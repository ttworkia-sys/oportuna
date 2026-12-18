/**
 * Regras que transformam um item de uma fonte (notícia, post, resultado de busca)
 * em uma oportunidade, ou descartam o item.
 *
 * Princípio: NADA é inventado. Título, resumo e link vêm da fonte. Prazo só entra
 * quando o texto da fonte diz claramente ("inscrições até 15/03/2027"), e o trecho
 * usado fica guardado para quem quiser conferir. Na dúvida, fica "Prazo no edital".
 */
import { normalizar } from './texto.ts';

export type CategoriaColeta =
  | 'vestibulares'
  | 'bolsas'
  | 'cursos'
  | 'eventos'
  | 'competicoes'
  | 'intercambios'
  | 'programas'
  | 'estagios';

export const CATEGORIAS_COLETA: CategoriaColeta[] = [
  'vestibulares',
  'bolsas',
  'cursos',
  'eventos',
  'competicoes',
  'intercambios',
  'programas',
  'estagios',
];

/**
 * Palavras de cada categoria, na ordem de prioridade (a primeira que combinar vence).
 * Ex.: "bolsa de intercâmbio" é intercâmbio; "curso preparatório para olimpíada" é competição.
 */
const REGRAS_CATEGORIA: [CategoriaColeta, RegExp][] = [
  ['estagios', /\bestagi(o|os|ario|arios)\b|jovem aprendiz/],
  ['intercambios', /\bintercambio|mobilidade (academica )?internacional|\bdoutorado sanduiche|\bestudar no exterior|\bgraduacao no exterior/],
  ['competicoes', /\bolimpiada|\bcompeticao|\bconcurso (de|cultural|literario)|\bmaratona de|\bhackathon|\bdesafio\b|\bpremio\b/],
  ['vestibulares', /\bvestibular|\bsisu\b|\benem\b|\bprocesso seletivo (de ingresso|para ingresso|para (cursos de )?graduacao)|\bselecao para (cursos de )?graduacao|\bingresso (em|nos) cursos/],
  ['bolsas', /\bbolsas?\b|\bauxilio estudantil|\biniciacao cientifica|\bpibic\b|\bpibiti\b|\bmonitoria\b/],
  ['cursos', /\bcursos?\b|\bcapacitacao\b|\bminicurso|\boficinas?\b|\bformacao (gratuita|continuada|inicial)|\bqualificacao profissional|\bpreparatorio\b|\bpre-vestibular|\bmooc\b/],
  ['eventos', /\bcongresso|\bseminario|\bsimposio|\bfeira\b|\bmostra\b|\bsemana (de|da|do|academica|nacional)|\bpalestra|\bworkshop|\bjornada\b|\bencontro\b|\bcolóquio|\bcoloquio|\bfestival\b/],
  ['programas', /\bprograma\b|\bprojeto de extensao|\bresidencia (pedagogica|artistica)|\bmentoria/],
];

/** Sinal claro de convite para participar: inscrição, edital, submissão, candidatura. */
const CHAMADA =
  /\binscri(coes|cao|ve-se|va-se|tos)|\binscreva|\bedital\b|\bchamada (publica|para)|\bcandidat(ura|aturas|e-se)|\bsubmiss(ao|oes)\b|\bestao abertas|\babre (as )?inscricoes/;

/**
 * Título que oferece algo ("abre", "oferece", "lança", "vagas"...). Só vale junto com
 * uma chamada clara no texto: evita notícias como "estudantes levam projetos a competições".
 */
const OFERTA_TITULO =
  /\b(abre|abrem|lanca|lancam|oferece|oferecem|recebe|recebem|seleciona|selecionam|convida|promove|promovem|realiza|realizara|realizam|sedia|prorroga|disponibiliza)\b|\bvagas?\b|\bselecao\b|\bprocesso seletivo/;

/**
 * Itens que não são oportunidades para estudantes (resultados, editais de servidores,
 * licitações, notas oficiais...). Conferido no título.
 */
const DESCARTE_TITULO =
  /\bresultado|\bgabarito|\bhomologa|\bconvoca(cao|dos)|\bclassificacao (final|preliminar)|\baprovados\b|\bnota de (pesar|falecimento|esclarecimento|repudio)|\bfalecimento|\blicitacao|\bpregao\b|\bconcurso publico|\bdocentes?\b|\bprofessor (substituto|visitante|efetivo)|\bservidor(es)?\b|\btecnico-administrativo|\btecnicos administrativos|\bcontratacao de|\bterceirizad|\berrata\b|\bretificacao\b|\bprorroga(cao)? de contrato|\bpos-doutorado em empresa|\bprofessor(es|as)?\b|\bvoluntari[oa]s\b|\bresidencias? medicas?|\bdivulga(da|do|das|dos)?\b|\bboletim\b|\blista de\b|\bconheca\b/;

const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

export interface ItemBruto {
  titulo: string;
  /** Texto do item (sem HTML). */
  texto: string;
  link: string;
  /** Data de publicação na fonte (AAAA-MM-DD), se informada. */
  publicadoEm?: string;
}

export interface Prazo {
  inicio?: string;
  fim?: string;
  /** Trecho do texto da fonte de onde as datas saíram. */
  trecho: string;
}

/** A categoria do item, pelas palavras. `padrao` vale quando a fonte só publica um tipo. */
export function classificarCategoria(titulo: string, texto: string, padrao?: CategoriaColeta): CategoriaColeta | null {
  const t = normalizar(titulo);
  for (const [cat, re] of REGRAS_CATEGORIA) if (re.test(t)) return cat;
  const corpo = normalizar(texto.slice(0, 600));
  for (const [cat, re] of REGRAS_CATEGORIA) if (re.test(corpo)) return cat;
  return padrao ?? null;
}

/** É uma oportunidade com chamada para estudantes? */
export function pareceOportunidade(titulo: string, texto: string): boolean {
  const t = normalizar(titulo);
  if (DESCARTE_TITULO.test(t)) return false;
  if (CHAMADA.test(t)) return true;
  return OFERTA_TITULO.test(t) && CHAMADA.test(normalizar(texto.slice(0, 1500)));
}

/** "Inscrições encerradas", "prazo encerrado"... */
export function avisaEncerramento(titulo: string, texto: string): boolean {
  const t = normalizar(`${titulo} ${texto.slice(0, 400)}`);
  return /inscricoes (estao )?encerradas|inscricoes (foram )?encerrad|prazo (de inscricao )?encerrad|selecao encerrada/.test(t);
}

/** O item diz que é online? (só marca quando o texto diz). */
export function modalidadeDoTexto(titulo: string, texto: string): 'Online' | undefined {
  const t = normalizar(`${titulo} ${texto.slice(0, 800)}`);
  return /\bonline\b|\ba distancia\b|\bead\b|\bremoto\b|\bvirtual\b/.test(t) ? 'Online' : undefined;
}

const pad = (n: number) => String(n).padStart(2, '0');

function dataValida(a: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31 || a < 2000 || a > 2100) return null;
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null; // 31/02 não existe
  return `${a}-${pad(m)}-${pad(d)}`;
}

/** Quando o texto não diz o ano, só aceitamos se a data cair até 6 meses depois da publicação. */
function comAno(d: number, m: number, a: number | undefined, publicadoEm?: string): string | null {
  if (a) return dataValida(a < 100 ? 2000 + a : a, m, d);
  if (!publicadoEm) return null;
  const pub = new Date(`${publicadoEm}T00:00:00Z`);
  for (const ano of [pub.getUTCFullYear(), pub.getUTCFullYear() + 1]) {
    const iso = dataValida(ano, m, d);
    if (!iso) continue;
    const dias = (new Date(`${iso}T00:00:00Z`).getTime() - pub.getTime()) / 86_400_000;
    if (dias >= -7 && dias <= 183) return iso;
  }
  return null;
}

const MES = '(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)';
// "15/03/2027", "15/03", "15.03.27", "15 de março de 2027", "15 de março", "1º de abril"
const DATA = `(\\d{1,2})(?:º|o)?(?:\\s*[/.]\\s*(\\d{1,2})(?:\\s*[/.]\\s*(\\d{2,4}))?|\\s+de\\s+${MES}(?:\\s+de\\s+(\\d{4}))?)`;
// Primeira data de um período pode vir só com o dia: "entre 3 e 14 de fevereiro".
const DATA_INICIO = `(\\d{1,2})(?:º|o)?(?:\\s*[/.]\\s*(\\d{1,2})(?:\\s*[/.]\\s*(\\d{2,4}))?|\\s+de\\s+${MES}(?:\\s+de\\s+(\\d{4}))?)?`;

interface DataAchada {
  iso: string;
}

function lerData(m: RegExpExecArray, i: number, publicadoEm?: string): DataAchada | null {
  const d = Number(m[i]);
  const mesNum = m[i + 1] ? Number(m[i + 1]) : m[i + 3] ? MESES[m[i + 3]] : NaN;
  const anoTxt = m[i + 2] ?? m[i + 4];
  const ano = anoTxt ? Number(anoTxt) : undefined;
  if (!mesNum) return null;
  const iso = comAno(d, mesNum, ano, publicadoEm);
  return iso ? { iso } : null;
}

const PALAVRA_INSCRICAO = /inscri|submiss|candidatura|cadastr/;

/**
 * A data encontrada é da inscrição? Não quando vem logo depois de "será", "acontece",
 * "ocorre" (é a data do evento) e só quando a palavra "inscrição" (ou parecida) está perto.
 */
function dataDaInscricao(frase: string, inicio: number, tamanho: number): boolean {
  const antes = frase.slice(Math.max(0, inicio - 40), inicio);
  if (/\b(sera|serao|acontece|acontecem|acontecera|ocorre|ocorrem|ocorrera|realizad[oa]s?|marcad[oa]s? para)\s*$/.test(antes)) return false;
  const perto = frase.slice(Math.max(0, inicio - 150), inicio + tamanho + 80);
  return PALAVRA_INSCRICAO.test(perto);
}

/**
 * Prazo de inscrição dito com todas as letras no texto da fonte.
 * Só olha frases que falam de inscrição/submissão/candidatura. Na dúvida, devolve null.
 */
export function extrairPrazo(textoOriginal: string, publicadoEm?: string): Prazo | null {
  // Trabalha no texto sem acento, mas devolve o trecho original (mesmas posições: NFD + remoção
  // mudaria o tamanho, por isso as frases são separadas antes).
  const frases = textoOriginal
    .split(/(?<=[.!?;])\s+|\n+/)
    .map((f) => f.trim())
    .filter((f) => f.length > 0 && f.length <= 400);

  for (const frase of frases) {
    const n = normalizar(frase);
    if (!PALAVRA_INSCRICAO.test(n)) continue;

    // Período: "de 10/02 a 15/03/2027", "entre 10 e 20 de março", "10/02/2027 a 15/03/2027"
    for (const periodo of n.matchAll(new RegExp(`(?:\\bde|\\bentre|a partir de|periodo de)\\s+${DATA_INICIO}\\s*(?:a|ate|e|-|–)\\s*${DATA}`, 'g'))) {
      if (!dataDaInscricao(n, periodo.index ?? 0, periodo[0].length)) continue;
      const fim = lerData(periodo, 6, publicadoEm);
      // "entre 10 e 20 de março": o início herda mês/ano do fim.
      let ini = lerData(periodo, 1, publicadoEm);
      if (!ini && fim && !periodo[2] && !periodo[4] && Number(periodo[1]) <= Number(fim.iso.slice(8))) {
        const [a, mm] = fim.iso.split('-').map(Number);
        const iso = dataValida(a, mm, Number(periodo[1]));
        ini = iso ? { iso } : null;
      }
      if (ini && fim && ini.iso <= fim.iso) return { inicio: ini.iso, fim: fim.iso, trecho: frase };
    }

    // Fim: "até 15/03/2027", "até o dia 15 de março", "prazo final: 15/03"
    for (const ate of n.matchAll(new RegExp(`(?:\\bate|prazo final|encerram(?:-se)? em|terminam em|vao ate)\\s*(?:as \\d{1,2}h\\d{0,2}\\s*(?:do|de)?\\s*)?(?:o dia|dia|:)?\\s*${DATA}`, 'g'))) {
      if (!dataDaInscricao(n, ate.index ?? 0, ate[0].length)) continue;
      const fim = lerData(ate, 1, publicadoEm);
      if (fim) return { fim: fim.iso, trecho: frase };
    }
  }
  return null;
}
