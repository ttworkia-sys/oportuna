/**
 * Busca os itens de cada fonte e devolve as oportunidades prontas para o banco,
 * com um relatório por fonte. Usado pela função `coletar-oportunidades` e pelo
 * teste de fontes (`scripts/testar-fontes.ts`).
 */
import type { ItemBruto } from './classificar.ts';
import { lerBuscaBrave, lerFeed, lerWordPress } from './feeds.ts';
import type { Fonte } from './fontes.ts';
import { semRepetidos, transformar, type Descarte, type Registro } from './processar.ts';

export interface RelatorioFonte {
  fonte: string;
  ok: boolean;
  itens: number;
  aceitos: number;
  descartes: Partial<Record<Descarte, number>>;
  erro?: string;
}

export interface Opcoes {
  hojeIso: string;
  fetcher?: typeof fetch;
  /** Chave da Brave Search API (fonte do tipo 'busca'). */
  chaveBusca?: string;
  /** Tempo máximo por pedido, em ms. */
  limiteMs?: number;
}

const AGENTE = 'OportunaColetor/1.0 (+https://ttworkia-sys.github.io/oportuna/)';

async function baixar(url: string, o: Opcoes, headers: Record<string, string> = {}): Promise<string> {
  const f = o.fetcher ?? fetch;
  const r = await f(url, {
    headers: { 'User-Agent': AGENTE, Accept: 'application/rss+xml, application/atom+xml, application/json, text/xml;q=0.9, */*;q=0.5', ...headers },
    redirect: 'follow',
    signal: AbortSignal.timeout(o.limiteMs ?? 15_000),
  });
  if (!r.ok) throw new Error(`respondeu ${r.status}`);
  return await r.text();
}

/** Itens brutos de uma fonte, conforme o tipo. */
export async function lerFonte(fonte: Fonte, o: Opcoes): Promise<ItemBruto[]> {
  if (fonte.tipo === 'rss') {
    const xml = await baixar(fonte.url, o);
    if (!/<(rss|feed|rdf:RDF)\b/i.test(xml)) throw new Error('não devolveu um feed RSS/Atom');
    return lerFeed(xml);
  }
  if (fonte.tipo === 'wordpress') {
    const base = fonte.url.replace(/\/$/, '');
    const listas = await Promise.all(
      (fonte.termos?.length ? fonte.termos : ['']).map(async (termo) => {
        const q = new URLSearchParams({ per_page: '20', _fields: 'link,date,title,excerpt,content' });
        if (termo) q.set('search', termo);
        return lerWordPress(JSON.parse(await baixar(`${base}/wp-json/wp/v2/posts?${q}`, o)));
      }),
    );
    return listas.flat();
  }
  // Busca na web (Brave Search API): só com chave.
  if (!o.chaveBusca) throw new Error('sem chave da busca (BRAVE_SEARCH_API_KEY)');
  const itens: ItemBruto[] = [];
  for (const termo of fonte.termos ?? []) {
    const q = new URLSearchParams({ q: termo, country: 'BR', search_lang: 'pt-br', count: '20', freshness: 'pm' });
    const json = JSON.parse(await baixar(`${fonte.url}?${q}`, o, { 'X-Subscription-Token': o.chaveBusca, Accept: 'application/json' }));
    itens.push(...lerBuscaBrave(json));
  }
  return itens;
}

/** Coleta todas as fontes ativas (umas em paralelo com as outras). Uma fonte com erro não para as demais. */
export async function coletarTudo(fontes: Fonte[], o: Opcoes): Promise<{ registros: Registro[]; relatorio: RelatorioFonte[] }> {
  const ativas = fontes.filter((f) => f.ativa && (f.tipo !== 'busca' || o.chaveBusca));
  const resultados = await Promise.all(
    ativas.map(async (fonte) => {
      const rel: RelatorioFonte = { fonte: fonte.id, ok: true, itens: 0, aceitos: 0, descartes: {} };
      const aceitos: Registro[] = [];
      try {
        const itens = await lerFonte(fonte, o);
        rel.itens = itens.length;
        for (const item of itens) {
          const r = transformar(item, fonte, o.hojeIso);
          if (typeof r === 'string') rel.descartes[r] = (rel.descartes[r] ?? 0) + 1;
          else aceitos.push(r);
        }
      } catch (e) {
        rel.ok = false;
        rel.erro = (e as Error).message.slice(0, 200);
      }
      rel.aceitos = aceitos.length;
      return { rel, aceitos };
    }),
  );
  return {
    registros: semRepetidos(resultados.flatMap((r) => r.aceitos)),
    relatorio: resultados.map((r) => r.rel),
  };
}
