/**
 * Tarefa agendada (pg_cron, a cada hora): envia os avisos dos lembretes.
 * Só aceita chamadas com o cabeçalho x-oportuna-cron igual ao segredo CRON_SECRET.
 *
 * Segredos (Supabase > Edge Functions > Secrets): CRON_SECRET, SITE_URL,
 * EMAIL_REMETENTE, BREVO_API_KEY (ou RESEND_API_KEY) e, para push,
 * VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
 * SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o Supabase já coloca sozinho.
 */
import { configDoAmbiente, enviarEmail, manterChaveAtiva } from '../_shared/enviar-email.ts';
import { assunto, html, linkDescadastro, textoPuro, textoPush, type DadosAviso } from '../_shared/modelo-email.ts';
import { enviarPush, type ChavesVapid } from '../_shared/webpush.ts';

interface Pendente {
  lembrete_id: string;
  user_id: string;
  email: string;
  titulo: string;
  data: string;
  hora: string | null;
  categoria: string;
  descricao: string | null;
  link: string | null;
  dias_antes: number;
  enviar_email: boolean;
  enviar_push: boolean;
  token_descadastro: string | null;
}

/** Acesso ao banco pela API REST do Supabase, com a chave de servidor (ignora o RLS). */
function banco(url: string, chave: string) {
  const base = `${url.replace(/\/$/, '')}/rest/v1`;
  const headers = { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' };
  const pedir = async (caminho: string, init: RequestInit = {}) => {
    const r = await fetch(`${base}${caminho}`, { ...init, headers: { ...headers, ...init.headers } });
    if (!r.ok) throw new Error(`Banco respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const texto = await r.text();
    return texto ? JSON.parse(texto) : null;
  };
  return {
    rpc: <T = unknown>(nome: string, args: Record<string, unknown> = {}) =>
      pedir(`/rpc/${nome}`, { method: 'POST', body: JSON.stringify(args) }) as Promise<T>,
    inscricoes: (userId: string) =>
      pedir(`/inscricoes_push?select=id,endpoint,p256dh,auth&user_id=eq.${encodeURIComponent(userId)}`) as Promise<
        { id: string; endpoint: string; p256dh: string; auth: string }[]
      >,
    apagarInscricao: (id: string) => pedir(`/inscricoes_push?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }),
  };
}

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

Deno.serve(async (req) => {
  const segredo = env('CRON_SECRET');
  if (!segredo || !mesmaSenha(req.headers.get('x-oportuna-cron') ?? '', segredo)) {
    return json({ erro: 'não autorizado' }, 401);
  }

  const site = (env('SITE_URL') ?? '').replace(/\/?$/, '/');
  const db = banco(env('SUPABASE_URL')!, env('SUPABASE_SERVICE_ROLE_KEY')!);
  const configEmail = configDoAmbiente(env);
  const vapid: ChavesVapid | null =
    env('VAPID_PUBLIC_KEY') && env('VAPID_PRIVATE_KEY')
      ? { publica: env('VAPID_PUBLIC_KEY')!, privada: env('VAPID_PRIVATE_KEY')!, assunto: env('VAPID_SUBJECT') ?? 'mailto:oportunaaapp@gmail.com' }
      : null;

  let pendentes: Pendente[];
  try {
    await db.rpc('garantir_preferencias');
    pendentes = await db.rpc<Pendente[]>('avisos_pendentes');
  } catch (e) {
    return json({ erro: (e as Error).message }, 500);
  }

  const resumo = { pendentes: pendentes.length, emails: 0, pushes: 0, falhas: [] as string[] };

  for (const p of pendentes) {
    const dados: DadosAviso = {
      titulo: p.titulo,
      data: p.data,
      hora: p.hora,
      categoria: p.categoria,
      descricao: p.descricao,
      link: p.link,
      diasAntes: p.dias_antes,
      site,
      tokenDescadastro: p.token_descadastro ?? '',
    };
    const chave = { lembrete: p.lembrete_id, dias: p.dias_antes, data_lembrete: p.data };

    // Cada aviso é independente: um erro não impede os outros.
    try {
      if (p.enviar_email && p.token_descadastro) {
        const reservado = await db.rpc<boolean>('reservar_aviso', { ...chave, canal: 'email' });
        if (reservado) {
          try {
            await enviarEmail(
              { para: p.email, assunto: assunto(dados), html: html(dados), texto: textoPuro(dados), descadastro: linkDescadastro(dados) },
              configEmail,
            );
            resumo.emails++;
          } catch (e) {
            await db.rpc('liberar_aviso', { ...chave, canal: 'email' });
            resumo.falhas.push(`email ${p.lembrete_id}: ${(e as Error).message}`);
          }
        }
      }

      if (p.enviar_push && vapid) {
        const reservado = await db.rpc<boolean>('reservar_aviso', { ...chave, canal: 'push' });
        if (reservado) {
          const inscricoes = await db.inscricoes(p.user_id);
          let algum = false;
          for (const i of inscricoes) {
            try {
              const r = await enviarPush(i, textoPush(dados), vapid);
              if (r === 'enviado') algum = true;
              if (r === 'expirado') await db.apagarInscricao(i.id);
            } catch (e) {
              resumo.falhas.push(`push ${p.lembrete_id}: ${(e as Error).message}`);
            }
          }
          if (algum) resumo.pushes++;
          else await db.rpc('liberar_aviso', { ...chave, canal: 'push' });
        }
      }
    } catch (e) {
      resumo.falhas.push(`aviso ${p.lembrete_id}: ${(e as Error).message}`);
    }
  }

  // Uma vez por dia (3h de Brasília), sem avisos enviados: usa a chave do Brevo de leve
  // para ela não expirar por falta de uso (90 dias).
  const horaSP = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hourCycle: 'h23' })
    .format(new Date());
  if (resumo.emails === 0 && Number(horaSP) === 3) {
    try {
      if (!(await manterChaveAtiva(configEmail))) console.error('Brevo recusou a consulta diária da chave');
    } catch (e) {
      console.error('Consulta diária ao Brevo falhou:', (e as Error).message);
    }
  }

  if (resumo.falhas.length) console.error('Avisos com falha:', resumo.falhas);
  return json(resumo);
});
