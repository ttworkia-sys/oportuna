import { BellRing, CalendarDays, Heart, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { useOportunidades } from '../app/OportunidadesProvider';
import { useSaved } from '../app/SavedProvider';
import { notificacoesSuportadas, useAlertas } from '../app/useAlertas';
import { PageHeader } from '../components/layout/PageHeader';
import { OpportunityCard } from '../components/opportunity/OpportunityCard';
import { textoAlerta } from '../lib/alertas';
import { baixarIcs, gerarIcs } from '../lib/calendario';
import { formatarData } from '../lib/dates';
import { recomendar, temSinais } from '../lib/recomendacoes';
import { usePageMeta } from '../lib/seo';
import { gravarAlertas, lerAlertas } from '../services/preferencias';

export default function Dashboard() {
  usePageMeta('Painel', 'Seus prazos, suas recomendações e seus salvos em um só lugar.');
  const { usuario, dono } = useAuth();
  const { salvos, avisar } = useSaved();
  const alertas = useAlertas();
  const { oportunidades } = useOportunidades();
  const sinais = { interesses: usuario?.interesses ?? [], nivel: usuario?.nivel ?? '', salvos };
  const recomendadas = recomendar(oportunidades, sinais);
  const personalizado = temSinais(sinais);
  const salvasComData = oportunidades.filter((o) => salvos.includes(o.id) && (o.inscricaoInicio || o.inscricaoFim));
  const primeiroNome = usuario?.nome.trim().split(/\s+/)[0];

  return (
    <>
      <PageHeader titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Seu painel'}>
        <p>
          {salvos.length === 1 ? '1 oportunidade salva' : `${salvos.length} oportunidades salvas`}
          {alertas.length > 0 && ` · ${alertas.length === 1 ? '1 prazo próximo' : `${alertas.length} prazos próximos`}`}
        </p>
      </PageHeader>

      <div className="container page painel">
        <section className="painel-secao" aria-labelledby="painel-alertas">
          <div className="secao-cabeca">
            <h2 id="painel-alertas" className="secao-titulo">
              Alertas de prazo
            </h2>
          </div>
          {alertas.length > 0 ? (
            <ul className="alertas">
              {alertas.map((a) => (
                <li key={`${a.o.id}-${a.tipo}`} className={`alerta${a.urgente ? ' is-urgente' : ''}`}>
                  <BellRing size={20} aria-hidden="true" className="alerta-icone" />
                  <div>
                    <Link to={`/oportunidade/${a.o.slug}`} className="alerta-titulo">
                      {a.o.titulo}
                    </Link>
                    <p>
                      {textoAlerta(a)} ({formatarData(a.data)})
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="aviso">
              {salvos.length
                ? 'Nenhum prazo nos próximos 30 dias nas oportunidades que você salvou.'
                : 'Salve oportunidades para ver aqui os prazos que estão chegando.'}
            </p>
          )}
          <AvisosNavegador dono={dono} avisar={avisar} />
          {salvasComData.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary painel-agenda"
              onClick={() => baixarIcs('oportuna-salvos.ics', gerarIcs(salvasComData))}
            >
              <CalendarDays size={18} aria-hidden="true" />
              Adicionar prazos dos salvos à agenda
            </button>
          )}
        </section>

        <section className="painel-secao" aria-labelledby="painel-recomendadas">
          <div className="secao-cabeca">
            <h2 id="painel-recomendadas" className="secao-titulo">
              {personalizado ? 'Recomendadas para você' : 'Para começar'}
            </h2>
            <Link to="/explorar" className="link-forte">
              Ver todas
            </Link>
          </div>
          {!personalizado && (
            <p className="aviso">
              {usuario
                ? 'Escolha seu nível de ensino e seus interesses no perfil para receber recomendações.'
                : 'Entre e escolha seus interesses, ou salve oportunidades, para receber recomendações.'}
            </p>
          )}
          <ul className="card-grid">
            {recomendadas.map((o) => (
              <li key={o.id}>
                <OpportunityCard oportunidade={o} />
              </li>
            ))}
          </ul>
        </section>

        <nav className="painel-atalhos" aria-label="Atalhos do painel">
          <Link to="/salvos" className="atalho">
            <Heart size={22} aria-hidden="true" />
            Salvos
          </Link>
          <Link to="/calendario" className="atalho">
            <CalendarDays size={22} aria-hidden="true" />
            Calendário
          </Link>
          <Link to={usuario ? '/perfil' : '/entrar'} state={usuario ? undefined : { de: '/painel' }} className="atalho">
            <UserRound size={22} aria-hidden="true" />
            {usuario ? 'Editar perfil' : 'Entrar'}
          </Link>
        </nav>
      </div>
    </>
  );
}

/** Liga e desliga os avisos do navegador para prazos urgentes dos salvos. */
function AvisosNavegador({ dono, avisar }: { dono: string; avisar: (t: string) => void }) {
  const suportado = notificacoesSuportadas();
  const [ativo, setAtivo] = useState(() => suportado && lerAlertas(dono).ativo && Notification.permission === 'granted');
  if (!suportado) return null;

  const alternar = async () => {
    const pref = lerAlertas(dono);
    if (ativo) {
      gravarAlertas(dono, { ...pref, ativo: false });
      setAtivo(false);
      return;
    }
    const permissao = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permissao !== 'granted') {
      avisar('O navegador bloqueou os avisos. Libere nas configurações do site.');
      return;
    }
    gravarAlertas(dono, { ...pref, ativo: true });
    setAtivo(true);
    avisar('Avisos ligados');
  };

  return (
    <div className="painel-avisos">
      <label className="interruptor">
        <input type="checkbox" role="switch" checked={ativo} onChange={alternar} />
        <span>Avisar no navegador quando faltar 7 dias ou menos</span>
      </label>
      <p className="painel-nota">Os avisos aparecem quando você abre a Oportuna.</p>
    </div>
  );
}
