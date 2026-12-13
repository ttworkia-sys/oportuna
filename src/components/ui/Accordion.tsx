import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useId, useState, type ReactNode } from 'react';
import { DUR, EASE_IN, EASE_OUT } from '../../lib/motion';

/** Seção que abre e fecha. A altura anima (exceção permitida pela regra de movimento). */
export function Accordion({ titulo, children, aberto = false }: { titulo: string; children: ReactNode; aberto?: boolean }) {
  const [open, setOpen] = useState(aberto);
  const id = useId();

  return (
    <section className="acordeao">
      <h2 className="acordeao-titulo">
        <button
          type="button"
          id={`${id}-botao`}
          aria-expanded={open}
          aria-controls={`${id}-painel`}
          onClick={() => setOpen((o) => !o)}
        >
          <span>{titulo}</span>
          <ChevronDown size={22} aria-hidden="true" className="acordeao-seta" />
        </button>
      </h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-painel`}
            role="region"
            aria-labelledby={`${id}-botao`}
            className="acordeao-painel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: { duration: DUR.padrao, ease: EASE_OUT } }}
            exit={{ height: 0, opacity: 0, transition: { duration: DUR.padrao, ease: EASE_IN } }}
          >
            <div className="acordeao-conteudo">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
