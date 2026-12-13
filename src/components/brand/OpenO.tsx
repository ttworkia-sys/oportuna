import { motion } from 'motion/react';
import { DUR, EASE_OUT } from '../../lib/motion';

/** Desenho do "O" aberto: o caminho que se abre, com o ponto de destino. */
export const ARCO = 'M30.5 20A10.5 10.5 0 1 1 25.8 11.3';

interface Props {
  size: number;
  cor?: string;
  corPonto?: string;
  espessura?: number;
  /** Desenha o traço uma vez ao aparecer (~700ms). */
  desenhar?: boolean;
  className?: string;
}

/** O "O" aberto em linha, usado como motivo da marca (hero, rodapé, estados vazios, 404). */
export function OpenO({ size, cor = 'var(--sky)', corPonto, espessura = 2, desenhar = false, className }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d={ARCO}
        fill="none"
        stroke={cor}
        strokeWidth={espessura}
        strokeLinecap="round"
        initial={desenhar ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: DUR.logo, ease: EASE_OUT }}
      />
      <motion.circle
        cx="31"
        cy="11"
        r={espessura * 0.9}
        fill={corPonto ?? cor}
        initial={desenhar ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: DUR.padrao, delay: desenhar ? DUR.logo - 0.1 : 0 }}
      />
    </svg>
  );
}
