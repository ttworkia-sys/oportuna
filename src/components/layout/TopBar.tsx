import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { LogoMark } from '../brand/LogoMark';
import { Avatar } from '../ui/Avatar';
import { ThemeToggle } from '../ui/ThemeToggle';

const LINKS = [
  { to: '/', nome: 'Início', end: true },
  { to: '/explorar', nome: 'Explorar', end: false },
  { to: '/calendario', nome: 'Calendário', end: false },
  { to: '/salvos', nome: 'Salvos', end: false },
  { to: '/painel', nome: 'Painel', end: false },
];

export function TopBar({ desenharLogo }: { desenharLogo: boolean }) {
  const { usuario } = useAuth();
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const onScroll = () => setRolou(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header className={`topbar${rolou ? ' is-rolou' : ''}`}>
      <div className="container topbar-inner">
        <Link to="/" className="logo" aria-label="Oportuna, página inicial">
          <LogoMark desenhar={desenharLogo} />
          <span>Oportuna</span>
        </Link>
        <nav aria-label="Principal" className="topbar-nav">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="topbar-link">
              {l.nome}
            </NavLink>
          ))}
        </nav>
        <ThemeToggle />
        {usuario ? (
          <NavLink to="/perfil" className="topbar-entrar topbar-perfil" aria-label="Seu perfil">
            <Avatar nome={usuario.nome || usuario.email} foto={usuario.foto} tamanho={36} />
          </NavLink>
        ) : (
          <Link to="/entrar" className="btn btn-primary btn-sm topbar-entrar">
            Entrar
          </Link>
        )}
      </div>
    </header>
  );
}
