import { Link } from 'react-router-dom';
import { OpenO } from '../components/brand/OpenO';
import { PageHeader } from '../components/layout/PageHeader';
import { SITE } from '../config/site';
import { usePageMeta } from '../lib/seo';

const MISSAO = 'Nenhum estudante deve perder a chance de crescer por falta de informação.';

export default function About() {
  usePageMeta('Sobre', 'Por que a Oportuna existe: reunir oportunidades acadêmicas gratuitas em um só lugar.');
  const contato = SITE.contato;

  return (
    <>
    <PageHeader titulo="Sobre a Oportuna">
      <p className="sobre-lead">
        Um site gratuito que reúne oportunidades acadêmicas para estudantes, sempre com link para a fonte oficial.
      </p>
    </PageHeader>
    <article className="container page sobre">

      <section aria-labelledby="sobre-historia">
        <h2 id="sobre-historia">Nossa história</h2>
        <p>
          A ideia da Oportuna surgiu dentro da escola, da dificuldade de encontrar oportunidades. Foi dessa percepção que
          ela nasceu: um lugar onde o estudante pode descobrir, por conta própria, oportunidades que talvez nunca
          chegassem até ele.
        </p>
      </section>

      <section aria-labelledby="sobre-problema">
        <h2 id="sobre-problema">O problema</h2>
        <p>
          Olimpíadas, bolsas, cursos e intercâmbios existem, mas a informação fica espalhada em muitos sites, cada um com
          seus prazos e regras. A escola nem sempre consegue divulgar tudo, e muitos estudantes esperam que alguém avise.
          Quando a notícia chega, muitas vezes o prazo já passou.
        </p>
      </section>

      <section aria-labelledby="sobre-proposta">
        <h2 id="sobre-proposta">Nossa proposta</h2>
        <ul className="lista">
          <li>Tudo em um só lugar: vestibulares, bolsas, cursos, eventos, competições, intercâmbios e programas educacionais.</li>
          <li>Gratuito para qualquer estudante, seja qual for a escola ou a cidade.</li>
          <li>Organizado por categoria e prazo, para achar o que importa em poucos toques.</li>
          <li>Sempre com link para o site oficial, onde você confere o edital e faz a inscrição.</li>
        </ul>
      </section>

      <section aria-labelledby="sobre-missao">
        <h2 id="sobre-missao">Missão</h2>
        <blockquote className="missao">
          <OpenO size={200} cor="var(--navy-tom)" espessura={2.4} className="motivo-o motivo-o-missao" />
          <p>{MISSAO}</p>
        </blockquote>
      </section>

      <section aria-labelledby="sobre-dados">
        <h2 id="sobre-dados">De onde vêm as informações</h2>
        <p>
          Tudo vem dos sites oficiais. Quando uma data ainda não foi publicada, mostramos "Prazo no edital". Confira sempre
          o edital antes de se inscrever.
        </p>
      </section>

      <section aria-labelledby="sobre-contato">
        <h2 id="sobre-contato">Contato</h2>
        {contato ? (
          <p>
            <a href={contato.includes('@') ? `mailto:${contato}` : contato}>{contato}</a>
          </p>
        ) : (
          <p>Em breve.</p>
        )}
      </section>

      <Link to="/explorar" className="btn btn-primary sobre-acao">
        Explorar oportunidades
      </Link>
    </article>
    </>
  );
}
