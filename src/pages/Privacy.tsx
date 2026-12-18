import { useState } from 'react';
import { useAuth } from '../app/AuthProvider';
import { PageHeader } from '../components/layout/PageHeader';
import { SITE } from '../config/site';
import { usePageMeta } from '../lib/seo';
import { excluirConta } from '../services/auth';
import { temServidor } from '../services/servidor';
import { apagarTudo } from '../services/storage';

const ATUALIZADA_EM = temServidor ? '17/12/2026' : '12/12/2026';

export default function Privacy() {
  usePageMeta('Política de privacidade', 'Que dados a Oportuna guarda, onde ficam e como apagar.');
  const [apagado, setApagado] = useState(false);
  const { usuario } = useAuth();
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState('');

  const excluir = async () => {
    if (!window.confirm('Excluir sua conta, seus lembretes e os avisos programados? Isso não pode ser desfeito.')) return;
    setExcluindo(true);
    setErroExclusao('');
    const r = await excluirConta();
    if (!r.ok) {
      setExcluindo(false);
      setErroExclusao(r.erro ?? 'Não foi possível excluir agora.');
      return;
    }
    apagarTudo();
    window.location.reload();
  };

  const apagar = () => {
    const pergunta = temServidor
      ? 'Apagar seus dados deste navegador? Você sai da conta neste aparelho; o que está guardado na conta continua lá.'
      : 'Apagar sua conta, seus salvos e suas preferências deste navegador? Isso não pode ser desfeito.';
    if (!window.confirm(pergunta)) return;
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
          {temServidor ? (
            <p>
              Quando você entra na conta, sua conta, seus lembretes, seus salvos e seu perfil ficam guardados em um
              servidor: assim eles aparecem em qualquer aparelho e os avisos chegam mesmo com o site fechado. Sem conta,
              tudo fica só no seu navegador. Não vendemos nem compartilhamos dados, não mostramos propaganda e não usamos
              ferramentas de rastreamento.
            </p>
          ) : (
            <p>
              A Oportuna não tem servidor de dados por enquanto. Tudo o que você cria aqui fica guardado só no seu
              navegador, neste aparelho. Não vendemos nem compartilhamos dados, não mostramos propaganda e não usamos
              ferramentas de rastreamento.
            </p>
          )}
        </section>

        {temServidor && (
          <section aria-labelledby="priv-servidor">
            <h2 id="priv-servidor">O que fica guardado no servidor</h2>
            <ul className="lista">
              <li>Sua conta: e-mail e nome. A senha não é guardada; o servidor guarda só um código feito a partir dela.</li>
              <li>
                Seus lembretes: nome, data, horário, categoria, observação, link e quando você quer ser avisado.
              </li>
              <li>As oportunidades que você salva.</li>
              <li>Seu perfil: nome, foto (se enviar), nível de ensino, interesses, cidade e estado.</li>
              <li>Se os avisos por e-mail estão ligados, e quais avisos já foram enviados (para não repetir).</li>
              <li>
                Se você ligar as notificações: o endereço que o seu navegador cria para receber avisos. Ele não tem seu
                nome nem seu e-mail.
              </li>
            </ul>
            <p>
              O servidor é o Supabase, um serviço de banco de dados. As regras do banco deixam cada pessoa ver só os
              próprios dados. Os e-mails de aviso e de confirmação da conta são enviados pelo Brevo, que recebe seu e-mail e o texto do aviso só
              para fazer a entrega. As notificações passam pelo serviço de avisos do seu navegador (Google, Apple ou
              Mozilla), sempre criptografadas.
            </p>
          </section>
        )}

        <section aria-labelledby="priv-dados">
          <h2 id="priv-dados">O que fica guardado no seu navegador</h2>
          <ul className="lista">
            {!temServidor && <li>As oportunidades que você salva.</li>}
            {temServidor ? (
              <li>
                Uma cópia dos seus salvos e do seu perfil, para o site abrir rápido e funcionar sem internet. Sem conta,
                eles ficam só aqui.
              </li>
            ) : (
              <li>
                Se você criar uma conta: nome, e-mail, foto (se enviar), nível de ensino, interesses, cidade e estado. A
                senha não é guardada; guardamos só um código feito a partir dela.
              </li>
            )}
            <li>Suas preferências: modo escuro, avisos de prazo e se você já viu o aviso de cookies.</li>
            {temServidor && (
              <li>Uma cópia da lista de oportunidades encontradas em sites oficiais, para o site abrir mais rápido.</li>
            )}
          </ul>
          <p>
            Esses dados usam o armazenamento local do navegador (localStorage)
            {temServidor ? '.' : ' e não saem do seu aparelho.'}
          </p>
          {temServidor && <p>Quando você entra na conta, o navegador também guarda a sua sessão, para você não precisar entrar de novo.</p>}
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
          {temServidor && (
            <p>
              Os avisos dos seus lembretes chegam por e-mail e, se você ligar, por notificação. Você escolhe quando ser
              avisado em cada lembrete e pode desligar tudo no Perfil ou pelo link no fim de cada e-mail.
            </p>
          )}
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
            use as telas Perfil e Calendário. Para apagar tudo deste navegador, use o botão abaixo.
            {temServidor && ' Para excluir sua conta do servidor, com todos os lembretes, entre na conta e use "Excluir minha conta".'}
          </p>
          <div className="acoes-linha">
            <button type="button" className="btn btn-secondary" onClick={apagar} disabled={apagado}>
              {apagado ? 'Dados apagados' : 'Apagar meus dados deste navegador'}
            </button>
            {temServidor && usuario && (
              <button type="button" className="btn btn-perigo" onClick={excluir} disabled={excluindo}>
                {excluindo ? 'Excluindo…' : 'Excluir minha conta'}
              </button>
            )}
          </div>
          {erroExclusao && (
            <p className="alerta-erro" role="alert">
              {erroExclusao}
            </p>
          )}
        </section>

        <section aria-labelledby="priv-mudancas">
          <h2 id="priv-mudancas">Mudanças nesta política</h2>
          <p>
            {temServidor
              ? 'Se mudarmos o que guardamos ou quem nos ajuda a entregar os avisos, esta página será atualizada antes da mudança.'
              : 'Quando a Oportuna passar a guardar contas em um servidor, esta página será atualizada antes da mudança.'}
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
