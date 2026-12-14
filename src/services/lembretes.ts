/**
 * Lembretes pessoais e preferências de aviso, guardados no Supabase.
 * Quem garante que cada pessoa só vê os próprios é o banco (regras RLS em
 * supabase/migrations). Aqui só pedimos; o banco recusa o que não for seu.
 */
import type { DadosLembrete, Lembrete } from '../lib/lembretes';
import { ERRO_CONEXAO, servidor } from './servidor';

interface Linha {
  id: string;
  titulo: string;
  data: string;
  hora: string | null;
  categoria: Lembrete['categoria'];
  descricao: string | null;
  link: string | null;
  avisos: number[];
  avisos_ativos: boolean;
}

const COLUNAS = 'id, titulo, data, hora, categoria, descricao, link, avisos, avisos_ativos';

const deLinha = (l: Linha): Lembrete => ({
  id: l.id,
  titulo: l.titulo,
  data: l.data,
  hora: l.hora ? l.hora.slice(0, 5) : null,
  categoria: l.categoria,
  descricao: l.descricao,
  link: l.link,
  avisos: l.avisos ?? [],
  avisosAtivos: l.avisos_ativos,
});

const paraLinha = (d: DadosLembrete) => ({
  titulo: d.titulo,
  data: d.data,
  hora: d.hora,
  categoria: d.categoria,
  descricao: d.descricao,
  link: d.link,
  avisos: d.avisos,
  avisos_ativos: d.avisosAtivos,
});

export class ErroLembrete extends Error {}

function falha(erro: { message?: string; code?: string } | null): never {
  const m = `${erro?.code ?? ''} ${erro?.message ?? ''}`.toLowerCase();
  if (m.includes('jwt') || m.includes('42501') || m.includes('row-level')) {
    throw new ErroLembrete('Sua sessão terminou. Entre de novo para continuar.');
  }
  if (m.includes('23514')) throw new ErroLembrete('Algum campo não foi aceito. Confira os dados e tente de novo.');
  throw new ErroLembrete(ERRO_CONEXAO);
}

async function sb() {
  try {
    return await servidor();
  } catch {
    throw new ErroLembrete(ERRO_CONEXAO);
  }
}

export async function listarLembretes(): Promise<Lembrete[]> {
  const { data, error } = await (await sb())
    .from('lembretes')
    .select(COLUNAS)
    .order('data')
    .order('hora', { nullsFirst: true });
  if (error) falha(error);
  return (data as Linha[]).map(deLinha);
}

export async function criarLembrete(d: DadosLembrete): Promise<Lembrete> {
  const { data, error } = await (await sb()).from('lembretes').insert(paraLinha(d)).select(COLUNAS).single();
  if (error) falha(error);
  return deLinha(data as Linha);
}

export async function atualizarLembrete(id: string, d: DadosLembrete): Promise<Lembrete> {
  const { data, error } = await (await sb()).from('lembretes').update(paraLinha(d)).eq('id', id).select(COLUNAS).single();
  if (error) falha(error);
  return deLinha(data as Linha);
}

export async function excluirLembrete(id: string): Promise<void> {
  const { error } = await (await sb()).from('lembretes').delete().eq('id', id);
  if (error) falha(error);
}

/* ---------- Preferências gerais de aviso ---------- */

export interface Preferencias {
  email: boolean;
  push: boolean;
}

export async function lerPreferencias(): Promise<Preferencias> {
  const { data, error } = await (await sb()).from('preferencias_aviso').select('email_ativo, push_ativo').maybeSingle();
  if (error) falha(error);
  return { email: data?.email_ativo ?? true, push: data?.push_ativo ?? true };
}

export async function salvarPreferencias(userId: string, p: Preferencias): Promise<void> {
  const cliente = await sb();
  const valores = { email_ativo: p.email, push_ativo: p.push };
  // Atualiza; se ainda não existir, cria. (O banco não deixa o site mexer no token de descadastro.)
  const { data, error } = await cliente.from('preferencias_aviso').update(valores).eq('user_id', userId).select('user_id');
  if (error) falha(error);
  if (data && data.length > 0) return;
  const { error: e2 } = await cliente.from('preferencias_aviso').insert({ user_id: userId, ...valores });
  if (e2) falha(e2);
}

/** Link de descadastro do e-mail (funciona sem estar logado). */
export async function descadastrar(token: string): Promise<boolean> {
  const { data, error } = await (await sb()).rpc('descadastrar_email', { token });
  if (error) {
    if (error.code === '22P02') return false; // token com formato errado
    falha(error);
  }
  return data === true;
}
