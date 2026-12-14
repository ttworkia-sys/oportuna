// Gera o par de chaves VAPID das notificações push.
// Rode uma vez: npm run chaves-push
// A pública vai no GitHub (VITE_VAPID_PUBLIC_KEY) e no Supabase (VAPID_PUBLIC_KEY).
// A privada vai SÓ no Supabase (VAPID_PRIVATE_KEY). Nunca coloque a privada no código.
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
const b64url = (b) => Buffer.from(b).toString('base64url');
const publica = b64url(await crypto.subtle.exportKey('raw', par.publicKey));
const privada = (await crypto.subtle.exportKey('jwk', par.privateKey)).d;
console.log(`VAPID_PUBLIC_KEY=${publica}`);
console.log(`VAPID_PRIVATE_KEY=${privada}`);
