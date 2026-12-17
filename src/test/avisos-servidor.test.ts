/**
 * Testes do código do servidor que monta os avisos (e-mail e push).
 */
import { describe, expect, it } from 'vitest';
import {
  assunto,
  dataPorExtenso,
  html,
  linkSeguro,
  textoPuro,
  textoPush,
  type DadosAviso,
} from '../../supabase/functions/_shared/modelo-email';
import { enviarEmail, manterChaveAtiva } from '../../supabase/functions/_shared/enviar-email';
import {
  criptografar,
  deBase64Url,
  enviarPush,
  paraBase64Url,
  tokenVapid,
} from '../../supabase/functions/_shared/webpush';

const base: DadosAviso = {
  titulo: 'Prova da Fuvest',
  data: '2027-01-10',
  hora: '13:00:00',
  categoria: 'prova',
  descricao: null,
  link: null,
  diasAntes: 1,
  site: 'https://ttworkia-sys.github.io/oportuna/',
  tokenDescadastro: 'tok-123',
};

describe('e-mail de aviso', () => {
  it('escreve a data por extenso em português, sem depender do fuso', () => {
    expect(dataPorExtenso('2027-01-10')).toBe('domingo, 10 de janeiro de 2027');
    expect(dataPorExtenso('2026-12-14')).toBe('segunda-feira, 14 de dezembro de 2026');
  });

  it('assunto diz quando é', () => {
    expect(assunto({ ...base, diasAntes: 0 })).toBe('Hoje: Prova da Fuvest');
    expect(assunto({ ...base, diasAntes: 1 })).toBe('Amanhã: Prova da Fuvest');
    expect(assunto({ ...base, diasAntes: 7 })).toBe('Faltam 7 dias: Prova da Fuvest');
  });

  it('traz título, data, hora, link do calendário e descadastro', () => {
    const h = html(base);
    expect(h).toContain('Prova da Fuvest');
    expect(h).toContain('domingo, 10 de janeiro de 2027, às 13h00');
    expect(h).toContain('https://ttworkia-sys.github.io/oportuna/#/calendario?mes=2027-01');
    expect(h).toContain('#/descadastrar?t=tok-123');
    expect(textoPuro(base)).toContain('#/descadastrar?t=tok-123');
  });

  it('não deixa HTML do usuário entrar no e-mail', () => {
    const h = html({ ...base, titulo: '<script>alert(1)</script>', descricao: '<img src=x onerror=alert(1)>' });
    expect(h).not.toContain('<script>');
    expect(h).not.toContain('<img');
    expect(h).toContain('&lt;script&gt;');
  });

  it('só aceita links http(s)', () => {
    expect(linkSeguro('javascript:alert(1)')).toBeNull();
    expect(linkSeguro('https://www.fuvest.br')).toBe('https://www.fuvest.br/');
    expect(html({ ...base, link: 'javascript:alert(1)' })).not.toContain('javascript:');
  });

  it('push tem título curto e abre o calendário', () => {
    expect(textoPush({ ...base, hora: null, diasAntes: 3 })).toEqual({
      title: 'Faltam 3 dias: Prova da Fuvest',
      body: 'domingo, 10 de janeiro de 2027',
      url: 'https://ttworkia-sys.github.io/oportuna/#/calendario?mes=2027-01',
    });
  });

  it('envia pelo Brevo com o remetente e o link de descadastro', async () => {
    let pedido: { url: string; corpo: Record<string, unknown>; chave: string | null } | null = null;
    const fetcher = (async (url: string, init: RequestInit) => {
      pedido = { url, corpo: JSON.parse(String(init.body)), chave: new Headers(init.headers).get('api-key') };
      return new Response('{}', { status: 201 });
    }) as unknown as typeof fetch;
    await enviarEmail(
      { para: 'ana@exemplo.com', assunto: 'A', html: '<p>A</p>', texto: 'A', descadastro: 'https://x/#/descadastrar?t=1' },
      { brevoKey: 'chave-teste', remetente: 'oportunaaapp@gmail.com', nomeRemetente: 'Oportuna' },
      fetcher,
    );
    expect(pedido!.url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(pedido!.chave).toBe('chave-teste');
    expect(pedido!.corpo).toMatchObject({
      sender: { email: 'oportunaaapp@gmail.com' },
      to: [{ email: 'ana@exemplo.com' }],
      headers: { 'List-Unsubscribe': '<https://x/#/descadastrar?t=1>' },
    });
  });

  it('avisa quando falta a chave do serviço de e-mail', async () => {
    await expect(
      enviarEmail({ para: 'a@b.c', assunto: 'A', html: '', texto: '', descadastro: '' }, { remetente: 'x@y.z', nomeRemetente: 'O' }),
    ).rejects.toThrow('BREVO_API_KEY');
  });
});

/* ---------- Web Push ---------- */

async function parDeChaves() {
  const par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const publica = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  return { par, publica };
}

/** Copia para um ArrayBuffer comum (o tipo que a Web Crypto pede). */
const ab = (u: Uint8Array): ArrayBuffer => u.slice().buffer as ArrayBuffer;

/** O que o navegador faz ao receber: desfaz a criptografia (RFC 8291). */
async function descriptografar(corpo: Uint8Array, privadaNavegador: CryptoKey, publicaNavegador: Uint8Array, segredo: Uint8Array) {
  const sal = corpo.slice(0, 16);
  const tamanhoChave = corpo[20];
  const publicaServidor = corpo.slice(21, 21 + tamanhoChave);
  const cifrado = corpo.slice(21 + tamanhoChave);
  const chaveServidor = await crypto.subtle.importKey('raw', ab(publicaServidor), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const compartilhado = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveServidor }, privadaNavegador, 256));
  const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) => {
    const k = await crypto.subtle.importKey('raw', ab(ikm), 'HKDF', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: ab(salt), info: ab(info) }, k, n * 8));
  };
  const enc = new TextEncoder();
  const info = new Uint8Array([...enc.encode('WebPush: info\0'), ...publicaNavegador, ...publicaServidor]);
  const ikm = await hkdf(segredo, compartilhado, info, 32);
  const cek = await hkdf(sal, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', ab(cek), 'AES-GCM', false, ['decrypt']);
  const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ab(nonce) }, aes, ab(cifrado)));
  expect(claro[claro.length - 1]).toBe(2);
  return new TextDecoder().decode(claro.slice(0, -1));
}

describe('chave do Brevo', () => {
  it('a consulta diária só lê estatísticas e manda a chave', async () => {
    const chamadas: { url: string; init?: RequestInit }[] = [];
    const falso = (async (url: string, init?: RequestInit) => {
      chamadas.push({ url, init });
      return new Response('{}', { status: 200 });
    }) as typeof fetch;
    const ok = await manterChaveAtiva({ brevoKey: 'k', remetente: 'a@b.c', nomeRemetente: 'O' }, falso);
    expect(ok).toBe(true);
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0].url).toBe('https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1');
    expect(chamadas[0].init?.method ?? 'GET').toBe('GET');
    expect((chamadas[0].init?.headers as Record<string, string>)['api-key']).toBe('k');
  });

  it('sem chave do Brevo não faz nada', async () => {
    const falso = (async () => { throw new Error('não devia chamar'); }) as typeof fetch;
    expect(await manterChaveAtiva({ remetente: 'a@b.c', nomeRemetente: 'O' }, falso)).toBe(false);
  });
});

describe('Web Push', () => {
  it('base64url vai e volta', () => {
    const b = crypto.getRandomValues(new Uint8Array(65));
    expect(deBase64Url(paraBase64Url(b))).toEqual(b);
  });

  it('o navegador consegue ler a mensagem criptografada', async () => {
    const navegador = await parDeChaves();
    const segredo = crypto.getRandomValues(new Uint8Array(16));
    const corpo = await criptografar(new TextEncoder().encode('{"title":"Amanhã: Enem"}'), {
      p256dh: paraBase64Url(navegador.publica),
      auth: paraBase64Url(segredo),
    });
    expect(await descriptografar(corpo, navegador.par.privateKey, navegador.publica, segredo)).toBe('{"title":"Amanhã: Enem"}');
  });

  it('recusa inscrição com chave do tamanho errado', async () => {
    await expect(criptografar(new Uint8Array([1]), { p256dh: 'AAAA', auth: 'AAAA' })).rejects.toThrow('inválida');
  });

  it('assina o token VAPID com a chave privada', async () => {
    const par = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    const publica = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
    const privada = deBase64Url((await crypto.subtle.exportKey('jwk', par.privateKey)).d!);
    const jwt = await tokenVapid(
      'https://fcm.googleapis.com/fcm/send/abc',
      { publica: paraBase64Url(publica), privada: paraBase64Url(privada), assunto: 'mailto:oportunaaapp@gmail.com' },
      Date.UTC(2027, 0, 1),
    );
    const [c, p, s] = jwt.split('.');
    const corpo = JSON.parse(new TextDecoder().decode(deBase64Url(p)));
    expect(corpo).toEqual({ aud: 'https://fcm.googleapis.com', exp: Date.UTC(2027, 0, 1) / 1000 + 43200, sub: 'mailto:oportunaaapp@gmail.com' });
    const valido = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      par.publicKey,
      ab(deBase64Url(s)),
      ab(new TextEncoder().encode(`${c}.${p}`)),
    );
    expect(valido).toBe(true);
  });

  it('marca como expirada a inscrição que o navegador cancelou', async () => {
    const navegador = await parDeChaves();
    const vapid = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign'])) as CryptoKeyPair;
    const chaves = {
      publica: paraBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw', vapid.publicKey))),
      privada: (await crypto.subtle.exportKey('jwk', vapid.privateKey)).d!,
      assunto: 'mailto:x@y.z',
    };
    const inscricao = { endpoint: 'https://push.exemplo/abc', p256dh: paraBase64Url(navegador.publica), auth: paraBase64Url(new Uint8Array(16)) };
    const com = (status: number) => (async () => new Response(null, { status })) as unknown as typeof fetch;
    expect(await enviarPush(inscricao, { a: 1 }, chaves, com(201))).toBe('enviado');
    expect(await enviarPush(inscricao, { a: 1 }, chaves, com(410))).toBe('expirado');
    expect(await enviarPush(inscricao, { a: 1 }, chaves, com(500))).toBe('falhou');
  });
});

describe('e-mail da conta (Send Email Hook)', async () => {
  const { assinaturaValida, emailConta, linkConfirmacao } = await import('../../supabase/functions/_shared/email-conta');
  const segredoB64 = btoa('segredo-de-teste-com-32-bytes!!!');
  const segredo = `v1,whsec_${segredoB64}`;
  const assinar = async (id: string, tempo: string, corpo: string) => {
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(segredoB64), (c) => c.charCodeAt(0)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${id}.${tempo}.${corpo}`));
    return 'v1,' + btoa(String.fromCharCode(...new Uint8Array(s)));
  };

  it('aceita a assinatura certa e recusa a errada ou velha', async () => {
    const corpo = '{"a":1}';
    const agora = 1_800_000_000;
    const sig = await assinar('msg_1', String(agora), corpo);
    expect(await assinaturaValida(segredo, { id: 'msg_1', tempo: String(agora), assinatura: sig }, corpo, agora)).toBe(true);
    expect(await assinaturaValida(segredo, { id: 'msg_1', tempo: String(agora), assinatura: sig }, '{"a":2}', agora)).toBe(false);
    expect(await assinaturaValida(segredo, { id: 'msg_1', tempo: String(agora), assinatura: sig }, corpo, agora + 600)).toBe(false);
    expect(await assinaturaValida(segredo, { id: 'msg_1', tempo: String(agora), assinatura: null }, corpo, agora)).toBe(false);
  });

  it('monta o link de confirmação e o e-mail em português, sem HTML injetado', () => {
    const link = linkConfirmacao('https://x.supabase.co', {
      user: { email: 'a@b.c' },
      email_data: { token_hash: 'abc', email_action_type: 'signup', redirect_to: 'https://site/oportuna/' },
    }, 'https://site/');
    expect(link).toBe('https://x.supabase.co/auth/v1/verify?token=abc&type=signup&redirect_to=https%3A%2F%2Fsite%2Foportuna%2F');
    const e = emailConta('signup', link + '"><script>');
    expect(e.assunto).toBe('Confirme seu e-mail na Oportuna');
    expect(e.html).toContain('Confirmar meu e-mail');
    expect(e.html).not.toContain('<script>');
  });
});
