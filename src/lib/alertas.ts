import type { Oportunidade } from '../data/oportunidades';
import { getStatus, hoje, parseData } from './dates';

const DIA = 86_400_000;

export interface Alerta {
  o: Oportunidade;
  tipo: 'encerra' | 'abre';
  /** Dias até a data (0 = hoje). */
  dias: number;
  data: string;
  urgente: boolean;
}

/** Janela dos alertas: prazos nos próximos 30 dias. Urgente: 7 dias ou menos. */
export const JANELA_DIAS = 30;
export const DIAS_URGENTE = 7;

/**
 * Prazos próximos das oportunidades informadas (normalmente as salvas):
 * inscrições que encerram ou abrem nos próximos 30 dias, da mais próxima para a mais distante.
 */
export function getAlertas(lista: Oportunidade[], ref: Date = hoje()): Alerta[] {
  const alertas: Alerta[] = [];
  for (const o of lista) {
    const status = getStatus(o, ref);
    const alvo =
      status === 'aberta' && o.inscricaoFim
        ? { tipo: 'encerra' as const, data: o.inscricaoFim }
        : status === 'em-breve' && o.inscricaoInicio
          ? { tipo: 'abre' as const, data: o.inscricaoInicio }
          : null;
    if (!alvo) continue;
    const dias = Math.round((parseData(alvo.data).getTime() - ref.getTime()) / DIA);
    if (dias < 0 || dias > JANELA_DIAS) continue;
    alertas.push({ o, ...alvo, dias, urgente: alvo.tipo === 'encerra' && dias <= DIAS_URGENTE });
  }
  return alertas.sort((a, b) => a.dias - b.dias || a.o.titulo.localeCompare(b.o.titulo, 'pt-BR'));
}

/** Texto curto do alerta, ex.: "Inscrições encerram em 3 dias". */
export function textoAlerta(a: Alerta): string {
  const quando = a.dias === 0 ? 'hoje' : a.dias === 1 ? 'amanhã' : `em ${a.dias} dias`;
  return a.tipo === 'encerra' ? `Inscrições encerram ${quando}` : `Inscrições abrem ${quando}`;
}
