import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { SITE } from '../config/site';
import { usePageMeta } from '../lib/seo';
import { apagarTudo } from '../services/storage';

const ATUALIZADA_EM = '12/12/2026';

export default function Privacy() {
  usePageMeta('Política de privacidade', 'Que dados a Oportuna guarda, onde ficam e como apagar.');
  const [apagado, setApagado] = useState(false);

  const apagar = () => {
    if (!window.confirm('Apagar sua conta, seus salvos e suas preferências deste navegador? Isso não pode ser desfeito.')) return;
    apagarTudo();
    setApagado(true);
    window.setTimeout(() => window.location.reload(), 1200);
  };

  return (
    <>
      <PageHeader titulo="Política de privacidade">
        <p>Atualizada em {ATUALIZADA_EM}.</p>
      </PageHeader>
      <article className="container page sobre">
        <section aria-labelledby="priv-resumo">
          <h2 id="priv-resumo">Resumo</h2>
          <p>
            A Oportuna não tem servidor de dados por enquanto. Tudo o que você cria aqui fica guardado só no seu
            navegador, neste aparelho. Não vendemos nem compartilhamos dados, não mostramos propaganda e não usamos
            ferramentas de rastreamento.
          </p>
        </section>

        <section aria-labelledby="priv-dados">
          <h2 id="priv-dados">O que fica guardado no seu navegador</h2>
          <ul className="lista">
            <li>As oportunidades que você salva.</li>
            <li>
              Se você criar uma conta: nome, e-mail, foto (se enviar), nível de ensino, interesses, cidade e estado. A
              senha não é guardada; guardamos só um código feito a partir dela.
            </li>
            <li>Suas preferências: modo escuro, avisos de prazo e se você já viu o aviso de cookies.</li>
          </ul>
          <p>Esses dados usam o armazenamento local do navegador (localStorage) e não saem do seu aparelho.</p>
        </section>

        <section aria-labelledby="priv-cookies">
          <h2 id="priv-cookies">Cookies</h2>
          <p>
            Não usamos cookies de propaganda, de análise ou de terceiros. O armazenamento local descrito acima é usado só
            para o site funcionar. As fontes de texto são carregadas do próprio site, sem serviços externos.
          </p>
        </section>

        <section aria-labelledby="priv-avisos">
          <h2 id="priv-avisos">Avisos de prazo</h2>
          <p>
            Os avisos do navegador só funcionam se você ligar no Painel e permitir. Você pode desligar a qualquer momento
            no Painel ou nas configurações do navegador. O arquivo de agenda (.ics) é gerado no seu aparelho.
          </p>
        </section>

        <section aria-labelledby="priv-links">
          <h2 id="priv-links">Sites oficiais</h2>
          <p>
            Os botões &quot;Ir para o site oficial&quot; levam a sites de outras instituições. Cada um tem a própria
            política de privacidade.
          </p>
        </section>

        <section aria-labelledby="priv-direitos">
          <h2 id="priv-direitos">Seus direitos</h2>
          <p>
            Pela Lei Geral de Proteção de Dados (LGPD), você pode ver, corrigir e apagar seus dados. Para ver ou corrigir,
            use a tela Perfil. Para apagar tudo deste navegador, use o botão abaixo.
          </p>
          <div>
            <button type="button" className="btn btn-secondary" onClick={apagar} disabled={apagado}>
              {apagado ? 'Dados apagados' : 'Apagar meus dados deste navegador'}
            </button>
          </div>
        </section>

        <section aria-labelledby="priv-mudancas">
          <h2 id="priv-mudancas">Mudanças nesta política</h2>
          <p>
            Quando a Oportuna passar a guardar contas em um servidor, esta página será atualizada antes da mudança.
          </p>
        </section>

        <section aria-labelledby="priv-contato">
          <h2 id="priv-contato">Contato</h2>
          <p>
            Dúvidas sobre privacidade: <a href={`mailto:${SITE.contato}`}>{SITE.contato}</a>
          </p>
        </section>
      </article>
    </>
  );
}
