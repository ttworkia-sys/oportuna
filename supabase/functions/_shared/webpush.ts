/**
 * Web Push sem bibliotecas: criptografia da mensagem (RFC 8291, aes128gcm)
 * e assinatura VAPID (RFC 8292), só com a Web Crypto API.
 * Roda no servidor (Deno) e nos testes (Node).
 */

export interface InscricaoPush {
  endpoint: string;
  p256dh: string; // chave pública do navegador (base64url)
  auth: string; // segredo do navegador (base64url)
}

export interface ChavesVapid {
  publica: string; // 65 bytes, base64url
  privada: string; // 32 bytes, base64url
  assunto: string; // "mailto:..." ou "https://..."
}

const enc = new TextEncoder();

export function paraBase64Url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function deBase64Url(texto: string): Uint8Array {
  const b64 = texto.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function juntar(...partes: Uint8Array[]): Uint8Array {
  const total = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) {
    total.set(p, i);
    i += p.length;
  }
  return total;
}

/** Copia para um ArrayBuffer comum (o tipo que a Web Crypto exige). */
const buf = (u: Uint8Array): ArrayBuffer => u.slice().buffer as ArrayBuffer;

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number): Promise<Uint8Array> {
  const chave = await crypto.subtle.importKey('raw', buf(ikm), 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: buf(salt), info: buf(info) },
    chave,
    bytes * 8,
  );
  return new Uint8Array(bits);
}

/** Chaves ECDH/ECDSA P-256 a partir da pública (65 bytes) e, se houver, da privada (32 bytes). */
function jwk(publica: Uint8Array, privada?: Uint8Array): JsonWebKey {
  return {
    kty: 'EC',
    crv: 'P-256',
    x: paraBase64Url(publica.slice(1, 33)),
    y: paraBase64Url(publica.slice(33, 65)),
    ...(privada ? { d: paraBase64Url(privada) } : {}),
    ext: true,
  };
}

/** Criptografa a mensagem para um navegador (corpo aes128gcm). */
export async function criptografar(
  mensagem: Uint8Array,
  inscricao: Pick<InscricaoPush, 'p256dh' | 'auth'>,
  /** Só para testes: sal e par de chaves fixos. */
  fixos?: { sal: Uint8Array; par: CryptoKeyPair },
): Promise<Uint8Array> {
  const chaveNavegador = deBase64Url(inscricao.p256dh);
  const segredo = deBase64Url(inscricao.auth);
  if (chaveNavegador.length !== 65 || segredo.length !== 16) throw new Error('Inscrição de push inválida');

  const par =
    fixos?.par ??
    ((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair);
  const publicaServidor = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const publicaNavegador = await crypto.subtle.importKey('jwk', jwk(chaveNavegador), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const compartilhado = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: publicaNavegador }, par.privateKey, 256),
  );

  const infoChave = juntar(enc.encode('WebPush: info\0'), chaveNavegador, publicaServidor);
  const ikm = await hkdf(segredo, compartilhado, infoChave, 32);
  const sal = fixos?.sal ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  const chaveAes = await crypto.subtle.importKey('raw', buf(cek), 'AES-GCM', false, ['encrypt']);
  const comFim = juntar(mensagem, new Uint8Array([2])); // 0x02 = último pedaço
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buf(nonce) }, chaveAes, buf(comFim)));

  const cabecalho = new Uint8Array(21);
  cabecalho.set(sal, 0);
  new DataView(cabecalho.buffer).setUint32(16, 4096);
  cabecalho[20] = publicaServidor.length;
  return juntar(cabecalho, publicaServidor, cifrado);
}

/** Token VAPID (JWT ES256) que prova ao serviço de push que o envio veio da Oportuna. */
export async function tokenVapid(endpoint: string, chaves: ChavesVapid, agora = Date.now()): Promise<string> {
  const publica = deBase64Url(chaves.publica);
  const privada = deBase64Url(chaves.privada);
  const chave = await crypto.subtle.importKey('jwk', jwk(publica, privada), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cabecalho = paraBase64Url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const corpo = paraBase64Url(
    enc.encode(
      JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(agora / 1000) + 12 * 60 * 60, sub: chaves.assunto }),
    ),
  );
  const assinatura = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, buf(enc.encode(`${cabecalho}.${corpo}`))),
  );
  return `${cabecalho}.${corpo}.${paraBase64Url(assinatura)}`;
}

export type ResultadoPush = 'enviado' | 'expirado' | 'falhou';

/** Envia uma notificação. "expirado" = o navegador cancelou a inscrição (apague-a). */
export async function enviarPush(
  inscricao: InscricaoPush,
  dados: unknown,
  chaves: ChavesVapid,
  fetcher: typeof fetch = fetch,
): Promise<ResultadoPush> {
  const corpo = await criptografar(enc.encode(JSON.stringify(dados)), inscricao);
  const resposta = await fetcher(inscricao.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${await tokenVapid(inscricao.endpoint, chaves)}, k=${chaves.publica}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(24 * 60 * 60),
      Urgency: 'normal',
    },
    body: buf(corpo),
  });
  if (resposta.ok) return 'enviado';
  if (resposta.status === 404 || resposta.status === 410) return 'expirado';
  return 'falhou';
}
