import { motion } from 'motion/react';
import { DUR, EASE_OUT } from '../../lib/motion';
import { ARCO } from './OpenO';

/**
 * O "O" aberto: um caminho que se abre, com um ponto marcando o destino.
 * Com `desenhar`, o traço se desenha uma vez (~700ms). Única ousadia visual do site.
 */
export function LogoMark({ size = 32, desenhar = false }: { size?: number; desenhar?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo-mark">
      <rect width="40" height="40" rx="11" fill="var(--navy)" />
      <motion.path
        d={ARCO}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        initial={desenhar ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: DUR.logo, ease: EASE_OUT }}
      />
      <motion.circle
        cx="31"
        cy="11"
        r="3"
        fill="var(--sky)"
        initial={desenhar ? { opacity: 0, scale: 0.4 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: DUR.padrao, ease: EASE_OUT, delay: desenhar ? DUR.logo - 0.1 : 0 }}
        style={{ transformOrigin: '31px 11px' }}
      />
    </svg>
  );
}
