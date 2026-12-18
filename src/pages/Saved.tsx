import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useOportunidades } from '../app/OportunidadesProvider';
import { useSaved } from '../app/SavedProvider';
import { OpenO } from '../components/brand/OpenO';
import { PageHeader } from '../components/layout/PageHeader';
import { OpportunityCard } from '../components/opportunity/OpportunityCard';
import { CATEGORIAS } from '../data/categorias';
import { DUR, EASE_IN, EASE_OUT } from '../lib/motion';
import { usePageMeta } from '../lib/seo';

export default function Saved() {
  usePageMeta('Salvos', 'As oportunidades que você salvou, separadas por categoria.');
  const { salvos } = useSaved();
  const { oportunidades } = useOportunidades();
  // Mantém a ordem em que foram salvas (a mais recente primeiro).
  const itens = salvos
    .map((id) => oportunidades.find((o) => o.id === id))
    .filter((o) => o !== undefined);
  const grupos = CATEGORIAS.map((c) => ({ ...c, itens: itens.filter((o) => o.categoria === c.id) })).filter(
    (g) => g.itens.length > 0,
  );

  if (itens.length === 0) {
    return (
      <>
        <PageHeader titulo="Salvos" />
        <div className="container page vazio">
          <OpenO size={96} cor="var(--sky)" corPonto="var(--blue)" espessura={3} />
          <h2>Nada salvo ainda</h2>
          <p>Toque no coração de uma oportunidade para guardar aqui.</p>
          <Link to="/explorar" className="btn btn-primary">
            Explorar oportunidades
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
    <PageHeader titulo="Salvos">
      <p className="salvos-nota">
        {itens.length === 1 ? '1 oportunidade salva' : `${itens.length} oportunidades salvas`} neste navegador.
      </p>
    </PageHeader>
    <div className="container page salvos">
      <AnimatePresence initial={false}>
        {grupos.map(({ id, nome, icone: Icone, itens: lista }) => (
          <motion.section
            key={id}
            className="salvos-grupo"
            aria-labelledby={`grupo-${id}`}
            layout="position"
            exit={{ opacity: 0, transition: { duration: DUR.feedback, ease: EASE_IN } }}
            transition={{ layout: { duration: DUR.padrao, ease: EASE_OUT } }}
          >
            <h2 id={`grupo-${id}`} className="salvos-grupo-titulo">
              <Icone size={20} aria-hidden="true" />
              {nome}
            </h2>
            <ul className="card-grid">
              <AnimatePresence initial={false} mode="popLayout">
                {lista.map((o) => (
                  <motion.li
                    key={o.id}
                    className="card-celula"
                    layout
                    exit={{ opacity: 0, transition: { duration: DUR.feedback, ease: EASE_IN } }}
                    transition={{ layout: { duration: DUR.padrao, ease: EASE_OUT } }}
                  >
                    <OpportunityCard oportunidade={o} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.section>
        ))}
      </AnimatePresence>
    </div>
    </>
  );
}
