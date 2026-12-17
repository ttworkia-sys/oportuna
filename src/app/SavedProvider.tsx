import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getCategoria } from '../data/categorias';
import type { Oportunidade } from '../data/oportunidades';
import { gravarSalvos, lerSalvos } from '../services/saved';
import { registrarMudancaSalvos, sincronizarSalvos } from '../services/sincronizar';
import { useAuth } from './AuthProvider';
import { Toast, type ToastData } from '../components/ui/Toast';

interface SavedCtx {
  salvos: string[];
  estaSalva: (id: string) => boolean;
  alternar: (o: Oportunidade) => void;
  /** Mostra um aviso curto no rodapé da tela (ex.: "Link copiado"). */
  avisar: (texto: string) => void;
}

const Ctx = createContext<SavedCtx | null>(null);

export function SavedProvider({ children }: { children: ReactNode }) {
  const { dono } = useAuth();
  // Os salvos são de quem está usando: ao entrar ou sair, troca a lista.
  const [estado, setEstado] = useState(() => ({ dono, ids: lerSalvos(dono) }));
  if (estado.dono !== dono) setEstado({ dono, ids: lerSalvos(dono) });
  const salvos = estado.dono === dono ? estado.ids : lerSalvos(dono);
  const [toast, setToast] = useState<ToastData | null>(null);
  const seq = useRef(0);

  // Conta de verdade: acerta com o servidor ao entrar e quando a pessoa volta para a aba.
  useEffect(() => {
    let ativo = true;
    const acertar = () =>
      sincronizarSalvos(dono).then((ids) => {
        if (ativo && ids) setEstado((antes) => (antes.dono === dono ? { dono, ids } : antes));
      });
    acertar();
    const aoVoltar = () => document.visibilityState === 'visible' && acertar();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [dono]);

  const definir = useCallback(
    (ids: string[]) => {
      const antes = lerSalvos(dono);
      setEstado({ dono, ids });
      gravarSalvos(dono, ids);
      registrarMudancaSalvos(dono, antes, ids);
    },
    [dono],
  );

  const alternar = useCallback(
    (o: Oportunidade) => {
      const antes = salvos;
      const tinha = antes.includes(o.id);
      definir(tinha ? antes.filter((x) => x !== o.id) : [o.id, ...antes]);
      seq.current += 1;
      setToast({
        id: seq.current,
        texto: tinha ? 'Removido dos salvos' : `Salvo em ${getCategoria(o.categoria).nome}`,
        desfazer: () => definir(antes),
      });
    },
    [salvos, definir],
  );

  const avisar = useCallback((texto: string) => {
    seq.current += 1;
    setToast({ id: seq.current, texto });
  }, []);

  const valor = useMemo<SavedCtx>(
    () => ({ salvos, estaSalva: (id) => salvos.includes(id), alternar, avisar }),
    [salvos, alternar, avisar],
  );

  return (
    <Ctx.Provider value={valor}>
      {children}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </Ctx.Provider>
  );
}

export function useSaved(): SavedCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSaved precisa estar dentro de <SavedProvider>');
  return c;
}
