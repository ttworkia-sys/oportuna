// Send Email Hook do Supabase Auth: manda os e-mails da conta pela API do Brevo.
// Segredos usados: SEND_EMAIL_HOOK_SECRET, BREVO_API_KEY, EMAIL_REMETENTE, SITE_URL
// (SUPABASE_URL vem pronto do Supabase).
import { configDoAmbiente, enviarEmail } from '../_shared/enviar-email.ts';
import { assinaturaValida, emailConta, linkConfirmacao, type PedidoEmailConta } from '../_shared/email-conta.ts';

const env = (k: string) => Deno.env.get(k);
const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  const corpo = await req.text();
  const ok = await assinaturaValida(
    env('SEND_EMAIL_HOOK_SECRET') ?? '',
    { id: req.headers.get('webhook-id'), tempo: req.headers.get('webhook-timestamp'), assinatura: req.headers.get('webhook-signature') },
    corpo,
  );
  if (!ok) return json({ error: { http_code: 401, message: 'não autorizado' } }, 401);

  try {
    const pedido = JSON.parse(corpo) as PedidoEmailConta;
    const site = (env('SITE_URL') ?? '').replace(/\/?$/, '/');
    const link = linkConfirmacao(env('SUPABASE_URL')!, pedido, site);
    const e = emailConta(pedido.email_data.email_action_type, link);
    await enviarEmail({ para: pedido.user.email, assunto: e.assunto, html: e.html, texto: e.texto }, configDoAmbiente(env));
    return json({});
  } catch (err) {
    console.error('Falha no e-mail da conta:', (err as Error).message);
    return json({ error: { http_code: 500, message: 'Não foi possível enviar o e-mail agora.' } }, 500);
  }
});
