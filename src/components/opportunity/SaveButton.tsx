import { Heart } from 'lucide-react';
import { motion, useAnimationControls } from 'motion/react';
import { useSaved } from '../../app/SavedProvider';
import type { Oportunidade } from '../../data/oportunidades';
import { DUR } from '../../lib/motion';

/**
 * Coração de salvar, com "pop" de 200ms ao salvar.
 * `comTexto` mostra "Salvar"/"Salvo" ao lado (usado na página de detalhes).
 */
export function SaveButton({ oportunidade, comTexto = false }: { oportunidade: Oportunidade; comTexto?: boolean }) {
  const { estaSalva, alternar } = useSaved();
  const salva = estaSalva(oportunidade.id);
  const controles = useAnimationControls();

  return (
    <button
      type="button"
      className={comTexto ? `btn btn-secondary save-btn-texto${salva ? ' is-salva' : ''}` : `save-btn${salva ? ' is-salva' : ''}`}
      aria-pressed={salva}
      aria-label={comTexto ? undefined : salva ? `Remover ${oportunidade.titulo} dos salvos` : `Salvar ${oportunidade.titulo}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!salva) void controles.start({ scale: [1, 1.25, 1], transition: { duration: DUR.padrao } });
        alternar(oportunidade);
      }}
    >
      <motion.span animate={controles} className="save-btn-icone">
        <Heart size={20} aria-hidden="true" fill={salva ? 'currentColor' : 'none'} />
      </motion.span>
      {comTexto && <span>{salva ? 'Salvo' : 'Salvar'}</span>}
    </button>
  );
}
