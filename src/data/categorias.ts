import type { LucideIcon } from 'lucide-react';
import { Award, BookOpen, Briefcase, CalendarDays, FileText, Lightbulb, Plane, Trophy } from 'lucide-react';

export type CategoriaId =
  | 'vestibulares'
  | 'bolsas'
  | 'cursos'
  | 'eventos'
  | 'competicoes'
  | 'intercambios'
  | 'programas'
  | 'estagios';

export interface Categoria {
  id: CategoriaId;
  nome: string;
  icone: LucideIcon;
  /** Tom da paleta usado na faixa do card e no bloco da Home. */
  tom: string;
  /** Cor de texto e ícone sobre o tom (contraste AA). */
  tinta: string;
}

/** As 8 categorias, na ordem em que aparecem no site. */
export const CATEGORIAS: Categoria[] = [
  { id: 'vestibulares', nome: 'Vestibulares', icone: FileText, tom: '#19365B', tinta: '#FFFFFF' },
  { id: 'bolsas', nome: 'Bolsas', icone: Award, tom: '#3B6EA5', tinta: '#FFFFFF' },
  { id: 'cursos', nome: 'Cursos', icone: BookOpen, tom: '#A9CBE8', tinta: '#19365B' },
  { id: 'eventos', nome: 'Eventos', icone: CalendarDays, tom: '#EAF2FA', tinta: '#19365B' },
  { id: 'competicoes', nome: 'Competições', icone: Trophy, tom: '#263445', tinta: '#FFFFFF' },
  { id: 'intercambios', nome: 'Intercâmbios', icone: Plane, tom: '#D5E2EF', tinta: '#19365B' },
  { id: 'programas', nome: 'Programas educacionais', icone: Lightbulb, tom: '#2A5283', tinta: '#FFFFFF' },
  { id: 'estagios', nome: 'Estágios', icone: Briefcase, tom: '#5C6774', tinta: '#FFFFFF' },
];

export function getCategoria(id: CategoriaId): Categoria {
  return CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[0];
}
