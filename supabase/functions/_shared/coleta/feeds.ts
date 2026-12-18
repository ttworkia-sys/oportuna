/**
 * Leitura de RSS 2.0, Atom e da API REST do WordPress, sem bibliotecas externas
 * (funciona igual no Deno do Supabase e no Node dos testes).
 */
import type { ItemBruto } from './classificar.ts';
import { decodificarEntidades, textoLimpo } from './texto.ts';

function campo(bloco: string, ...nomes: string[]): string | undefined {
  for (const nome of nomes) {
    const re = new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`, 'i');
    const m = re.exec(bloco);
    if (m) return m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim();
  }
  return undefined;
}

/** Link do Atom: <link rel="alternate" href="..."/> (ou o primeiro com href). */
function linkAtom(bloco: string): string | undefined {
  const links = [...bloco.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]);
  const attr = (a: string, nome: string) => new RegExp(`${nome}\\s*=\\s*["']([^"']*)["']`, 'i').exec(a)?.[1];
  const alternativo = links.find((a) => !attr(a, 'rel') || attr(a, 'rel') === 'alternate');
  const href = attr(alternativo ?? links[0] ?? '', 'href');
  return href ? decodificarEntidades(href) : undefined;
}

/** "Tue, 15 Dec 2026 10:00:00 -0300" ou "2026-12-15T10:00:00Z" → "2026-12-15". */
export function dataIso(valor?: string): string | undefined {
  if (!valor) return undefined;
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(valor.trim());
  if (iso) return iso[1];
  const t = Date.parse(valor);
  if (Number.isNaN(t)) return undefined;
  // Horário de Brasília: uma notícia das 23h do dia 15 é do dia 15, não 16.
  return new Date(t - 3 * 3_600_000).toISOString().slice(0, 10);
}

/** Itens de um RSS 2.0, RDF ou Atom. Itens sem título ou sem link são ignorados. */
export function lerFeed(xml: string): ItemBruto[] {
  const blocos = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
  const itens: ItemBruto[] = [];
  for (const [, tipo, bloco] of blocos) {
    const titulo = textoLimpo(campo(bloco, 'title') ?? '');
    const link =
      tipo.toLowerCase() === 'entry'
        ? linkAtom(bloco)
        : textoLimpo(campo(bloco, 'link') ?? '') || campo(bloco, 'guid');
    const corpo = campo(bloco, 'content:encoded', 'description', 'summary', 'content') ?? '';
    const data = campo(bloco, 'pubDate', 'published', 'updated', 'dc:date');
    if (!titulo || !link) continue;
    itens.push({ titulo, link: link.trim(), texto: textoLimpo(corpo), publicadoEm: dataIso(data) });
  }
  return itens;
}

interface PostWordPress {
  link?: string;
  date?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
}

/** Posts da API REST do WordPress (/wp-json/wp/v2/posts). */
export function lerWordPress(json: unknown): ItemBruto[] {
  if (!Array.isArray(json)) return [];
  return (json as PostWordPress[])
    .map((p) => ({
      titulo: textoLimpo(p.title?.rendered ?? ''),
      link: (p.link ?? '').trim(),
      texto: textoLimpo(p.content?.rendered || p.excerpt?.rendered || ''),
      publicadoEm: dataIso(p.date),
    }))
    .filter((i) => i.titulo && i.link);
}

interface ResultadoBrave {
  title?: string;
  url?: string;
  description?: string;
  page_age?: string;
}

/** Resultados da Brave Search API (web.results). */
export function lerBuscaBrave(json: unknown): ItemBruto[] {
  const resultados = (json as { web?: { results?: ResultadoBrave[] } } | null)?.web?.results;
  if (!Array.isArray(resultados)) return [];
  return resultados
    .map((r) => ({
      titulo: textoLimpo(r.title ?? ''),
      link: (r.url ?? '').trim(),
      texto: textoLimpo(r.description ?? ''),
      publicadoEm: dataIso(r.page_age),
    }))
    .filter((i) => i.titulo && i.link);
}
