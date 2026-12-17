/**
 * Salvos e perfil na conta (Supabase).
 *
 * O navegador continua sendo a cópia rápida (as telas leem do localStorage na hora).
 * Com conta de verdade, cada mudança também vai para o servidor; sem internet,
 * ela fica numa fila e é enviada na próxima vez. Ao entrar:
 * - primeira vez neste aparelho: junta o que estava aqui com o que está na conta;
 * - depois disso: a conta manda (o que foi removido em outro aparelho some aqui também).
 */
import { gravarPerfil, lerPerfil, type Perfil } from './profile';
import { gravarSalvos, lerSalvos } from './saved';
import { servidor, temServidor } from './servidor';
import { gravar, ler } from './storage';

type Operacao = { id: string; acao: 'add' | 'del' };

const chaveFila = (dono: string) => `salvos-fila:${dono}`;
const chaveJunto = (dono: string) => `salvos-junto:${dono}`;
const chavePerfilPendente = (dono: string) => `perfil-pendente:${dono}`;

const ehConta = (dono: string) => temServidor && dono !== 'guest';

/** Junta a fila nova com a antiga: para cada oportunidade, vale a última ação. */
export function juntarFila(fila: Operacao[], novas: Operacao[]): Operacao[] {
  const ultima = new Map<string, Operacao>();
  for (const op of [...fila, ...novas]) {
    ultima.delete(op.id);
    ultima.set(op.id, op);
  }
  return [...ultima.values()];
}

/** O que mudou entre duas listas de salvos. */
export function diferenca(antes: string[], depois: string[]): Operacao[] {
  const a = new Set(antes);
  const d = new Set(depois);
  return [
    ...depois.filter((id) => !a.has(id)).map((id) => ({ id, acao: 'add' as const })),
    ...antes.filter((id) => !d.has(id)).map((id) => ({ id, acao: 'del' as const })),
  ];
}

/**
 * Lista final depois de juntar o aparelho com a conta.
 * Mantém a ordem deste aparelho e põe no fim o que só existia na conta.
 */
export function juntarListas(local: string[], conta: string[], primeiraVez: boolean): string[] {
  if (!primeiraVez) {
    const naConta = new Set(conta);
    const ficam = local.filter((id) => naConta.has(id));
    const jaTem = new Set(ficam);
    return [...ficam, ...conta.filter((id) => !jaTem.has(id))];
  }
  return Array.from(new Set([...local, ...conta]));
}

async function enviarFila(dono: string): Promise<boolean> {
  let fila = ler<Operacao[]>(chaveFila(dono), []);
  if (fila.length === 0) return true;
  const sb = await servidor();
  for (const op of [...fila]) {
    const { error } =
      op.acao === 'add'
        ? await sb.from('salvos').upsert({ user_id: dono, oportunidade_id: op.id }, { ignoreDuplicates: true })
        : await sb.from('salvos').delete().eq('user_id', dono).eq('oportunidade_id', op.id);
    if (error) return false;
    fila = fila.filter((x) => x !== op);
    gravar(chaveFila(dono), fila);
  }
  return true;
}

/** Chamar a cada mudança nos salvos de uma conta. Não espera o servidor. */
export function registrarMudancaSalvos(dono: string, antes: string[], depois: string[]): void {
  if (!ehConta(dono)) return;
  const novas = diferenca(antes, depois);
  if (novas.length === 0) return;
  gravar(chaveFila(dono), juntarFila(ler<Operacao[]>(chaveFila(dono), []), novas));
  enviarFila(dono).catch(() => {
    /* sem internet: fica na fila */
  });
}

/** Ao entrar ou abrir o site: acerta os salvos deste aparelho com a conta. Devolve a lista final. */
export async function sincronizarSalvos(dono: string): Promise<string[] | null> {
  if (!ehConta(dono)) return null;
  try {
    if (!(await enviarFila(dono))) return null;
    const sb = await servidor();
    const { data, error } = await sb
      .from('salvos')
      .select('oportunidade_id')
      .eq('user_id', dono)
      .order('criado_em', { ascending: false });
    if (error || !data) return null;
    const conta = data.map((r: { oportunidade_id: string }) => r.oportunidade_id);
    const primeiraVez = !ler<boolean>(chaveJunto(dono), false);
    const local = lerSalvos(dono);
    const final = juntarListas(local, conta, primeiraVez);
    if (primeiraVez) {
      const faltam = final.filter((id) => !conta.includes(id));
      if (faltam.length) {
        const { error: e } = await sb
          .from('salvos')
          .upsert(faltam.map((id) => ({ user_id: dono, oportunidade_id: id })), { ignoreDuplicates: true });
        if (e) return null;
      }
      gravar(chaveJunto(dono), true);
    }
    gravarSalvos(dono, final);
    return final;
  } catch {
    return null;
  }
}

/* ---------- Perfil ---------- */

interface LinhaPerfil {
  nome: string;
  foto: string;
  nivel: string;
  interesses: string[];
  cidade: string;
  estado: string;
}

const paraLinha = (p: Perfil): LinhaPerfil => ({
  nome: p.nome.slice(0, 80),
  foto: p.foto.startsWith('data:image/jpeg;base64,') && p.foto.length <= 150000 ? p.foto : '',
  nivel: p.nivel,
  interesses: p.interesses,
  cidade: p.cidade.slice(0, 80),
  estado: p.estado,
});

const temAlgo = (p: Perfil) => Boolean(p.nome || p.foto || p.nivel || p.interesses.length || p.cidade || p.estado);

async function enviarPerfil(p: Perfil): Promise<boolean> {
  const sb = await servidor();
  const { error } = await sb.from('perfis').upsert({ user_id: p.id, ...paraLinha(p) });
  return !error;
}

/** Chamar ao salvar o perfil de uma conta. Não espera o servidor. */
export function registrarMudancaPerfil(p: Perfil): void {
  if (!ehConta(p.id)) return;
  gravar(chavePerfilPendente(p.id), true);
  enviarPerfil(p)
    .then((ok) => ok && gravar(chavePerfilPendente(p.id), false))
    .catch(() => {
      /* sem internet: envia na próxima vez */
    });
}

/** Ao entrar: traz o perfil da conta (ou envia o deste aparelho, se a conta ainda não tem). */
export async function sincronizarPerfil(dono: string, email: string): Promise<Perfil | null> {
  if (!ehConta(dono)) return null;
  try {
    const local = lerPerfil(dono);
    if (local && ler<boolean>(chavePerfilPendente(dono), false)) {
      if (await enviarPerfil(local)) gravar(chavePerfilPendente(dono), false);
      return null;
    }
    const sb = await servidor();
    const { data, error } = await sb.from('perfis').select('nome, foto, nivel, interesses, cidade, estado').eq('user_id', dono).maybeSingle();
    if (error) return null;
    if (!data) {
      if (local && temAlgo(local)) await enviarPerfil(local);
      return null;
    }
    // Passa pelo mesmo filtro da leitura do navegador (descarta valores desconhecidos).
    gravar(`profile:${dono}`, { ...(data as LinhaPerfil), email });
    const p = lerPerfil(dono);
    if (p) gravarPerfil(p);
    return p;
  } catch {
    return null;
  }
}
