import { ArrowLeft, CalendarDays, ExternalLink, MapPin, Share2, Wallet } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useOportunidades } from '../app/OportunidadesProvider';
import { useSaved } from '../app/SavedProvider';
import { OpenO } from '../components/brand/OpenO';
import { OpportunityCard } from '../components/opportunity/OpportunityCard';
import { SaveButton } from '../components/opportunity/SaveButton';
import { Accordion } from '../components/ui/Accordion';
import { PageSkeleton } from '../components/ui/Skeleton';
import { StatusChip } from '../components/ui/StatusChip';
import { getCategoria } from '../data/categorias';
import { getFonte, getOportunidade, type Oportunidade } from '../data/oportunidades';
import { baixarIcs, gerarIcs } from '../lib/calendario';
import { compararPorPrazo, formatarData, getPrazo, getStatus } from '../lib/dates';
import { DUR, EASE_IN, EASE_OUT } from '../lib/motion';
import { usePageMeta } from '../lib/seo';
import NotFound from './NotFound';

/** Texto que aparece quando ainda não temos a lista oficial. */
function ConsulteEdital({ o }: { o: Oportunidade }) {
  return (
    <p>
      Ainda não temos esta lista. Confira no{' '}
      <a href={o.linkOficial} target="_blank" rel="noopener noreferrer">
        site oficial
      </a>
      .
    </p>
  );
}

function BotaoOficial({ o, className = '' }: { o: Oportunidade; className?: string }) {
  return (
    <a href={o.linkOficial} target="_blank" rel="noopener noreferrer" className={`btn btn-primary ${className}`}>
      Ir para o site oficial
      <ExternalLink size={18} aria-hidden="true" />
      <span className="sr-only">(abre em nova aba)</span>
    </a>
  );
}

export default function Detail() {
  const { slug = '' } = useParams();
  const { oportunidades, carregando } = useOportunidades();
  const o = getOportunidade(slug, oportunidades);
  usePageMeta(o ? o.titulo : carregando ? 'Carregando' : 'Oportunidade não encontrada', o?.resumo);
  // As encontradas em sites oficiais chegam do servidor: espera antes de dizer que não existe.
  if (!o) return carregando ? <PageSkeleton /> : <NotFound />;
  return <DetalheConteudo key={o.id} o={o} todas={oportunidades} />;
}

/** De onde veio a oportunidade, com link para a fonte original. */
function LinhaFonte({ o }: { o: Oportunidade }) {
  const fonte = getFonte(o);
  const link = (
    <a href={fonte.url} target="_blank" rel="noopener noreferrer">
      {fonte.nome}
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
  if (fonte.tipo === 'automatica') {
    return (
      <p className="verificado">
        Fonte: {link}
        {fonte.coletadaEm && <> · Encontrada automaticamente em {formatarData(fonte.coletadaEm)}</>}
        {o.verificadoEm && <> · Conferida na fonte em {formatarData(o.verificadoEm)}</>}. Confira prazos e regras no site
        oficial.
      </p>
    );
  }
  return (
    <p className="verificado">
      Fonte: {link}
      {o.verificadoEm && <> · Verificado em {formatarData(o.verificadoEm)}</>}
    </p>
  );
}

function DetalheConteudo({ o, todas }: { o: Oportunidade; todas: Oportunidade[] }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const { avisar } = useSaved();
  const cat = getCategoria(o.categoria);
  const Icone = cat.icone;
  const status = getStatus(o);
  const prazo = getPrazo(o);
  const parecidas = todas.filter((x) => x.categoria === o.categoria && x.id !== o.id)
    .sort((a, b) => compararPorPrazo(a, b))
    .slice(0, 3);

  // Barra fixa do celular: aparece quando o botão principal da página sai da tela.
  const ctaRef = useRef<HTMLDivElement>(null);
  const [ctaFora, setCtaFora] = useState(false);
  useEffect(() => {
    const alvo = ctaRef.current;
    if (!alvo || !('IntersectionObserver' in window)) return;
    // A margem de -64px desconta o topo fixo: atrás dele o botão já não aparece.
    const obs = new IntersectionObserver(
      ([e]) => setCtaFora(!e.isIntersecting && e.boundingClientRect.top < 64),
      { rootMargin: '-64px 0px 0px 0px' },
    );
    obs.observe(alvo);
    return () => obs.disconnect();
  }, []);

  const compartilhar = async () => {
    const dados = { title: o.titulo, text: `${o.titulo}: ${o.instituicao}`, url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(dados);
      } catch {
        /* a pessoa fechou a janela de compartilhar: nada a fazer */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(dados.url);
      avisar('Link copiado');
    } catch {
      avisar('Não foi possível copiar o link');
    }
  };

  const voltar = () => (key === 'default' ? navigate('/explorar') : navigate(-1));

  return (
    <article className="detalhe">
      <div className="faixa-marinho detalhe-hero">
      <OpenO size={420} cor="var(--navy-tom)" espessura={2.4} className="motivo-o motivo-o-header" />
      <div className="container detalhe-hero-inner">
      <button type="button" className="link-voltar" onClick={voltar}>
        <ArrowLeft size={18} aria-hidden="true" />
        Voltar
      </button>

      <header className="detalhe-cabeca">
        <div className="detalhe-meta">
          <Link to={`/explorar?cat=${cat.id}`} className="card-categoria detalhe-categoria">
            <Icone size={16} aria-hidden="true" />
            {cat.nome}
          </Link>
          {status && <StatusChip status={status} />}
        </div>
        <h1>{o.titulo}</h1>
        <p className="detalhe-instituicao">{o.instituicao}</p>
      </header>
      </div>
      </div>

      <div className="container page detalhe-corpo">

      <dl className="fatos">
        <div className="fato">
          <dt>
            <span className="fato-icone">
              <CalendarDays size={22} aria-hidden="true" />
            </span>
            Prazo
          </dt>
          <dd>
            {o.inscricaoInicio && o.inscricaoFim ? (
              <>
                {formatarData(o.inscricaoInicio)} a {formatarData(o.inscricaoFim)}
                <span className={`fato-extra${prazo.urgente ? ' is-urgente' : ''}`}>{prazo.texto}</span>
              </>
            ) : o.inscricaoFim && status !== 'encerrada' ? (
              <>
                Até {formatarData(o.inscricaoFim)}
                <span className={`fato-extra${prazo.urgente ? ' is-urgente' : ''}`}>{prazo.texto}</span>
              </>
            ) : (
              prazo.texto
            )}
            {(o.inscricaoInicio || o.inscricaoFim) && status !== 'encerrada' && (
              <button
                type="button"
                className="link-btn fato-acao"
                onClick={() => baixarIcs(`${o.slug}.ics`, gerarIcs([o]))}
              >
                Adicionar à minha agenda
              </button>
            )}
          </dd>
        </div>
        <div className="fato">
          <dt>
            <span className="fato-icone">
              <MapPin size={22} aria-hidden="true" />
            </span>
            Local
          </dt>
          <dd>
            {o.local}
            {o.modalidade && <span className="fato-extra">{o.modalidade}</span>}
          </dd>
        </div>
        <div className="fato">
          <dt>
            <span className="fato-icone">
              <Wallet size={22} aria-hidden="true" />
            </span>
            Custo
          </dt>
          <dd>{o.custo}</dd>
        </div>
      </dl>

      {o.inscricaoInicio && o.inscricaoFim && <LinhaDoTempo inicio={o.inscricaoInicio} fim={o.inscricaoFim} />}

      <div className="detalhe-acoes" ref={ctaRef}>
        <BotaoOficial o={o} className="btn-grande" />
        <SaveButton oportunidade={o} comTexto />
        <button type="button" className="btn btn-secondary" onClick={compartilhar}>
          <Share2 size={18} aria-hidden="true" />
          Compartilhar
        </button>
      </div>
      <LinhaFonte o={o} />

      <div className="acordeoes">
        <Accordion titulo="Sobre" aberto>
          <p>{o.resumo}</p>
          {o.prazoTrecho && (
            <figure className="trecho-fonte">
              <blockquote>{o.prazoTrecho}</blockquote>
              <figcaption>Trecho da fonte de onde saiu o prazo</figcaption>
            </figure>
          )}
        </Accordion>
        <Accordion titulo="Requisitos">
          {o.requisitos.length ? (
            <ul className="lista">
              {o.requisitos.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : (
            <ConsulteEdital o={o} />
          )}
        </Accordion>
        <Accordion titulo="Documentos necessários">
          {o.documentos.length ? (
            <ul className="lista">
              {o.documentos.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : (
            <ConsulteEdital o={o} />
          )}
        </Accordion>
        <Accordion titulo="Passo a passo">
          {o.passoAPasso.length ? (
            <ol className="lista lista-passos">
              {o.passoAPasso.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          ) : (
            <ConsulteEdital o={o} />
          )}
        </Accordion>
      </div>

      {parecidas.length > 0 && (
        <section className="secao" aria-labelledby="parecidas">
          <h2 id="parecidas" className="secao-titulo">
            Parecidas
          </h2>
          <div className="card-grid">
            {parecidas.map((p) => (
              <div key={p.id} className="card-celula">
                <OpportunityCard oportunidade={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Celular: botão fixo no rodapé quando o da página some da tela */}
      <AnimatePresence>
        {ctaFora && (
          <motion.div
            className="cta-fixo"
            initial={{ y: '100%' }}
            animate={{ y: 0, transition: { duration: DUR.padrao, ease: EASE_OUT } }}
            exit={{ y: '100%', transition: { duration: DUR.feedback, ease: EASE_IN } }}
          >
            <BotaoOficial o={o} className="btn-cheio" />
            <SaveButton oportunidade={o} />
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </article>
  );
}

/** Linha do tempo das inscrições: o traço se desenha uma vez quando entra na tela. */
function LinhaDoTempo({ inicio, fim }: { inicio: string; fim: string }) {
  const entrar = { once: true, amount: 0.8 } as const;
  return (
    <div className="linha-tempo" aria-label={`Inscrições de ${formatarData(inicio)} a ${formatarData(fim)}`} role="img">
      <div className="linha-tempo-trilho" aria-hidden="true">
        <motion.span
          className="linha-tempo-traco"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={entrar}
          transition={{ duration: DUR.max, ease: EASE_OUT }}
        />
        <motion.span
          className="linha-tempo-ponto"
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={entrar}
          transition={{ duration: DUR.padrao, ease: EASE_OUT }}
        />
        <motion.span
          className="linha-tempo-ponto is-fim"
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={entrar}
          transition={{ duration: DUR.padrao, ease: EASE_OUT, delay: DUR.max - 0.1 }}
        />
      </div>
      <div className="linha-tempo-rotulos" aria-hidden="true">
        <span>{formatarData(inicio)}</span>
        <span>{formatarData(fim)}</span>
      </div>
    </div>
  );
}
