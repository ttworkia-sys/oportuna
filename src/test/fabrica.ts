import type { Oportunidade } from '../data/oportunidades';

/** Cria uma oportunidade de teste (dados fictícios, só para os testes). */
export function op(campos: Partial<Oportunidade> & { id: string }): Oportunidade {
  return {
    slug: campos.id,
    titulo: `Teste ${campos.id}`,
    instituicao: 'Instituição de teste',
    categoria: 'cursos',
    local: 'Online',
    modalidade: 'Online',
    custo: 'Gratuito',
    resumo: '',
    requisitos: [],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://exemplo.org',
    ...campos,
  };
}

export const REF = new Date(2026, 11, 12); // 12/12/2026
