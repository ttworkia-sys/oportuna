/**
 * Contas da Oportuna.
 *
 * - Com o Supabase configurado (VITE_SUPABASE_URL): contas de verdade, com
 *   e-mail confirmado. A senha nunca passa por aqui guardada; quem cuida é o Supabase.
 * - Sem ele: contas SIMULADAS no navegador (localStorage), como antes.
 *
 * As telas usam só as funções exportadas daqui e não sabem qual modo está ativo.
 * Perfil e salvos continuam guardados no navegador, pelo id da conta.
 */
import { criarPerfilVazio, gravarPerfil, lerPerfil, type Perfil } from './profile';
import { mesclarSalvosDoVisitante } from './saved';
import { ERRO_CONEXAO, enderecoDoSite, servidor, temServidor } from './servidor';
import { gravar, ler, remover } from './storage';

export const VISITANTE = 'guest';

interface Conta {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
}

export type ResultadoAuth =
  | { ok: true; perfil: Perfil }
  | { ok: false; erro: string; naoConfirmado?: boolean }
  /** Conta criada: falta clicar no link enviado por e-mail. */
  | { ok: 'confirmar'; email: string };

/** Contas de verdade (Supabase) estão ligadas? */
export const contasReais = temServidor;

const lerContas = () => ler<Conta[]>('accounts', []);

const paraHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

/** Formato antigo (SHA-256 com salt): só para conferir contas criadas antes e trocar pelo novo. */
async function hashAntigo(senha: string, salt: string): Promise<string> {
  const dados = new TextEncoder().encode(`${salt}:${senha}`);
  return paraHex(await crypto.subtle.digest('SHA-256', dados));
}

/** PBKDF2 com 600 mil repetições: deixa muito lento adivinhar a senha a partir do código guardado. */
const ITERACOES = 600_000;

async function hash(senha: string, salt: string, iteracoes = ITERACOES): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: iteracoes },
    chave,
    256,
  );
  return ['pbkdf2', iteracoes, paraHex(bits)].join('$');
}

async function senhaConfere(senha: string, conta: Conta): Promise<boolean> {
  const [tipo, iter] = conta.passwordHash.split('$');
  if (tipo === 'pbkdf2') return (await hash(senha, conta.salt, Number(iter))) === conta.passwordHash;
  return (await hashAntigo(senha, conta.salt)) === conta.passwordHash;
}

const normalizarEmail = (e: string) => e.trim().toLowerCase();

/** Id de quem está usando agora: a conta logada ou o visitante. */
export function donoAtual(): string {
  return ler<string | null>('session', null) ?? VISITANTE;
}

async function usuarioLocal(): Promise<Perfil | null> {
  const id = ler<string | null>('session', null);
  if (!id) return null;
  const conta = lerContas().find((c) => c.id === id);
  if (!conta) return null;
  return lerPerfil(id) ?? criarPerfilVazio(id, '', conta.email);
}

async function criarContaLocal(nome: string, email: string, senha: string): Promise<ResultadoAuth> {
  const contas = lerContas();
  const e = normalizarEmail(email);
  if (contas.some((c) => c.email === e)) return { ok: false, erro: 'Já existe uma conta com este e-mail.' };
  const id = crypto.randomUUID();
  const salt = crypto.randomUUID();
  gravar('accounts', [...contas, { id, email: e, salt, passwordHash: await hash(senha, salt) }]);
  const perfil = criarPerfilVazio(id, nome.trim(), e);
  gravarPerfil(perfil);
  mesclarSalvosDoVisitante(id);
  gravar('session', id);
  return { ok: true, perfil };
}

async function entrarLocal(email: string, senha: string): Promise<ResultadoAuth> {
  const contas = lerContas();
  const conta = contas.find((c) => c.email === normalizarEmail(email));
  if (!conta || !(await senhaConfere(senha, conta))) {
    return { ok: false, erro: 'E-mail ou senha incorretos.' };
  }
  // Conta do formato antigo: troca para o novo agora que a senha foi confirmada.
  if (!conta.passwordHash.startsWith('pbkdf2')) {
    conta.passwordHash = await hash(senha, conta.salt);
    gravar('accounts', contas);
  }
  mesclarSalvosDoVisitante(conta.id);
  gravar('session', conta.id);
  return { ok: true, perfil: lerPerfil(conta.id) ?? criarPerfilVazio(conta.id, '', conta.email) };
}

/* ---------- Contas de verdade (Supabase) ---------- */

interface UsuarioServidor {
  id: string;
  email?: string;
  user_metadata?: { nome?: string };
}

function perfilDe(u: UsuarioServidor): Perfil {
  const salvo = lerPerfil(u.id);
  const email = u.email ?? '';
  if (salvo) return salvo.email === email ? salvo : { ...salvo, email };
  const novo = criarPerfilVazio(u.id, u.user_metadata?.nome ?? '', email);
  gravarPerfil(novo);
  return novo;
}

/** Guarda o id da conta para os salvos e o perfil (que ficam no navegador). */
function lembrarSessao(u: UsuarioServidor | null) {
  if (u) gravar('session', u.id);
  else remover('session');
}

/** Traduz as mensagens do Supabase. */
function mensagem(erro: { message?: string; code?: string; status?: number }): string {
  const m = `${erro.code ?? ''} ${erro.message ?? ''}`.toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid_credentials')) return 'E-mail ou senha incorretos.';
  if (m.includes('not confirmed')) {
    return 'Falta confirmar seu e-mail. Abra a mensagem da Oportuna na sua caixa de entrada e toque no link.';
  }
  if (m.includes('already registered') || m.includes('user_already_exists')) return 'Já existe uma conta com este e-mail.';
  if (m.includes('rate limit') || m.includes('over_') || erro.status === 429) {
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  }
  if (m.includes('weak_password') || m.includes('password should')) {
    return 'Escolha uma senha mais forte, com pelo menos 6 caracteres.';
  }
  if (m.includes('email_address_invalid') || m.includes('invalid format')) return 'Digite um e-mail válido, como nome@exemplo.com.';
  if (m.includes('fetch') || m.includes('network')) return ERRO_CONEXAO;
  return 'Algo deu errado. Tente de novo em instantes.';
}

async function usuarioServidor(): Promise<Perfil | null> {
  try {
    const sb = await servidor();
    const { data } = await sb.auth.getSession();
    const u = data.session?.user ?? null;
    lembrarSessao(u);
    return u ? perfilDe(u) : null;
  } catch {
    return null;
  }
}

async function criarContaServidor(nome: string, email: string, senha: string): Promise<ResultadoAuth> {
  try {
    const sb = await servidor();
    const e = normalizarEmail(email);
    const { data, error } = await sb.auth.signUp({
      email: e,
      password: senha,
      options: { data: { nome: nome.trim() }, emailRedirectTo: enderecoDoSite() },
    });
    if (error) return { ok: false, erro: mensagem(error) };
    if (data.user) gravarPerfil(criarPerfilVazio(data.user.id, nome.trim(), e));
    if (!data.session) return { ok: 'confirmar', email: e };
    lembrarSessao(data.session.user);
    mesclarSalvosDoVisitante(data.session.user.id);
    return { ok: true, perfil: perfilDe(data.session.user) };
  } catch {
    return { ok: false, erro: ERRO_CONEXAO };
  }
}

async function entrarServidor(email: string, senha: string): Promise<ResultadoAuth> {
  try {
    const sb = await servidor();
    const { data, error } = await sb.auth.signInWithPassword({ email: normalizarEmail(email), password: senha });
    if (error || !data.user) {
      const naoConfirmado = Boolean(error?.message?.toLowerCase().includes('not confirmed'));
      return { ok: false, erro: error ? mensagem(error) : 'E-mail ou senha incorretos.', naoConfirmado };
    }
    lembrarSessao(data.user);
    mesclarSalvosDoVisitante(data.user.id);
    return { ok: true, perfil: perfilDe(data.user) };
  } catch {
    return { ok: false, erro: ERRO_CONEXAO };
  }
}

/** Manda de novo o e-mail de confirmação. */
export async function reenviarConfirmacao(email: string): Promise<{ ok: boolean; erro?: string }> {
  try {
    const sb = await servidor();
    const { error } = await sb.auth.resend({
      type: 'signup',
      email: normalizarEmail(email),
      options: { emailRedirectTo: enderecoDoSite() },
    });
    return error ? { ok: false, erro: mensagem(error) } : { ok: true };
  } catch {
    return { ok: false, erro: ERRO_CONEXAO };
  }
}

/** Esqueci minha senha: manda um link para criar outra. Não conta se o e-mail existe (privacidade). */
export async function pedirNovaSenha(email: string): Promise<{ ok: boolean; erro?: string }> {
  try {
    const sb = await servidor();
    const { error } = await sb.auth.resetPasswordForEmail(normalizarEmail(email), {
      redirectTo: `${enderecoDoSite()}#/nova-senha`,
    });
    return error ? { ok: false, erro: mensagem(error) } : { ok: true };
  } catch {
    return { ok: false, erro: ERRO_CONEXAO };
  }
}

/** Troca a senha de quem entrou (pelo link do e-mail ou já logado). */
export async function trocarSenha(senha: string): Promise<{ ok: boolean; erro?: string }> {
  try {
    const sb = await servidor();
    const { error } = await sb.auth.updateUser({ password: senha });
    if (!error) return { ok: true };
    if (`${error.code ?? ''} ${error.message ?? ''}`.toLowerCase().includes('same_password')) {
      return { ok: false, erro: 'Essa já é a sua senha atual. Escolha uma diferente.' };
    }
    return { ok: false, erro: mensagem(error) };
  } catch {
    return { ok: false, erro: ERRO_CONEXAO };
  }
}

/** Avisa quando a conta muda (entrou pelo link do e-mail, saiu em outra aba...). */
export function observarConta(aoMudar: (p: Perfil | null) => void): () => void {
  if (!contasReais) return () => {};
  let cancelar = () => {};
  let ativo = true;
  servidor().then((sb) => {
    if (!ativo) return;
    const { data } = sb.auth.onAuthStateChange((_evento, sessao) => {
      const u = sessao?.user ?? null;
      lembrarSessao(u);
      // Fora do fluxo do Supabase (evita travar a sessão dentro do aviso).
      setTimeout(() => aoMudar(u ? perfilDe(u) : null), 0);
    });
    cancelar = () => data.subscription.unsubscribe();
  });
  return () => {
    ativo = false;
    cancelar();
  };
}

/** LGPD: exclui a conta no servidor, com lembretes e avisos. */
export async function excluirConta(): Promise<{ ok: boolean; erro?: string }> {
  try {
    const sb = await servidor();
    const { error } = await sb.rpc('excluir_minha_conta');
    if (error) return { ok: false, erro: mensagem(error) };
    await sb.auth.signOut({ scope: 'local' });
    remover('session');
    return { ok: true };
  } catch {
    return { ok: false, erro: ERRO_CONEXAO };
  }
}

/* ---------- O que as telas usam ---------- */

export const usuarioAtual = (): Promise<Perfil | null> => (contasReais ? usuarioServidor() : usuarioLocal());

export const criarConta = (nome: string, email: string, senha: string): Promise<ResultadoAuth> =>
  contasReais ? criarContaServidor(nome, email, senha) : criarContaLocal(nome, email, senha);

export const entrar = (email: string, senha: string): Promise<ResultadoAuth> =>
  contasReais ? entrarServidor(email, senha) : entrarLocal(email, senha);

export async function sair(): Promise<void> {
  if (contasReais) {
    try {
      await (await servidor()).auth.signOut();
    } catch {
      /* sem internet: sai só deste aparelho */
    }
  }
  remover('session');
}
