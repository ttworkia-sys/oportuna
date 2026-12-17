/**
 * Envio de e-mail pelo Brevo (padrão) ou pelo Resend.
 * - BREVO_API_KEY: funciona sem domínio próprio (plano grátis: 300 e-mails/dia).
 * - RESEND_API_KEY: use quando tiver um domínio próprio verificado no Resend.
 * As chaves ficam nos segredos do Supabase, nunca no código.
 */

export interface Email {
  para: string;
  assunto: string;
  html: string;
  texto: string;
  descadastro?: string; // link do cabeçalho List-Unsubscribe (só nos avisos)
}

export interface ConfigEmail {
  brevoKey?: string;
  resendKey?: string;
  remetente: string; // e-mail que aparece como remetente
  nomeRemetente: string;
  /** Só para testes locais: troca o endereço da API. */
  apiBase?: string;
}

export function configDoAmbiente(env: (k: string) => string | undefined): ConfigEmail {
  return {
    brevoKey: env('BREVO_API_KEY'),
    resendKey: env('RESEND_API_KEY'),
    remetente: env('EMAIL_REMETENTE') ?? '',
    nomeRemetente: env('EMAIL_REMETENTE_NOME') ?? 'Oportuna',
    apiBase: env('EMAIL_API_BASE'),
  };
}

export async function enviarEmail(email: Email, c: ConfigEmail, fetcher: typeof fetch = fetch): Promise<void> {
  if (!c.remetente) throw new Error('Falta EMAIL_REMETENTE');
  const cabecalhos = email.descadastro ? { 'List-Unsubscribe': `<${email.descadastro}>` } : undefined;

  if (c.brevoKey) {
    const r = await fetcher(`${c.apiBase ?? 'https://api.brevo.com'}/v3/smtp/email`, {
      method: 'POST',
      headers: { 'api-key': c.brevoKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: c.nomeRemetente, email: c.remetente },
        to: [{ email: email.para }],
        subject: email.assunto,
        htmlContent: email.html,
        textContent: email.texto,
        headers: cabecalhos,
      }),
    });
    if (!r.ok) throw new Error(`Brevo respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return;
  }

  if (c.resendKey) {
    const r = await fetcher(`${c.apiBase ?? 'https://api.resend.com'}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${c.resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `${c.nomeRemetente} <${c.remetente}>`,
        to: [email.para],
        subject: email.assunto,
        html: email.html,
        text: email.texto,
        headers: cabecalhos,
      }),
    });
    if (!r.ok) throw new Error(`Resend respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return;
  }

  throw new Error('Falta BREVO_API_KEY ou RESEND_API_KEY');
}

/**
 * O Brevo desativa a chave depois de 90 dias sem uso. Uma consulta leve por dia
 * (estatísticas de ontem, sem enviar nada) mantém a chave viva mesmo sem avisos.
 */
export async function manterChaveAtiva(c: ConfigEmail, fetcher: typeof fetch = fetch): Promise<boolean> {
  if (!c.brevoKey) return false;
  const r = await fetcher(`${c.apiBase ?? 'https://api.brevo.com'}/v3/smtp/statistics/aggregatedReport?days=1`, {
    headers: { 'api-key': c.brevoKey, Accept: 'application/json' },
  });
  await r.body?.cancel();
  return r.ok;
}
