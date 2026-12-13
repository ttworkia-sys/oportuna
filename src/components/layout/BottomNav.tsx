import { CalendarDays, Compass, Heart, House, LayoutDashboard } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAlertas } from '../../app/useAlertas';

const ITENS = [
  { to: '/', nome: 'Início', icone: House, end: true },
  { to: '/explorar', nome: 'Explorar', icone: Compass, end: false },
  { to: '/calendario', nome: 'Calendário', icone: CalendarDays, end: false },
  { to: '/salvos', nome: 'Salvos', icone: Heart, end: false },
  { to: '/painel', nome: 'Painel', icone: LayoutDashboard, end: false },
];

/** Barra fixa no rodapé, só no celular. O ponto no Painel indica prazo próximo nos salvos. */
export function BottomNav() {
  const temAlerta = useAlertas().length > 0;
  return (
    <nav aria-label="Principal" className="bottomnav">
      {ITENS.map(({ to, nome, icone: Icone, end }) => (
        <NavLink key={to} to={to} end={end} className="bottomnav-item">
          <span className="bottomnav-icone">
            <Icone size={22} aria-hidden="true" />
            {to === '/painel' && temAlerta && <span className="ponto-alerta" />}
          </span>
          <span>{nome}</span>
          {to === '/painel' && temAlerta && <span className="sr-only">(há prazos próximos)</span>}
        </NavLink>
      ))}
    </nav>
  );
}
