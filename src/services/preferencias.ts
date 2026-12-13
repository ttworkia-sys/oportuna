import { gravar, ler } from './storage';

/** Preferências guardadas neste navegador. */

export type TemaPref = 'sistema' | 'claro' | 'escuro';

export const lerTema = (): TemaPref => ler<TemaPref>('tema', 'sistema');
export const gravarTema = (t: TemaPref) => gravar('tema', t);

/** Data (AAAA-MM-DD) em que a pessoa aceitou o aviso de cookies, ou null. */
export const lerConsentimento = (): string | null => ler<string | null>('consentimento', null);
export const gravarConsentimento = (data: string) => gravar('consentimento', data);

export interface PrefAlertas {
  /** Avisos do navegador ligados. */
  ativo: boolean;
  /** Último dia em que cada oportunidade gerou aviso (para não repetir no mesmo dia). */
  avisados: Record<string, string>;
}

export const lerAlertas = (dono: string): PrefAlertas =>
  ler<PrefAlertas>(`alerts:${dono}`, { ativo: false, avisados: {} });
export const gravarAlertas = (dono: string, p: PrefAlertas) => gravar(`alerts:${dono}`, p);
