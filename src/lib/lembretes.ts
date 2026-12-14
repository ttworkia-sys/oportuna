/**
 * Regras dos lembretes pessoais: categorias, avisos, validação e textos.
 * Sem acesso a servidor aqui: só funções puras (testadas em lembretes.test.ts).
 */
import { parseData } from './dates';

export type CategoriaLembrete = 'vestibular' | 'curso' | 'inscricao' | 'prova' | 'outro';

export const CATEGORIAS_LEMBRETE: { id: CategoriaLembrete; nome: string }[] = [
  { id: 'vestibular', nome: 'Vestibular' },
  { id: 'curso', nome: 'Curso' },
  { id: 'inscricao', nome: 'Inscrição' },
  { id: 'prova', nome: 'Prova' },
  { id: 'outro', nome: 'Outro' },
];

export const nomeCategoria = (id: CategoriaLembrete) => CATEGORIAS_LEMBRETE.find((c) => c.id === id)?.nome ?? 'Outro';

/** Quantos dias antes avisar. */
export const OPCOES_AVISO: { dias: number; nome: string }[] = [
  { dias: 0, nome: 'No dia' },
  { dias: 1, nome: '1 dia antes' },
  { dias: 3, nome: '3 dias antes' },
  { dias: 7, nome: '7 dias antes' },
];

export interface Lembrete {
  id: string;
  titulo: string;
  data: string; // AAAA-MM-DD
  hora: string | null; // HH:MM
  categoria: CategoriaLembrete;
  descricao: string | null;
  link: string | null;
  avisos: number[];
  avisosAtivos: boolean;
}

export type DadosLembrete = Omit<Lembrete, 'id'>;

/** O que está no formulário (tudo texto, como a pessoa digitou). */
export interface Rascunho {
  titulo: string;
  data: string;
  hora: string;
  categoria: CategoriaLembrete;
  descricao: string;
  link: string;
  avisos: number[];
  avisosAtivos: boolean;
}

export type ErrosLembrete = Partial<Record<'titulo' | 'data' | 'hora' | 'descricao' | 'link' | 'avisos', string>>;

export const TITULO_MAX = 120;
export const DESCRICAO_MAX = 1000;

export function rascunhoVazio(data = ''): Rascunho {
  return { titulo: '', data, hora: '', categoria: 'prova', descricao: '', link: '', avisos: [1], avisosAtivos: true };
}

export function rascunhoDe(l: Lembrete): Rascunho {
  return {
    titulo: l.titulo,
    data: l.data,
    hora: l.hora ?? '',
    categoria: l.categoria,
    descricao: l.descricao ?? '',
    link: l.link ?? '',
    avisos: [...l.avisos],
    avisosAtivos: l.avisosAtivos,
  };
}

/** "www.fuvest.br" vira "https://www.fuvest.br". Devolve null se não for um link http(s). */
export function normalizarLink(texto: string): string | null {
  const t = texto.trim();
  if (!t) return null;
  const comProtocolo = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(comProtocolo);
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.') || /\s/.test(t)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

const DATA_OK = /^\d{4}-\d{2}-\d{2}$/;
const HORA_OK = /^([01]\d|2[0-3]):[0-5]\d$/;

function dataValida(iso: string): boolean {
  if (!DATA_OK.test(iso)) return false;
  const [a, m, dia] = iso.split('-').map(Number);
  const d = parseData(iso);
  // 31/02 vira 03/03 no JavaScript: se mudou, a data não existe.
  return d.getFullYear() === a && d.getMonth() === m - 1 && d.getDate() === dia;
}

/**
 * Confere o formulário. `hojeIso` é a data de hoje (AAAA-MM-DD).
 * `novo`: lembretes novos não podem ser no passado; os antigos podem ser editados sem mudar a data.
 */
export function validar(r: Rascunho, hojeIso: string, novo: boolean, dataOriginal?: string): ErrosLembrete {
  const e: ErrosLembrete = {};
  const titulo = r.titulo.trim();
  if (!titulo) e.titulo = 'Dê um nome ao lembrete, como "Prova do Enem".';
  else if (titulo.length > TITULO_MAX) e.titulo = `Use no máximo ${TITULO_MAX} caracteres no nome.`;

  if (!r.data) e.data = 'Escolha a data.';
  else if (!dataValida(r.data)) e.data = 'Essa data não existe. Confira o dia e o mês.';
  else if (r.data < hojeIso && (novo || r.data !== dataOriginal)) e.data = 'Escolha hoje ou uma data futura.';

  if (r.hora && !HORA_OK.test(r.hora)) e.hora = 'Use o formato de horas, como 14:30.';

  if (r.descricao.trim().length > DESCRICAO_MAX) e.descricao = `Use no máximo ${DESCRICAO_MAX} caracteres na descrição.`;

  if (r.link.trim() && !normalizarLink(r.link)) e.link = 'Cole um link completo, como https://www.fuvest.br.';

  if (r.avisosAtivos && r.avisos.length === 0) {
    e.avisos = 'Escolha quando quer ser avisado, ou desligue os avisos deste lembrete.';
  }
  return e;
}

/** Transforma o formulário (já validado) no que vai para o banco. */
export function paraDados(r: Rascunho): DadosLembrete {
  return {
    titulo: r.titulo.trim(),
    data: r.data,
    hora: r.hora || null,
    categoria: r.categoria,
    descricao: r.descricao.trim() || null,
    link: normalizarLink(r.link),
    avisos: [...new Set(r.avisos)].sort((a, b) => a - b),
    avisosAtivos: r.avisosAtivos,
  };
}

/** Diferença em dias entre duas datas AAAA-MM-DD. */
function diasEntre(deIso: string, ateIso: string): number {
  return Math.round((parseData(ateIso).getTime() - parseData(deIso).getTime()) / 86_400_000);
}

/** Avisos marcados que já passaram (não serão enviados), para mostrar uma dica no formulário. */
export function avisosQueJaPassaram(r: Pick<Rascunho, 'data' | 'avisos'>, hojeIso: string): number[] {
  if (!dataValida(r.data)) return [];
  const faltam = diasEntre(hojeIso, r.data);
  return r.avisos.filter((d) => d > faltam).sort((a, b) => a - b);
}

/** "No dia, 1 dia antes e 7 dias antes" */
export function resumoAvisos(avisos: number[]): string {
  const nomes = OPCOES_AVISO.filter((o) => avisos.includes(o.dias)).map((o, i) => (i === 0 ? o.nome : o.nome.toLowerCase()));
  if (nomes.length <= 1) return nomes[0] ?? 'Sem avisos';
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** 14:30 vira 14h30 */
export const horaCurta = (hora: string | null) => (hora ? hora.slice(0, 5).replace(':', 'h') : '');
