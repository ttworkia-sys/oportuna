/**
 * Contas SIMULADAS no navegador (localStorage).
 * Tudo aqui é assíncrono (Promise) de propósito: quando houver um backend
 * (ex.: Supabase), só este arquivo e profile.ts mudam; as telas continuam iguais.
 *
 * Atenção: isto não é seguro para produção. A senha nunca é guardada em texto,
 * mas qualquer pessoa com acesso ao navegador vê os dados.
 */
import { criarPerfilVazio, gravarPerfil, lerPerfil, type Perfil } from './profile';
import { mesclarSalvosDoVisitante } from './saved';
import { gravar, ler, remover } from './storage';

export const VISITANTE = 'guest';

interface Conta {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
}

export type ResultadoAuth = { ok: true; perfil: Perfil } | { ok: false; erro: string };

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

export async function usuarioAtual(): Promise<Perfil | null> {
  const id = ler<string | null>('session', null);
  if (!id) return null;
  const conta = lerContas().find((c) => c.id === id);
  if (!conta) return null;
  return lerPerfil(id) ?? criarPerfilVazio(id, '', conta.email);
}

export async function criarConta(nome: string, email: string, senha: string): Promise<ResultadoAuth> {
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

export async function entrar(email: string, senha: string): Promise<ResultadoAuth> {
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

export async function sair(): Promise<void> {
  remover('session');
}
