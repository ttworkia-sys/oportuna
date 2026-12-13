import type { CategoriaId } from '../data/categorias';
import { CATEGORIAS } from '../data/categorias';
import { gravar, ler } from './storage';

export type Nivel = '' | 'fundamental' | 'medio' | 'tecnico' | 'graduacao' | 'pos';

export const NIVEIS: { id: Exclude<Nivel, ''>; nome: string }[] = [
  { id: 'fundamental', nome: 'Ensino fundamental' },
  { id: 'medio', nome: 'Ensino médio' },
  { id: 'tecnico', nome: 'Ensino técnico' },
  { id: 'graduacao', nome: 'Graduação' },
  { id: 'pos', nome: 'Pós-graduação' },
];

export const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export interface Perfil {
  id: string;
  nome: string;
  email: string;
  /** Foto pequena (até 256px) guardada como texto (data URL). */
  foto: string;
  nivel: Nivel;
  interesses: CategoriaId[];
  cidade: string;
  estado: string;
}

export function criarPerfilVazio(id: string, nome: string, email: string): Perfil {
  return { id, nome, email, foto: '', nivel: '', interesses: [], cidade: '', estado: '' };
}

/** Lê o perfil, aceitando também o formato da versão antiga do site. */
export function lerPerfil(id: string): Perfil | null {
  const p = ler<Record<string, unknown> | null>(`profile:${id}`, null);
  if (!p) return null;
  const nivel = (p.nivel ?? p.level ?? '') as Nivel;
  const interesses = ((p.interesses ?? p.categories ?? []) as string[]).filter((c): c is CategoriaId =>
    CATEGORIAS.some((x) => x.id === c),
  );
  return {
    id,
    nome: String(p.nome ?? p.name ?? ''),
    email: String(p.email ?? ''),
    foto: String(p.foto ?? ''),
    nivel: NIVEIS.some((n) => n.id === nivel) ? nivel : '',
    interesses,
    cidade: String(p.cidade ?? ''),
    estado: ESTADOS.includes(String(p.estado)) ? String(p.estado) : '',
  };
}

export function gravarPerfil(p: Perfil): void {
  gravar(`profile:${p.id}`, p);
}

export async function salvarPerfil(p: Perfil): Promise<Perfil> {
  gravarPerfil(p);
  return p;
}
