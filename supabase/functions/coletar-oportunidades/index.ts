/**
 * Tarefa agendada (pg_cron, todo dia às 6h20 de Brasília): coleta oportunidades
 * das fontes oficiais de `_shared/coleta/fontes.ts` e grava no banco.
 *
 * 1. Lê cada fonte (RSS, API do WordPress, busca na web) e descarta o que não for
 *    oportunidade para estudantes ou não vier de um domínio oficial da fonte.
 * 2. Grava sem repetir (mesmo link ou mesmo título da mesma instituição).
 * 3. Atualiza a situação: prazo vencido → encerrada; antigas → arquivadas.
 * 4. Confere se os links continuam no ar (link que sumiu duas vezes sai do site).
 *
 * Só aceita chamadas com o cabeçalho x-oportuna-cron igual ao segredo CRON_SECRET.
 * Corpo opcional: {"simular": true} coleta e devolve o relatório sem gravar nada.
 * Segredo opcional: BRAVE_SEARCH_API_KEY (liga a busca em sites oficiais de todo o Brasil).
 */
import { coletarTudo } from '../_shared/coleta/coletar.ts';
import { FONTES } from '../_shared/coleta/fontes.ts';

const env = (k: string) => Deno.env.get(k) || undefined;

function mesmaSenha(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let dif = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) dif |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return dif === 0;
}

const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json' } });

function banco(url: string, chave: string) {
  const base = `${url.replace(/\/$/, '')}/rest/v1`;
  return <T = unknown>(nome: string, args: Record<string, unknown> = {}) =>
    fetch(`${base}/rpc/${nome}`, {
      method: 'POST',
      headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    }).then(async (r) => {
      if (!r.ok) throw new Error(`Banco respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
      const t = await r.text();
      return (t ? JSON.parse(t) : null) as T;
    });
}

/** O link ainda existe? Só 404 e 410 contam como "sumiu"; erro de rede ou servidor fora do ar não. */
async function linkExiste(link: string): Promise<boolean | null> {
  try {
    const r = await fetch(link, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'User-Agent': 'OportunaColetor/1.0 (+https://ttworkia-sys.github.io/oportuna/)' },
      signal: AbortSignal.timeout(10_000),
    });
    await r.body?.cancel();
    if (r.status === 404 || r.status === 410) return false;
    return r.ok ? true : null;
  } catch {
    return null;
  }
}

const hojeEmBrasilia = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  const segredo = env('CRON_SECRET');
  if (!segredo || !mesmaSenha(req.headers.get('x-oportuna-cron') ?? '', segredo)) {
    return json({ erro: 'não autorizado' }, 401);
  }
  const corpo = await req.json().catch(() => ({}));
  const simular = corpo?.simular === true;

  const inicio = Date.now();
  const { registros, relatorio } = await coletarTudo(FONTES, {
    hojeIso: hojeEmBrasilia(),
    chaveBusca: env('BRAVE_SEARCH_API_KEY'),
  });

  if (simular) {
    return json({ simulacao: true, relatorio, exemplos: registros.slice(0, 30) });
  }

  const rpc = banco(env('SUPABASE_URL')!, env('SUPABASE_SERVICE_ROLE_KEY')!);
  const resumo: Record<string, unknown> = { fontes: relatorio, aceitos: registros.length };
  try {
    // Em lotes, para não mandar um pedido gigante.
    let novos = 0;
    let atualizados = 0;
    for (let i = 0; i < registros.length; i += 100) {
      const r = await rpc<{ novos: number; atualizados: number }>('registrar_coletadas', { itens: registros.slice(i, i + 100) });
      novos += r.novos;
      atualizados += r.atualizados;
    }
    resumo.novos = novos;
    resumo.atualizados = atualizados;
    resumo.situacoes = await rpc('atualizar_situacoes');

    // Conferência dos links, com o tempo que sobrar (a função tem limite de duração).
    const links = await rpc<{ id: string; link_oficial: string }[]>('links_para_conferir', { quantos: 40 });
    let conferidos = 0;
    let sumiram = 0;
    for (let i = 0; i < links.length && Date.now() - inicio < 100_000; i += 8) {
      await Promise.all(
        links.slice(i, i + 8).map(async (l) => {
          const existe = await linkExiste(l.link_oficial);
          if (existe === null) return;
          conferidos++;
          if (!existe) sumiram++;
          await rpc('marcar_link', { oportunidade: l.id, existe });
        }),
      );
    }
    resumo.links = { conferidos, sumiram };
    resumo.duracaoMs = Date.now() - inicio;
    await rpc('registrar_coleta', { resumo });
  } catch (e) {
    return json({ erro: (e as Error).message, ...resumo }, 500);
  }
  return json(resumo);
});
