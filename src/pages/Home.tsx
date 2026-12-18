import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { OpenO } from '../components/brand/OpenO';
import { OpportunityCard } from '../components/opportunity/OpportunityCard';
import { SearchBox } from '../components/search/SearchBox';
import { SITE } from '../config/site';
import { CATEGORIAS } from '../data/categorias';
import { useOportunidades } from '../app/OportunidadesProvider';
import { compararPorPrazo, getStatus } from '../lib/dates';
import { subir, useUmaVezPorSessao } from '../lib/motion';
import { usePageMeta } from '../lib/seo';

const ATALHOS = [
  { nome: 'Enem', to: '/explorar?q=enem' },
  { nome: 'Bolsas', to: '/explorar?cat=bolsas' },
  { nome: 'Olimpíadas', to: '/explorar?q=olimpiada' },
  { nome: 'Intercâmbio', to: '/explorar?cat=intercambios' },
];

const EXEMPLOS = ['Enem', 'bolsa de mestrado', 'olimpíada de matemática'];

/** Entrada: itens sobem 12px com fade, um a cada 50ms. */
const sequencia = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };

export default function Home() {
  usePageMeta(null);
  const entrada = useUmaVezPorSessao('home');
  const inicial = entrada ? 'hidden' : false;

  const { oportunidades } = useOportunidades();
  const ordenadas = [...oportunidades].sort((a, b) => compararPorPrazo(a, b));
  const abertas = ordenadas.filter((o) => getStatus(o) === 'aberta');
  const temAbertas = abertas.length > 0;
  const cards = (temAbertas ? abertas : ordenadas).slice(0, 6);

  return (
    <motion.div initial={inicial} animate="show" variants={sequencia}>
      <section className="hero faixa-marinho" aria-labelledby="home-titulo">
        {/* O "O" aberto grande, recortado pela borda. Desenha uma vez na entrada e fica parado. */}
        <OpenO size={640} cor="var(--navy-tom)" espessura={2.2} desenhar={entrada} className="motivo-o motivo-o-hero" />
        <div className="container hero-inner">
          {/* O título fica parado desde o primeiro quadro (é o maior elemento da tela). */}
          <h1 id="home-titulo">{SITE.lema}</h1>
          <p className="hero-linha">{SITE.descricao}</p>
          <motion.div variants={subir}>
            <SearchBox exemplos={EXEMPLOS} />
          </motion.div>
          <motion.ul variants={subir} className="atalhos" aria-label="Buscas rápidas">
            {ATALHOS.map((a) => (
              <li key={a.nome}>
                <Link to={a.to} className="chip chip-escuro">
                  {a.nome}
                </Link>
              </li>
            ))}
          </motion.ul>
        </div>
      </section>

      <section className="secao faixa-branca" aria-labelledby="home-categorias">
        <div className="container">
          <h2 id="home-categorias" className="secao-titulo">
            Categorias
          </h2>
          <motion.ul variants={subir} className="blocos-categoria">
            {CATEGORIAS.map(({ id, nome, icone: Icone, tom, tinta }) => (
              <li key={id}>
                <Link
                  to={`/explorar?cat=${id}`}
                  className="bloco-categoria"
                  style={{ '--tom': tom, '--tinta': tinta } as CSSProperties}
                >
                  <span className="bloco-fundo">
                    <OpenO size={150} cor="currentColor" espessura={2.6} className="bloco-motivo" />
                  </span>
                  <span className="bloco-icone">
                    <Icone size={30} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="bloco-nome">{nome}</span>
                </Link>
              </li>
            ))}
          </motion.ul>
        </div>
      </section>

      <section className="secao faixa-gelo" aria-labelledby="home-abertas">
        <div className="container">
          <div className="secao-cabeca">
            <h2 id="home-abertas" className="secao-titulo">
              Abertas agora
            </h2>
            <Link to="/explorar" className="link-forte">
              Ver todas
            </Link>
          </div>
          {!temAbertas && (
            <p className="aviso">
              Nenhuma inscrição aberta confirmada no momento. Estas são as oportunidades que acompanhamos.
            </p>
          )}
        </div>
        {/* Celular: carrossel com encaixe, mostrando um pedaço do próximo card. Computador: grade. */}
        <ul className="carrossel" aria-label="Oportunidades">
          {cards.map((o) => (
            <motion.li key={o.id} variants={subir} className="card-celula">
              <OpportunityCard oportunidade={o} />
            </motion.li>
          ))}
        </ul>
      </section>
    </motion.div>
  );
}
