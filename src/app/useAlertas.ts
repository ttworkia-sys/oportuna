import { useEffect, useMemo } from 'react';
import { getAlertas, textoAlerta } from '../lib/alertas';
import { isoDe } from '../lib/calendario';
import { lerAlertas, gravarAlertas } from '../services/preferencias';
import { useAuth } from './AuthProvider';
import { useOportunidades } from './OportunidadesProvider';
import { useSaved } from './SavedProvider';

/** Alertas de prazo das oportunidades salvas (próximos 30 dias). */
export function useAlertas() {
  const { salvos } = useSaved();
  const { oportunidades } = useOportunidades();
  return useMemo(() => getAlertas(oportunidades.filter((o) => salvos.includes(o.id))), [salvos, oportunidades]);
}

export const notificacoesSuportadas = () => typeof window !== 'undefined' && 'Notification' in window;

/**
 * Avisos do navegador: se a pessoa ligou e permitiu, ao abrir o site mostramos
 * um aviso para cada prazo urgente (7 dias ou menos) dos salvos, no máximo 1 por dia.
 */
export function useAvisosDoNavegador() {
  const { dono } = useAuth();
  const alertas = useAlertas();
  useEffect(() => {
    if (!notificacoesSuportadas() || Notification.permission !== 'granted') return;
    const pref = lerAlertas(dono);
    if (!pref.ativo) return;
    const dia = isoDe(new Date());
    const novos = alertas.filter((a) => a.urgente && pref.avisados[a.o.id] !== dia);
    if (novos.length === 0) return;
    for (const a of novos) {
      try {
        new Notification(a.o.titulo, { body: `${textoAlerta(a)}. Confira no site oficial.`, tag: `oportuna-${a.o.id}` });
      } catch {
        /* alguns celulares só aceitam avisos por service worker: o painel continua mostrando */
      }
      pref.avisados[a.o.id] = dia;
    }
    gravarAlertas(dono, pref);
  }, [dono, alertas]);
}
