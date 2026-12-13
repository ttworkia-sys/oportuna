import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { DUR, EASE_IN, EASE_OUT } from '../../lib/motion';
import { useMediaQuery } from '../../lib/useMediaQuery';

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  aberto: boolean;
  onFechar: () => void;
  titulo: string;
  children: ReactNode;
  rodape?: ReactNode;
}

/**
 * Painel que desliza: de baixo no celular, da direita no computador.
 * Fundo escurecido, foco preso dentro do painel e Esc fecha.
 */
export function Sheet({ aberto, onFechar, titulo, children, rodape }: Props) {
  const desktop = useMediaQuery('(min-width: 768px)');
  const painel = useRef<HTMLDivElement>(null);
  const tituloId = useId();

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    painel.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar();
        return;
      }
      if (e.key !== 'Tab' || !painel.current) return;
      const itens = Array.from(painel.current.querySelectorAll<HTMLElement>(FOCAVEIS));
      if (itens.length === 0) return;
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === painel.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      anterior?.focus();
    };
  }, [aberto, onFechar]);

  const fora = desktop ? { x: '100%' } : { y: '100%' };
  const dentro = desktop ? { x: 0 } : { y: 0 };

  return (
    <AnimatePresence>
      {aberto && (
        <div className="sheet-raiz">
          <motion.div
            className="sheet-fundo"
            onClick={onFechar}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: DUR.painel, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: DUR.padrao, ease: EASE_IN } }}
          />
          <motion.div
            ref={painel}
            className={`sheet ${desktop ? 'sheet-lado' : 'sheet-baixo'}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={tituloId}
            tabIndex={-1}
            initial={fora}
            animate={{ ...dentro, transition: { duration: DUR.painel, ease: EASE_OUT } }}
            exit={{ ...fora, transition: { duration: DUR.padrao, ease: EASE_IN } }}
          >
            <div className="sheet-cabeca">
              <h2 id={tituloId}>{titulo}</h2>
              <button type="button" className="icon-btn" onClick={onFechar} aria-label="Fechar">
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            <div className="sheet-corpo">{children}</div>
            {rodape && <div className="sheet-rodape">{rodape}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
