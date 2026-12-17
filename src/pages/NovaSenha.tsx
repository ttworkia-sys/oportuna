import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { PageHeader } from '../components/layout/PageHeader';
import { Field } from '../components/ui/Field';
import { usePageMeta } from '../lib/seo';
import { contasReais, pedirNovaSenha, trocarSenha } from '../services/auth';

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MIN = 6;

/**
 * "pedir": Esqueci minha senha (pede o link por e-mail).
 * "trocar": o link do e-mail abre aqui, já com a pessoa conectada, para escolher a senha nova.
 */
export default function NovaSenha({ modo }: { modo: 'pedir' | 'trocar' }) {
  usePageMeta(modo === 'pedir' ? 'Esqueci minha senha' : 'Criar nova senha');
  if (!contasReais) {
    return (
      <>
        <PageHeader titulo="Esqueci minha senha" />
        <div className="container page auth">
          <p>Por enquanto, as contas ficam só neste navegador e não dá para recuperar a senha.</p>
          <Link to="/criar-conta" className="btn btn-primary">
            Criar outra conta
          </Link>
        </div>
      </>
    );
  }
  return modo === 'pedir' ? <Pedir /> : <Trocar />;
}

function Pedir() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [estado, setEstado] = useState<'' | 'enviando' | 'enviado'>('');

  const onSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!EMAIL_OK.test(email.trim())) {
      setErro('Digite um e-mail válido, como nome@exemplo.com.');
      (ev.currentTarget.elements.namedItem('email') as HTMLInputElement | null)?.focus();
      return;
    }
    setErro('');
    setEstado('enviando');
    const r = await pedirNovaSenha(email);
    if (r.ok) setEstado('enviado');
    else {
      setEstado('');
      setErro(r.erro ?? 'Algo deu errado. Tente de novo em instantes.');
    }
  };

  if (estado === 'enviado') {
    return (
      <>
        <PageHeader titulo="Confira seu e-mail" />
        <div className="container page auth">
          <div className="auth-confirmar" role="status">
            <p>
              Se existir uma conta com <strong>{email.trim().toLowerCase()}</strong>, enviamos um link para criar uma
              nova senha.
            </p>
            <p className="campo-dica">
              Abra o link neste mesmo aparelho e navegador. Não chegou em alguns minutos? Confira a caixa de spam.
            </p>
            <Link to="/entrar" className="btn btn-secondary">
              Voltar para Entrar
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader titulo="Esqueci minha senha">
        <p className="auth-nota">Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.</p>
      </PageHeader>
      <div className="container page auth">
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <Field
            rotulo="E-mail"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            erro={erro}
          />
          <button type="submit" className="btn btn-primary btn-cheio" disabled={estado === 'enviando'}>
            {estado === 'enviando' ? 'Enviando…' : 'Enviar link'}
          </button>
        </form>
        <p className="auth-troca">
          Lembrou? <Link to="/entrar">Entrar</Link>
        </p>
      </div>
    </>
  );
}

function Trocar() {
  const { usuario, carregando } = useAuth();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [estado, setEstado] = useState<'' | 'enviando' | 'feito'>('');

  if (carregando) {
    return (
      <>
        <PageHeader titulo="Criar nova senha" />
        <div className="container page auth" aria-busy="true">
          <p>Abrindo…</p>
        </div>
      </>
    );
  }

  if (estado === 'feito') {
    return (
      <>
        <PageHeader titulo="Senha trocada" />
        <div className="container page auth">
          <div className="auth-confirmar" role="status">
            <p>Pronto. Use a senha nova na próxima vez que entrar.</p>
            <Link to="/perfil" className="btn btn-primary">
              Ir para o perfil
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (!usuario) {
    return (
      <>
        <PageHeader titulo="Este link não funciona mais" />
        <div className="container page auth">
          <div className="auth-confirmar">
            <p>O link pode ter vencido ou ter sido aberto em outro aparelho ou navegador.</p>
            <Link to="/esqueci-senha" className="btn btn-primary">
              Pedir um link novo
            </Link>
          </div>
        </div>
      </>
    );
  }

  const onSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (senha.length < SENHA_MIN) {
      setErro(`A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`);
      (ev.currentTarget.elements.namedItem('senha') as HTMLInputElement | null)?.focus();
      return;
    }
    setErro('');
    setEstado('enviando');
    const r = await trocarSenha(senha);
    if (r.ok) setEstado('feito');
    else {
      setEstado('');
      setErro(r.erro ?? 'Algo deu errado. Tente de novo em instantes.');
    }
  };

  return (
    <>
      <PageHeader titulo="Criar nova senha">
        <p className="auth-nota">Conta: {usuario.email}</p>
      </PageHeader>
      <div className="container page auth">
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <Field
            rotulo="Nova senha"
            name="senha"
            type="password"
            autoComplete="new-password"
            dica={`Pelo menos ${SENHA_MIN} caracteres.`}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            erro={erro}
          />
          <button type="submit" className="btn btn-primary btn-cheio" disabled={estado === 'enviando'}>
            {estado === 'enviando' ? 'Salvando…' : 'Salvar nova senha'}
          </button>
        </form>
      </div>
    </>
  );
}
