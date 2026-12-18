/**
 * Ferramentas de texto do coletor de oportunidades.
 * Funções puras (sem internet), usadas pela função `coletar-oportunidades` e testadas no `npm test`.
 */

const ENTIDADES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  laquo: '«',
  raquo: '»',
  ordm: 'º',
  ordf: 'ª',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

/** Troca &amp;, &#233;, &#xE9; e companhia pelos caracteres de verdade. */
export function decodificarEntidades(texto: string): string {
  return texto.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (inteira, nome: string) => {
    if (nome[0] === '#') {
      const n = nome[1].toLowerCase() === 'x' ? parseInt(nome.slice(2), 16) : parseInt(nome.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : inteira;
    }
    return ENTIDADES[nome.toLowerCase()] ?? inteira;
  });
}

/** HTML vira texto corrido: sem tags, sem scripts, com espaços arrumados. */
export function textoLimpo(html: string): string {
  const semBlocos = html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodificarEntidades(decodificarEntidades(semBlocos))
    .replace(/[ \t\r\f\v ]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/** Corta no fim de uma palavra e põe reticências. */
export function resumir(texto: string, max = 320): string {
  const t = texto.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  const ultimoEspaco = corte.lastIndexOf(' ');
  return `${(ultimoEspaco > max * 0.6 ? corte.slice(0, ultimoEspaco) : corte).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Minúsculas e sem acentos: "Inscrições" vira "inscricoes". */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const PARAMETROS_DE_RASTREIO = /^(utm_\w+|fbclid|gclid|mc_cid|mc_eid|igshid|ref|source)$/i;

/**
 * Endereço canônico, para reconhecer o mesmo link escrito de jeitos diferentes:
 * sempre https, sem "www.", sem #âncora, sem parâmetros de rastreio e sem barra no fim.
 * Devolve null se não for um endereço http(s) válido.
 */
export function urlCanonica(endereco: string): string | null {
  let u: URL;
  try {
    u = new URL(endereco.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  u.protocol = 'https:';
  u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
  u.hash = '';
  u.port = '';
  for (const k of [...u.searchParams.keys()]) if (PARAMETROS_DE_RASTREIO.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  const caminho = u.pathname.replace(/\/+$/, '');
  return `https://${u.hostname}${caminho}${u.search}`;
}

/** O endereço é do domínio informado (ou de um subdomínio dele)? */
export function dominioPermitido(endereco: string, dominios: string[]): boolean {
  let host: string;
  try {
    host = new URL(endereco).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return false;
  }
  return dominios.some((d) => {
    const dom = d.toLowerCase().replace(/^www\./, '');
    return host === dom || host.endsWith(`.${dom}`);
  });
}

/** Hash curto e estável (FNV-1a de 64 bits, em hexadecimal). Igual no Deno e no Node. */
export function hash(texto: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x050c5d1f;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x01000193 ^ 0x2f) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

const PALAVRAS_VAZIAS = new Set(['a', 'o', 'as', 'os', 'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'nos', 'nas', 'para', 'por', 'com', 'um', 'uma']);

/**
 * Chave do título, para achar a mesma oportunidade publicada com outro link:
 * instituição + palavras do título, sem acento, sem pontuação e sem palavras vazias.
 */
export function chaveDoTitulo(instituicao: string, titulo: string): string {
  const palavras = normalizar(`${instituicao} ${titulo}`)
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !PALAVRAS_VAZIAS.has(p));
  return palavras.join(' ');
}

/** Pedaço de endereço amigável: "Bolsas de Mestrado 2027!" vira "bolsas-de-mestrado-2027". */
export function slugificar(texto: string, max = 48): string {
  const s = normalizar(texto)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s.slice(0, max).replace(/-+$/, '') || 'oportunidade';
}
