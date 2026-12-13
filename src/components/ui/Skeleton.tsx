import { OpenO } from '../brand/OpenO';

/** Esqueleto com a mesma altura do card, para a página não "pular" ao carregar. */
export function CardSkeleton() {
  return (
    <div className="card card-skeleton" aria-hidden="true">
      <div className="card-faixa sk" />
      <div className="card-corpo">
        <div className="sk sk-linha" style={{ width: '45%' }} />
        <div className="sk sk-titulo" />
        <div className="sk sk-linha" style={{ width: '60%' }} />
        <div className="sk sk-linha card-rodape" style={{ width: '40%' }} />
      </div>
    </div>
  );
}

/** Carregamento de página: o "O" aberto se desenha uma vez, com os esqueletos embaixo. */
export function PageSkeleton() {
  return (
    <div className="container page" aria-busy="true" aria-label="Carregando">
      <OpenO size={56} cor="var(--sky)" corPonto="var(--blue)" espessura={3} desenhar className="carregando-o" />
      <div className="card-grid">
        {Array.from({ length: 3 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
