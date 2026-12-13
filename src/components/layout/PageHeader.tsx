import type { ReactNode } from 'react';
import { OpenO } from '../brand/OpenO';

/** Faixa azul-marinho no topo das telas, com o "O" aberto recortado pela borda. */
export function PageHeader({ titulo, children, className = '' }: { titulo: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`faixa-marinho page-header ${className}`}>
      <OpenO size={360} cor="var(--navy-tom)" espessura={2.4} className="motivo-o motivo-o-header" />
      <div className="container page-header-inner">
        <h1>{titulo}</h1>
        {children}
      </div>
    </div>
  );
}
