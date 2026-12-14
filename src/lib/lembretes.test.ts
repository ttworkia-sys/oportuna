import { describe, expect, it } from 'vitest';
import {
  avisosQueJaPassaram,
  normalizarLink,
  paraDados,
  rascunhoVazio,
  resumoAvisos,
  validar,
  type Rascunho,
} from './lembretes';

const HOJE = '2026-12-14';
const ok = (extra: Partial<Rascunho> = {}): Rascunho => ({ ...rascunhoVazio('2027-01-10'), titulo: 'Prova do Enem', ...extra });

describe('validação do lembrete', () => {
  it('aceita um lembrete completo', () => {
    expect(validar(ok({ hora: '13:30', link: 'https://www.gov.br/inep' }), HOJE, true)).toEqual({});
  });

  it('pede nome e data com mensagens em português', () => {
    const e = validar({ ...rascunhoVazio(), titulo: '   ' }, HOJE, true);
    expect(e.titulo).toBe('Dê um nome ao lembrete, como "Prova do Enem".');
    expect(e.data).toBe('Escolha a data.');
  });

  it('limita o tamanho do nome e da observação', () => {
    expect(validar(ok({ titulo: 'a'.repeat(121) }), HOJE, true).titulo).toMatch(/120 caracteres/);
    expect(validar(ok({ descricao: 'a'.repeat(1001) }), HOJE, true).descricao).toMatch(/1000 caracteres/);
  });

  it('recusa data que não existe e data no passado', () => {
    expect(validar(ok({ data: '2027-02-31' }), HOJE, true).data).toBe('Essa data não existe. Confira o dia e o mês.');
    expect(validar(ok({ data: '2026-12-13' }), HOJE, true).data).toBe('Escolha hoje ou uma data futura.');
    expect(validar(ok({ data: HOJE }), HOJE, true).data).toBeUndefined();
  });

  it('deixa editar um lembrete antigo sem mudar a data, mas não mudar para o passado', () => {
    expect(validar(ok({ data: '2026-12-01' }), HOJE, false, '2026-12-01').data).toBeUndefined();
    expect(validar(ok({ data: '2026-12-02' }), HOJE, false, '2026-12-01').data).toBe('Escolha hoje ou uma data futura.');
  });

  it('confere horário e link', () => {
    expect(validar(ok({ hora: '25:00' }), HOJE, true).hora).toBe('Use o formato de horas, como 14:30.');
    expect(validar(ok({ link: 'javascript:alert(1)' }), HOJE, true).link).toMatch(/link completo/);
    expect(validar(ok({ link: 'não é link' }), HOJE, true).link).toMatch(/link completo/);
  });

  it('pede pelo menos um aviso, a não ser que os avisos estejam desligados', () => {
    expect(validar(ok({ avisos: [] }), HOJE, true).avisos).toMatch(/Escolha quando quer ser avisado/);
    expect(validar(ok({ avisos: [], avisosAtivos: false }), HOJE, true).avisos).toBeUndefined();
  });
});

describe('ajustes antes de salvar', () => {
  it('completa o link e limpa espaços', () => {
    expect(normalizarLink('www.fuvest.br')).toBe('https://www.fuvest.br/');
    expect(normalizarLink('  ')).toBeNull();
    expect(normalizarLink('ftp://x.com')).toBeNull();
    expect(paraDados(ok({ titulo: '  Enem  ', hora: '', descricao: '  ', avisos: [7, 1, 1] }))).toMatchObject({
      titulo: 'Enem',
      hora: null,
      descricao: null,
      avisos: [1, 7],
    });
  });
});

describe('avisos', () => {
  it('mostra quais avisos já passaram', () => {
    // Faltam 2 dias: o de 3 e o de 7 dias antes não saem mais.
    expect(avisosQueJaPassaram({ data: '2026-12-16', avisos: [0, 1, 3, 7] }, HOJE)).toEqual([3, 7]);
    expect(avisosQueJaPassaram({ data: '2027-01-10', avisos: [7] }, HOJE)).toEqual([]);
  });

  it('resume os avisos em uma frase', () => {
    expect(resumoAvisos([1])).toBe('1 dia antes');
    expect(resumoAvisos([7, 0, 1])).toBe('No dia, 1 dia antes e 7 dias antes');
    expect(resumoAvisos([])).toBe('Sem avisos');
  });
});
