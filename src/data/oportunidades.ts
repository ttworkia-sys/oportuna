import type { Nivel } from '../services/profile';
import type { CategoriaId } from './categorias';

/**
 * As oportunidades CONFERIDAS À MÃO ficam neste arquivo.
 * As coletadas automaticamente em fontes oficiais vêm do banco (veja
 * `src/services/coletadas.ts` e `supabase/functions/coletar-oportunidades/`).
 * Veja o README.md para aprender a cadastrar uma nova.
 *
 * Regras:
 * - Só use informação publicada na fonte oficial. Nada de inventar datas.
 * - Datas no formato 'AAAA-MM-DD'. Sem data confirmada? Deixe em branco:
 *   o site mostra "Prazo no edital".
 * - A situação (Aberta, Em breve, Encerrada) é calculada pelas datas.
 *   Só preencha `status` se não houver datas e a fonte oficial disser a situação.
 */

export type Status = 'aberta' | 'em-breve' | 'encerrada';
export type Modalidade = 'Online' | 'Presencial' | 'Presencial e online';

/** De onde a oportunidade veio. */
export interface Fonte {
  /** Conferida à mão (curadoria) ou coletada automaticamente de uma fonte oficial. */
  tipo: 'curadoria' | 'automatica';
  /** Ex.: "CAPES, notícias". */
  nome: string;
  /** Página da fonte. */
  url: string;
  /** Dia em que a coleta encontrou a oportunidade (AAAA-MM-DD). */
  coletadaEm?: string;
}

export interface Oportunidade {
  id: string;
  slug: string;
  titulo: string;
  instituicao: string;
  categoria: CategoriaId;
  status?: Status;
  inscricaoInicio?: string;
  inscricaoFim?: string;
  local: string;
  /** Sigla do estado ('PE', 'SP'...). Sem sigla = todo o Brasil, online ou exterior. */
  uf?: string;
  /** Sem modalidade = a fonte não informou (o site manda conferir no edital). */
  modalidade?: Modalidade;
  custo: string;
  resumo: string;
  requisitos: string[];
  documentos: string[];
  passoAPasso: string[];
  linkOficial: string;
  verificadoEm?: string;
  /** Para quem é, quando a fonte oficial diz (usado nas recomendações). */
  publico?: Exclude<Nivel, ''>[];
  /** Só nas coletadas: a fonte e o trecho do texto de onde saiu o prazo. */
  fonte?: Fonte;
  prazoTrecho?: string;
}

export const OPORTUNIDADES: Oportunidade[] = [
  {
    id: 'op-010',
    slug: 'enem',
    publico: ['medio'],
    titulo: 'Enem: Exame Nacional do Ensino Médio',
    instituicao: 'Inep / Ministério da Educação',
    categoria: 'vestibulares',
    local: 'Todo o Brasil',
    modalidade: 'Presencial',
    custo: 'Taxa definida no edital, com pedido de isenção',
    resumo:
      'Prova nacional usada para entrar em universidades públicas pelo Sisu e para disputar bolsas do ProUni. O edital de 2027 ainda não foi publicado.',
    requisitos: [
      'Ter concluído ou estar concluindo o ensino médio',
      'Quem ainda não está no último ano pode fazer como treineiro',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial:
      'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-009',
    slug: 'sisu',
    publico: ['medio'],
    titulo: 'Sisu: vagas em universidades públicas',
    instituicao: 'Ministério da Educação',
    categoria: 'vestibulares',
    local: 'Universidades públicas de todo o Brasil',
    modalidade: 'Online',
    custo: 'Gratuito',
    resumo:
      'Sistema que usa a nota do Enem para disputar vagas em universidades e institutos públicos. As datas de inscrição para estudantes em 2027 ainda não foram publicadas.',
    requisitos: ['Ter feito a edição mais recente do Enem', 'Não ter tirado zero na redação'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://acessounico.mec.gov.br/sisu',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-008',
    slug: 'prouni',
    publico: ['medio'],
    titulo: 'ProUni: bolsas em faculdades particulares',
    instituicao: 'Ministério da Educação',
    categoria: 'bolsas',
    local: 'Faculdades particulares de todo o Brasil',
    modalidade: 'Online',
    custo: 'Bolsa integral ou parcial (50%)',
    resumo:
      'Programa que oferece bolsas de graduação em faculdades particulares usando a nota do Enem. As datas de inscrição para estudantes em 2027 ainda não foram publicadas.',
    requisitos: [
      'Ter feito o Enem com média de pelo menos 450 pontos e sem zerar a redação',
      'Renda por pessoa da família de até 1,5 salário mínimo (bolsa integral) ou até 3 (bolsa parcial)',
      'Confira as demais regras no edital',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://acessounico.mec.gov.br/prouni',
  },
  {
    id: 'op-001',
    slug: 'obmep',
    publico: ['fundamental', 'medio'],
    titulo: 'OBMEP: Olimpíada Brasileira de Matemática',
    instituicao: 'IMPA',
    categoria: 'competicoes',
    local: 'Na escola do estudante',
    modalidade: 'Presencial',
    custo: 'Gratuito para escolas públicas',
    resumo:
      'Olimpíada de matemática para estudantes do 6º ano do fundamental ao 3º ano do médio. A inscrição é feita pela escola. O calendário de 2027 ainda não foi publicado.',
    requisitos: [
      'Estar entre o 6º ano do ensino fundamental e o 3º ano do ensino médio',
      'A escola precisa fazer a inscrição',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.obmep.org.br',
  },
  {
    id: 'op-003',
    slug: 'obi',
    titulo: 'OBI: Olimpíada Brasileira de Informática',
    instituicao: 'Sociedade Brasileira de Computação / Unicamp',
    categoria: 'competicoes',
    local: 'Na escola do estudante',
    modalidade: 'Presencial',
    custo: 'Gratuito',
    resumo:
      'Olimpíada de lógica e programação para estudantes do ensino fundamental e médio, com níveis para quem nunca programou. O calendário de 2027 ainda não foi publicado.',
    requisitos: [
      'Ser estudante do ensino fundamental ou médio (veja os níveis no regulamento)',
      'A inscrição é feita por um professor da escola',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://olimpiada.ic.unicamp.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-006',
    slug: 'febrace',
    publico: ['fundamental', 'medio', 'tecnico'],
    titulo: 'FEBRACE: Feira Brasileira de Ciências e Engenharia',
    instituicao: 'Escola Politécnica da USP',
    categoria: 'competicoes',
    inscricaoInicio: '2026-06-22',
    inscricaoFim: '2026-10-20',
    local: 'São Paulo (SP)',
    modalidade: 'Presencial',
    custo: 'Consulte o site oficial',
    resumo:
      'Feira de ciências e engenharia para projetos de estudantes da educação básica e técnica. A mostra de 2027 acontece de 15 a 19/03/2027, na USP, em São Paulo.',
    requisitos: [
      'Ser estudante da educação básica ou técnica',
      'Ter um projeto de pesquisa com orientação de um professor',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://febrace.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-013',
    slug: 'fulbright',
    titulo: 'Bolsas Fulbright para os Estados Unidos',
    instituicao: 'Comissão Fulbright Brasil',
    categoria: 'intercambios',
    local: 'Estados Unidos',
    modalidade: 'Presencial',
    custo: 'Consulte cada programa no site oficial',
    resumo:
      'Programas de bolsa para estudar, pesquisar ou dar aulas nos Estados Unidos. Cada programa tem prazos e regras próprios.',
    requisitos: ['Os requisitos mudam de programa para programa'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://fulbright.org.br',
  },
  {
    id: 'op-017',
    slug: 'pibic-cnpq',
    publico: ['graduacao'],
    titulo: 'PIBIC: iniciação científica com bolsa',
    instituicao: 'CNPq',
    categoria: 'programas',
    local: 'Universidades de todo o Brasil',
    modalidade: 'Presencial',
    custo: 'Gratuito, com bolsa mensal',
    resumo:
      'Programa para estudantes de graduação participarem de pesquisas com um professor orientador. Cada universidade abre o próprio edital.',
    requisitos: [
      'Ser estudante de graduação em uma instituição participante',
      'Ter um professor pesquisador como orientador',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.gov.br/cnpq/pt-br',
  },
  {
    id: 'op-024',
    slug: 'senai-cursos',
    titulo: 'Cursos do SENAI',
    instituicao: 'SENAI',
    categoria: 'cursos',
    local: 'Unidades em todo o Brasil',
    modalidade: 'Presencial e online',
    custo: 'Há cursos gratuitos e pagos',
    resumo:
      'Cursos de qualificação profissional e técnicos em várias áreas. Vagas, prazos e regras mudam de estado para estado.',
    requisitos: ['Os requisitos mudam de curso para curso'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.portaldaindustria.com.br/senai/',
  },
  {
    id: 'op-025',
    slug: 'sbpc-reuniao-anual',
    titulo: 'Reunião Anual da SBPC',
    instituicao: 'Sociedade Brasileira para o Progresso da Ciência',
    categoria: 'eventos',
    local: 'UFPB, João Pessoa (PB)',
    modalidade: 'Presencial',
    custo: 'Consulte o site oficial',
    resumo:
      'Grande encontro de ciência com palestras, minicursos e atividades para estudantes. A 79ª edição acontece de 25 a 31/07/2027. As inscrições ainda não foram publicadas.',
    requisitos: ['Regras de inscrição ainda não publicadas'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://portal.sbpcnet.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-030',
    slug: 'olitef',
    publico: ['fundamental', 'medio'],
    titulo: 'Olitef: Olimpíada do Tesouro Direto de Educação Financeira',
    instituicao: 'Tesouro Nacional e B3',
    categoria: 'competicoes',
    inscricaoFim: '2027-09-01',
    local: 'Todo o Brasil',
    modalidade: 'Online',
    custo: 'Gratuito',
    resumo:
      'Olimpíada de educação financeira para escolas públicas e particulares. A escola faz a inscrição e os estudantes participam por ela. A prova da edição 2027 está prevista para setembro de 2027.',
    requisitos: [
      'Estudar em uma escola inscrita',
      'A série que pode participar está no regulamento da edição',
    ],
    documentos: [],
    passoAPasso: ['A escola faz a inscrição no site oficial', 'Os estudantes fazem a prova pela escola'],
    linkOficial: 'https://www.olitef.com.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-031',
    slug: 'oba',
    publico: ['fundamental', 'medio'],
    titulo: 'OBA: Olimpíada Brasileira de Astronomia e Astronáutica',
    instituicao: 'Sociedade Astronômica Brasileira',
    categoria: 'competicoes',
    local: 'Todo o Brasil',
    modalidade: 'Presencial',
    custo: 'Consulte o site oficial',
    resumo:
      'Olimpíada de astronomia para estudantes do ensino fundamental e médio, de escolas públicas e particulares. A inscrição é feita pela escola. O calendário de 2027 ainda não foi publicado.',
    requisitos: ['Estudar no ensino fundamental ou médio', 'Estudar em uma escola inscrita'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.oba.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-032',
    slug: 'obr',
    titulo: 'OBR: Olimpíada Brasileira de Robótica',
    instituicao: 'Olimpíada Brasileira de Robótica',
    categoria: 'competicoes',
    local: 'Todo o Brasil',
    modalidade: 'Presencial e online',
    custo: 'Consulte o site oficial',
    resumo:
      'Olimpíada de robótica com modalidade prática, em equipes, e modalidade teórica. O calendário de 2027 ainda não foi publicado.',
    requisitos: ['Os requisitos mudam de modalidade para modalidade'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://obr.robocup.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-033',
    slug: 'onc',
    titulo: 'ONC: Olimpíada Nacional de Ciências',
    instituicao: 'Olimpíada Nacional de Ciências',
    categoria: 'competicoes',
    local: 'Todo o Brasil',
    modalidade: 'Online',
    custo: 'Gratuito para as escolas',
    resumo:
      'Olimpíada de ciências feita pelas escolas. A escola se cadastra e indica pelo menos um professor responsável. O calendário de 2027 ainda não foi publicado.',
    requisitos: ['Estudar em uma escola cadastrada'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.onciencias.org',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-034',
    slug: 'jovens-embaixadores',
    publico: ['medio'],
    titulo: 'Jovens Embaixadores: intercâmbio nos Estados Unidos',
    instituicao: 'Embaixada e Consulados dos EUA no Brasil',
    categoria: 'intercambios',
    local: 'Estados Unidos',
    modalidade: 'Presencial',
    custo: 'Gratuito',
    resumo:
      'Programa de intercâmbio curto nos Estados Unidos para estudantes do ensino médio da rede pública. O edital de 2027 ainda não foi publicado.',
    requisitos: [
      'Estudar no ensino médio da rede pública',
      'Falar inglês',
      'Participar de ações na sua comunidade',
      'Idade e demais regras estão no edital de cada ano',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.jovensembaixadores.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-035',
    slug: 'ismart',
    publico: ['fundamental'],
    titulo: 'Ismart: bolsas em escolas particulares',
    instituicao: 'Ismart',
    categoria: 'bolsas',
    local: 'Cidades parceiras e online',
    modalidade: 'Presencial e online',
    custo: 'Gratuito',
    resumo:
      'Seleciona estudantes de baixa renda do ensino fundamental para programas de preparação e bolsas em escolas particulares parceiras. As inscrições para 2027 já encerraram.',
    requisitos: ['Estudar do 7º ao 9º ano do ensino fundamental', 'Ter renda familiar dentro do limite do edital'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.ismart.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-036',
    slug: 'chevening',
    publico: ['pos'],
    titulo: 'Chevening: mestrado no Reino Unido',
    instituicao: 'Governo do Reino Unido',
    categoria: 'bolsas',
    inscricaoInicio: '2026-08-04',
    inscricaoFim: '2026-10-06',
    local: 'Reino Unido',
    modalidade: 'Presencial',
    custo: 'Bolsa integral',
    resumo:
      'Bolsa para fazer mestrado de um ano no Reino Unido. As inscrições para 2027-2028 encerraram em 06/10/2026.',
    requisitos: [
      'Ter concluído a graduação',
      'Ter pelo menos dois anos de experiência profissional',
    ],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.chevening.org/scholarship/brazil/',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-037',
    slug: 'escola-virtual-governo',
    titulo: 'Escola Virtual de Governo: cursos online',
    instituicao: 'Enap',
    categoria: 'cursos',
    status: 'aberta',
    local: 'Online',
    modalidade: 'Online',
    custo: 'Gratuito, com certificado',
    resumo:
      'Cursos online, no seu ritmo, em áreas como gestão pública, inovação e tecnologia. Os cursos são abertos e podem ser começados a qualquer momento.',
    requisitos: ['Fazer um cadastro no portal', 'Para o certificado, atingir a nota mínima do curso'],
    documentos: [],
    passoAPasso: ['Crie seu cadastro no portal', 'Escolha um curso e comece'],
    linkOficial: 'https://www.escolavirtual.gov.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-038',
    slug: 'fundacao-bradesco-escola-virtual',
    titulo: 'Escola Virtual da Fundação Bradesco',
    instituicao: 'Fundação Bradesco',
    categoria: 'cursos',
    status: 'aberta',
    local: 'Online',
    modalidade: 'Online',
    custo: 'Gratuito, com certificado',
    resumo:
      'Cursos online em áreas como tecnologia, finanças, administração e desenvolvimento pessoal. Você faz no seu ritmo.',
    requisitos: ['Fazer um cadastro gratuito no site', 'Para o certificado, atingir a nota mínima do curso'],
    documentos: [],
    passoAPasso: ['Crie seu cadastro no site', 'Escolha um curso e comece'],
    linkOficial: 'https://www.ev.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-039',
    slug: 'mostratec',
    titulo: 'MOSTRATEC: mostra de ciência e tecnologia',
    instituicao: 'Fundação Escola Técnica Liberato',
    categoria: 'eventos',
    local: 'Novo Hamburgo (RS)',
    modalidade: 'Presencial',
    custo: 'Taxa definida no regulamento',
    resumo:
      'Mostra internacional de projetos de pesquisa de estudantes. Os prazos e as vagas de cada ano estão no regulamento.',
    requisitos: ['Ter um projeto de pesquisa', 'As demais regras estão no regulamento de cada ano'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://mostratec.liberato.com.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-040',
    slug: 'daad',
    publico: ['graduacao', 'pos'],
    titulo: 'DAAD: bolsas para estudar na Alemanha',
    instituicao: 'Serviço Alemão de Intercâmbio Acadêmico',
    categoria: 'intercambios',
    local: 'Alemanha',
    modalidade: 'Presencial',
    custo: 'Consulte cada programa no site oficial',
    resumo:
      'Bolsas para pós-graduação e pesquisa na Alemanha. Cada programa tem prazos e regras próprios.',
    requisitos: ['Os requisitos mudam de programa para programa'],
    documentos: [],
    passoAPasso: [],
    linkOficial: 'https://www.daad.org.br',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-041',
    slug: 'pe-de-meia',
    publico: ['medio'],
    titulo: 'Pé-de-Meia: incentivo para estudantes do ensino médio',
    instituicao: 'Ministério da Educação',
    categoria: 'programas',
    local: 'Todo o Brasil',
    modalidade: 'Presencial',
    custo: 'Gratuito',
    resumo:
      'Incentivo em dinheiro para estudantes do ensino médio da rede pública que mantêm a frequência na escola. A seleção é automática. As regras de 2027 ainda não foram publicadas.',
    requisitos: [
      'Estar matriculado no ensino médio da rede pública',
      'Ter CPF regular',
      'Ter frequência escolar mínima de 80%',
    ],
    documentos: [],
    passoAPasso: ['Não é preciso se inscrever: confira no site oficial se você tem direito'],
    linkOficial: 'https://www.gov.br/mec/pt-br/pe-de-meia',
    verificadoEm: '2026-12-12',
  },
  {
    id: 'op-042',
    slug: 'curso-fisica-enem-2027-italo-lima',
    publico: ['medio'],
    titulo: 'Curso de física para o Enem 2027',
    instituicao: 'Curso de Física, Prof. Italo Lima',
    categoria: 'cursos',
    status: 'aberta',
    local: 'Online',
    modalidade: 'Online',
    custo: 'Pago: R$ 47,99 por mês',
    resumo:
      'Curso de física para o Enem 2027 com o professor Italo Lima. Aulas online ao vivo e gravadas, às segundas, às 19h. Inscrições abertas enquanto houver vagas.',
    requisitos: [],
    documentos: [],
    passoAPasso: [
      'Fale com o curso pelo WhatsApp',
      'Inclui grupo exclusivo no WhatsApp, monitores para tirar dúvidas e material em PDF',
    ],
    linkOficial:
      'https://api.whatsapp.com/send/?phone=558981068701&text=Ol%C3%A1%2C+tenho+interesse+no+curso&type=phone_number&app_absent=0',
    verificadoEm: '2026-12-18',
  },
];

export function getOportunidade(slug: string, lista: Oportunidade[] = OPORTUNIDADES): Oportunidade | undefined {
  return lista.find((o) => o.slug === slug);
}

/** Estado da oportunidade: o campo `uf` ou a sigla no fim do local ("Recife (PE)"). */
export function getUf(o: Oportunidade): string | undefined {
  return o.uf ?? /\(([A-Z]{2})\)\s*$/.exec(o.local)?.[1];
}

/** A fonte de qualquer oportunidade: as conferidas à mão têm como fonte o próprio site oficial. */
export function getFonte(o: Oportunidade): Fonte {
  if (o.fonte) return o.fonte;
  let nome = o.linkOficial;
  try {
    nome = new URL(o.linkOficial).hostname.replace(/^www\./, '');
  } catch {
    /* link inválido: mostra como está */
  }
  return { tipo: 'curadoria', nome, url: o.linkOficial };
}
