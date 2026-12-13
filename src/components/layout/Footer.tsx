import { Link } from 'react-router-dom';
import { SITE } from '../../config/site';
import { LogoMark } from '../brand/LogoMark';
import { OpenO } from '../brand/OpenO';

export function Footer() {
  return (
    <footer className="footer">
      <OpenO size={320} cor="var(--navy-tom)" espessura={2.4} className="motivo-o motivo-o-footer" />
      <div className="container footer-inner">
        <div className="footer-marca">
          <span className="logo">
            <LogoMark size={28} />
            <span>Oportuna</span>
          </span>
          <p>{SITE.lema}</p>
        </div>
        <nav aria-label="Rodapé" className="footer-links">
          <Link to="/sobre">Sobre</Link>
          <Link to="/privacidade">Privacidade</Link>
          {SITE.contato ? (
            <a href={SITE.contato.includes('@') ? `mailto:${SITE.contato}` : SITE.contato}>Contato</a>
          ) : (
            <span className="footer-pendente">Contato em breve</span>
          )}
        </nav>
      </div>
    </footer>
  );
}
