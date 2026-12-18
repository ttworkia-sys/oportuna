/**
 * Ligação com o Supabase (contas de verdade, lembretes e avisos).
 *
 * Os endereços vêm das variáveis de ambiente VITE_SUPABASE_URL e
 * VITE_SUPABASE_ANON_KEY (veja .env.example). Elas são públicas por natureza:
 * quem protege os dados são as regras do banco (RLS).
 * Sem elas, o site continua funcionando com as contas simuladas do navegador
 * e sem lembretes.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Leitura pública direta pela API REST (sem carregar a biblioteca do Supabase).
 * Usada para dados que qualquer visitante pode ver, como as oportunidades coletadas.
 */
export async function lerPublico<T>(caminho: string, sinal?: AbortSignal): Promise<T> {
  if (!temServidor) throw new Error('Servidor não configurado');
  const r = await fetch(`${URL_SUPABASE!.replace(/\/$/, '')}/rest/v1/${caminho}`, {
    headers: { apikey: CHAVE_PUBLICA!, Authorization: `Bearer ${CHAVE_PUBLICA!}`, Accept: 'application/json' },
    signal: sinal,
  });
  if (!r.ok) throw new Error(`Servidor respondeu ${r.status}`);
  return (await r.json()) as T;
}

/** O site está ligado a um servidor? */
export const temServidor = Boolean(URL_SUPABASE && CHAVE_PUBLICA);

let cliente: Promise<SupabaseClient> | null = null;

/** O cliente é carregado só quando é preciso, para a primeira tela abrir rápido. */
export function servidor(): Promise<SupabaseClient> {
  if (!temServidor) return Promise.reject(new Error('Servidor não configurado'));
  cliente ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL_SUPABASE!, CHAVE_PUBLICA!, {
      auth: {
        // "pkce": o link de confirmação volta com ?code=..., que convive com as rotas em #/...
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'oportuna:conta',
      },
    }),
  );
  return cliente;
}

/** Endereço do site (sem a parte #/...), para onde o link de confirmação volta. */
export const enderecoDoSite = () => `${window.location.origin}${window.location.pathname}`;

/** Mensagem amigável para quando a internet ou o servidor falham. */
export const ERRO_CONEXAO = 'Não foi possível falar com o servidor. Confira sua internet e tente de novo.';
