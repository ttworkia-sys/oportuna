import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { OPORTUNIDADES, type Oportunidade } from '../data/oportunidades';
import { buscarColetadas, coletadasGuardadas, juntar } from '../services/coletadas';
import { temServidor } from '../services/servidor';

interface OportunidadesCtx {
  /** Conferidas à mão + coletadas em fontes oficiais, sem repetidas. */
  oportunidades: Oportunidade[];
  /** true enquanto a primeira busca no servidor não termina (só quando não há nada guardado). */
  carregando: boolean;
}

const Ctx = createContext<OportunidadesCtx>({ oportunidades: OPORTUNIDADES, carregando: false });

/**
 * Todas as oportunidades do site. As conferidas à mão aparecem na hora; as coletadas
 * entram assim que chegam do servidor (e, nas próximas visitas, já vêm do navegador).
 */
export function OportunidadesProvider({ children }: { children: ReactNode }) {
  const [coletadas, setColetadas] = useState<Oportunidade[]>(() => (temServidor ? coletadasGuardadas() : []));
  const [carregando, setCarregando] = useState(() => temServidor && coletadas.length === 0);

  useEffect(() => {
    if (!temServidor) return;
    const controle = new AbortController();
    buscarColetadas(controle.signal)
      .then(setColetadas)
      .catch(() => {
        /* sem internet ou servidor fora do ar: segue com o que já tinha */
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, []);

  const valor = useMemo(
    () => ({ oportunidades: juntar(OPORTUNIDADES, coletadas), carregando }),
    [coletadas, carregando],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useOportunidades(): OportunidadesCtx {
  return useContext(Ctx);
}
