import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { getCategoria } from '../../data/categorias';
import type { Oportunidade } from '../../data/oportunidades';
import { getFracaoRestante, getPrazo, getStatus, monograma } from '../../lib/dates';
import { StatusChip } from '../ui/StatusChip';
import { SaveButton } from './SaveButton';

/**
 * Card de oportunidade. Todos têm a mesma altura e o card inteiro é clicável.
 * Faixa no tom da categoria, com ícone grande e monograma da instituição (iniciais, sem logos).
 */
export function OpportunityCard({ oportunidade: o }: { oportunidade: Oportunidade }) {
  const cat = getCategoria(o.categoria);
  const Icone = cat.icone;
  const status = getStatus(o);
  const prazo = getPrazo(o);
  const fracao = getFracaoRestante(o);
  const estilo = { '--tom': cat.tom, '--tinta': cat.tinta } as CSSProperties;

  return (
    <article className="card" style={estilo}>
      <div className="card-faixa" aria-hidden="true">
        <Icone size={32} strokeWidth={1.75} />
        <span className="monograma">{monograma(o.instituicao)}</span>
      </div>
      <div className="card-corpo">
        <div className="card-topo">
          <span className="card-categoria">{cat.nome}</span>
          {status && <StatusChip status={status} />}
        </div>
        <h3 className="card-titulo">
          <Link to={`/oportunidade/${o.slug}`} className="card-link">
            {o.titulo}
          </Link>
        </h3>
        <p className="card-instituicao">{o.instituicao}</p>
        <div className="card-rodape">
          <div className="card-prazo-bloco">
            {fracao !== null && (
              <span className={`prazo-barra${prazo.urgente ? ' is-urgente' : ''}`} aria-hidden="true">
                <span style={{ transform: `scaleX(${fracao})` }} />
              </span>
            )}
            <span className={`card-prazo${prazo.urgente ? ' is-urgente' : ''}`}>{prazo.texto}</span>
          </div>
          <SaveButton oportunidade={o} />
        </div>
      </div>
    </article>
  );
}
