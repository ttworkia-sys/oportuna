import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { DUR, EASE_IN, EASE_OUT } from '../../lib/motion';

export interface ToastData {
  id: number;
  texto: string;
  desfazer?: () => void;
}

/** Aviso curto no rodapé da tela, com "Desfazer". Some sozinho em 5 segundos. */
export function Toast({ toast, onClose }: { toast: ToastData | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(t);
  }, [toast, onClose]);

  return (
    <div className="toast-area" role="status" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.padrao, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: DUR.feedback, ease: EASE_IN } }}
          >
            <span>{toast.texto}</span>
            {toast.desfazer && (
              <button
                type="button"
                className="toast-acao"
                onClick={() => {
                  toast.desfazer?.();
                  onClose();
                }}
              >
                Desfazer
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
