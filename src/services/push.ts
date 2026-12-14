/**
 * Notificações push (Web Push): o aviso aparece no celular ou no computador
 * mesmo com o site fechado. A chave pública vem de VITE_VAPID_PUBLIC_KEY.
 * No iPhone, só funciona com o site adicionado à Tela de Início (iOS 16.4+).
 */
import { ERRO_CONEXAO, servidor } from './servidor';

const CHAVE_VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export type EstadoPush = 'indisponivel' | 'iphone-instalar' | 'bloqueado' | 'desligado' | 'ligado';

const temSuporte = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const instalado = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

function chaveEmBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function registro(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register('./sw.js', { scope: './' });
}

async function inscricaoAtual(): Promise<PushSubscription | null> {
  if (!temSuporte()) return null;
  const reg = await navigator.serviceWorker.getRegistration('./');
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function estadoPush(): Promise<EstadoPush> {
  if (!CHAVE_VAPID) return 'indisponivel';
  if (!temSuporte()) return ehIphone() && !instalado() ? 'iphone-instalar' : 'indisponivel';
  if (Notification.permission === 'denied') return 'bloqueado';
  return (await inscricaoAtual()) ? 'ligado' : 'desligado';
}

/** Pede permissão, inscreve este aparelho e guarda a inscrição na conta. */
export async function ligarPush(): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (!CHAVE_VAPID || !temSuporte()) return { ok: false, erro: 'Este navegador não recebe notificações.' };
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') {
    return { ok: false, erro: 'As notificações estão bloqueadas. Libere nas configurações do navegador para este site.' };
  }
  try {
    const reg = await registro();
    await navigator.serviceWorker.ready;
    const inscricao =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(CHAVE_VAPID) }));
    const json = inscricao.toJSON();
    const sb = await servidor();
    const { error } = await sb
      .from('inscricoes_push')
      .insert({ endpoint: inscricao.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth });
    if (error && error.code !== '23505') return { ok: false, erro: ERRO_CONEXAO }; // 23505 = já estava guardada
    return { ok: true };
  } catch {
    return { ok: false, erro: 'Não foi possível ligar as notificações neste aparelho. Tente de novo.' };
  }
}

/** Para de receber neste aparelho. */
export async function desligarPush(): Promise<void> {
  const inscricao = await inscricaoAtual();
  if (!inscricao) return;
  try {
    const sb = await servidor();
    await sb.from('inscricoes_push').delete().eq('endpoint', inscricao.endpoint);
  } finally {
    await inscricao.unsubscribe();
  }
}
