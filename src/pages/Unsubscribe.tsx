import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { usePageMeta } from '../lib/seo';
import { descadastrar } from '../services/lembretes';
import { temServidor } from '../services/servidor';

/**
 * Página do link "Não quero mais receber avisos por e-mail".
 * Pede um toque para confirmar: assim, programas que abrem links de e-mail
 * sozinhos (antivírus) não desligam os avisos sem a pessoa querer.
 */
export default function Unsubscribe() {
  usePageMeta('Parar avisos por e-mail');
  const [params] = useSearchParams();
  const token = params.get('t') ?? '';
  const [estado, setEstado] = useState<'pergunta' | 'enviando' | 'feito' | 'invalido' | 'erro'>(
    token && temServidor ? 'pergunta' : 'invalido',
  );
  const [erro, setErro] = useState('');

  const confirmar = async () => {
    setEstado('enviando');
    try {
      setEstado((await descadastrar(token)) ? 'feito' : 'invalido');
    } catch (e) {
      setErro((e as Error).message);
      setEstado('erro');
    }
  };

  return (
    <>
      <PageHeader titulo="Avisos por e-mail" />
      <div className="container page descadastro">
        {estado === 'feito' ? (
          <>
            <p>Pronto. Você não vai mais receber avisos de lembretes por e-mail.</p>
            <p className="campo-dica">
              Seus lembretes continuam no Calendário. Para voltar a receber, entre na sua conta e ligue os avisos no{' '}
              <Link to="/perfil">Perfil</Link>.
            </p>
            <Link to="/calendario" className="btn btn-secondary">
              Ir para o Calendário
            </Link>
          </>
        ) : estado === 'invalido' ? (
          <>
            <p>Este link não funciona mais ou está incompleto.</p>
            <p className="campo-dica">
              Para desligar os avisos, entre na sua conta e desligue &quot;Avisos por e-mail&quot; no{' '}
              <Link to="/perfil">Perfil</Link>.
            </p>
          </>
        ) : (
          <>
            <p>Quer parar de receber os avisos dos seus lembretes por e-mail?</p>
            {estado === 'erro' && (
              <p className="alerta-erro" role="alert">
                {erro}
              </p>
            )}
            <div className="acoes-linha">
              <button type="button" className="btn btn-primary" onClick={confirmar} disabled={estado === 'enviando'}>
                {estado === 'enviando' ? 'Desligando…' : 'Parar avisos por e-mail'}
              </button>
              <Link to="/calendario" className="btn btn-secondary">
                Continuar recebendo
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}
