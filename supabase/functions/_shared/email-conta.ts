/**
 * E-mails da conta (confirmação de cadastro) enviados pela API do Brevo, pelo
 * "Send Email Hook" do Supabase Auth. Assim não é preciso configurar SMTP.
 * O Supabase assina cada chamada (padrão Standard Webhooks) com o segredo
 * SEND_EMAIL_HOOK_SECRET ("v1,whsec_..."), conferido aqui antes de enviar.
 */

const escapar = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const paraBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const paraB64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

/** Confere a assinatura do Supabase. Recusa chamadas com mais de 5 minutos. */
export async function assinaturaValida(
  segredo: string,
  cab: { id: string | null; tempo: string | null; assinatura: string | null },
  corpo: string,
  agoraSeg = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!segredo || !cab.id || !cab.tempo || !cab.assinatura) return false;
  const tempo = Number(cab.tempo);
  if (!Number.isFinite(tempo) || Math.abs(agoraSeg - tempo) > 300) return false;
  const chave = await crypto.subtle.importKey(
    'raw',
    paraBytes(segredo.replace(/^v1,/, '').replace(/^whsec_/, '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const esperada = paraB64(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(`${cab.id}.${cab.tempo}.${corpo}`)));
  return cab.assinatura.split(' ').some((p) => {
    const sig = p.split(',')[1] ?? '';
    if (sig.length !== esperada.length) return false;
    let dif = 0;
    for (let i = 0; i < sig.length; i++) dif |= sig.charCodeAt(i) ^ esperada.charCodeAt(i);
    return dif === 0;
  });
}

export interface PedidoEmailConta {
  user: { email: string };
  email_data: { token_hash: string; redirect_to?: string; email_action_type: string; site_url?: string };
}

/** Link que confirma o e-mail no Supabase e volta para o site. */
export function linkConfirmacao(supabaseUrl: string, p: PedidoEmailConta, siteUrl: string): string {
  const destino = p.email_data.redirect_to || siteUrl;
  const u = new URL(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/verify`);
  u.searchParams.set('token', p.email_data.token_hash);
  u.searchParams.set('type', p.email_data.email_action_type);
  u.searchParams.set('redirect_to', destino);
  return u.toString();
}

const TEXTOS: Record<string, { assunto: string; titulo: string; frase: string; botao: string }> = {
  signup: {
    assunto: 'Confirme seu e-mail na Oportuna',
    titulo: 'Confirme seu e-mail',
    frase: 'Falta só um passo para usar sua conta na Oportuna e receber os avisos dos seus lembretes.',
    botao: 'Confirmar meu e-mail',
  },
  email_change: {
    assunto: 'Confirme seu novo e-mail na Oportuna',
    titulo: 'Confirme seu novo e-mail',
    frase: 'Confirme para passar a usar este e-mail na sua conta da Oportuna.',
    botao: 'Confirmar novo e-mail',
  },
  recovery: {
    assunto: 'Criar uma nova senha na Oportuna',
    titulo: 'Criar uma nova senha',
    frase: 'Recebemos um pedido para trocar a senha da sua conta na Oportuna.',
    botao: 'Criar nova senha',
  },
  magiclink: {
    assunto: 'Seu link para entrar na Oportuna',
    titulo: 'Entrar na Oportuna',
    frase: 'Use o botão abaixo para entrar na sua conta.',
    botao: 'Entrar na minha conta',
  },
};

export function emailConta(tipo: string, link: string) {
  const t = TEXTOS[tipo] ?? TEXTOS.signup;
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapar(t.assunto)}</title></head>
<body style="margin:0;padding:0;background:#EAF2FA;font-family:'Nunito Sans',Arial,Helvetica,sans-serif;color:#263445">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAF2FA">
<tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
<tr><td style="padding:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:bold;color:#19365B">Oportuna</td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #D5E2EF;border-radius:20px;padding:24px">
<h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#19365B">${escapar(t.titulo)}</h1>
<p style="margin:12px 0 0;font-size:16px;line-height:1.5">${escapar(t.frase)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px"><tr><td style="background:#19365B;border-radius:12px">
<a href="${escapar(link)}" style="display:inline-block;padding:12px 20px;font-size:16px;font-weight:bold;color:#FFFFFF;text-decoration:none">${escapar(t.botao)}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 8px 0;font-size:13px;line-height:1.5;color:#5C6774">Não pediu isso? É só ignorar este e-mail.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const texto = `${t.titulo}\n\n${t.frase}\n\n${t.botao}: ${link}\n\nNão pediu isso? É só ignorar este e-mail.\n`;
  return { assunto: t.assunto, html, texto };
}
