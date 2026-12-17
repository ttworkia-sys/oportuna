import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { PageHeader } from '../components/layout/PageHeader';
import { Field } from '../components/ui/Field';
import { usePageMeta } from '../lib/seo';
import { contasReais, reenviarConfirmacao } from '../services/auth';

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MIN = 6;

type Erros = Partial<Record<'nome' | 'email' | 'senha' | 'geral', string>>;

/** Entrar e Criar conta usam a mesma tela, com campos um pouco diferentes. */
export default function Auth({ modo }: { modo: 'entrar' | 'criar' }) {
  const criar = modo === 'criar';
  usePageMeta(criar ? 'Criar conta' : 'Entrar');
  const { usuario, carregando, entrar, criarConta } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { de?: string } | null)?.de ?? '/perfil';

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [enviando, setEnviando] = useState(false);
  /** E-mail que precisa ser confirmado (depois de criar a conta ou ao tentar entrar). */
  const [aConfirmar, setAConfirmar] = useState('');
  const [reenvio, setReenvio] = useState<'' | 'enviando' | 'enviado' | string>('');

  if (!carregando && usuario && !enviando) return <Navigate to={destino} replace />;

  const validar = (): Erros => {
    const e: Erros = {};
    if (criar && !nome.trim()) e.nome = 'Digite seu nome.';
    if (!EMAIL_OK.test(email.trim())) e.email = 'Digite um e-mail válido, como nome@exemplo.com.';
    if (criar ? senha.length < SENHA_MIN : !senha) {
      e.senha = criar ? `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.` : 'Digite sua senha.';
    }
    return e;
  };

  const onSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    if (Object.keys(e).length) {
      // Leva o foco ao primeiro campo com problema.
      const primeiro = (['nome', 'email', 'senha'] as const).find((k) => e[k]);
      if (primeiro) (ev.currentTarget.elements.namedItem(primeiro) as HTMLInputElement | null)?.focus();
      return;
    }
    setEnviando(true);
    const r = criar ? await criarConta(nome, email, senha) : await entrar(email, senha);
    if (r.ok === true) {
      navigate(destino, { replace: true });
    } else if (r.ok === 'confirmar') {
      setEnviando(false);
      setAConfirmar(r.email);
    } else {
      setEnviando(false);
      setErros({ geral: r.erro });
      if (r.naoConfirmado) setAConfirmar(email.trim().toLowerCase());
    }
  };

  const reenviar = async () => {
    setReenvio('enviando');
    const r = await reenviarConfirmacao(aConfirmar);
    setReenvio(r.ok ? 'enviado' : (r.erro ?? 'Não foi possível reenviar.'));
  };

  const blocoReenvio = (
    <div className="auth-reenvio">
      <button type="button" className="btn btn-secondary" onClick={reenviar} disabled={reenvio === 'enviando'}>
        {reenvio === 'enviando' ? 'Enviando…' : 'Enviar o link de novo'}
      </button>
      <p className="campo-dica" role="status">
        {reenvio === 'enviado'
          ? `Enviamos de novo para ${aConfirmar}. Confira também a caixa de spam.`
          : reenvio && reenvio !== 'enviando'
            ? reenvio
            : ''}
      </p>
    </div>
  );

  if (criar && aConfirmar) {
    return (
      <>
        <PageHeader titulo="Confirme seu e-mail">
          <p>Falta só um passo para usar sua conta.</p>
        </PageHeader>
        <div className="container page auth">
          <div className="auth-confirmar">
            <p>
              Enviamos um link para <strong>{aConfirmar}</strong>. Abra o e-mail da Oportuna e toque em
              &quot;Confirmar meu e-mail&quot;. Depois é só entrar.
            </p>
            <p className="campo-dica">Não chegou em alguns minutos? Confira a caixa de spam ou envie de novo.</p>
            {blocoReenvio}
            <Link to="/entrar" state={location.state} className="btn btn-primary">
              Ir para Entrar
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
    <PageHeader titulo={criar ? 'Criar conta' : 'Entrar'}>
      <p className="auth-nota">
        {criar
          ? 'Com uma conta, seus salvos e seu perfil ficam juntos.'
          : 'Entre para ver seu perfil, seus salvos e seus lembretes.'}
        {!contasReais && ' Por enquanto, a conta fica guardada só neste navegador.'}
      </p>
    </PageHeader>
    <div className="container page auth">

      <form className="auth-form" onSubmit={onSubmit} noValidate>
        {erros.geral && (
          <p className="alerta-erro" role="alert">
            {erros.geral}
          </p>
        )}
        {!criar && aConfirmar && blocoReenvio}
        {criar && (
          <Field
            rotulo="Nome"
            name="nome"
            autoComplete="name"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            erro={erros.nome}
          />
        )}
        <Field
          rotulo="E-mail"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={erros.email}
        />
        <Field
          rotulo="Senha"
          name="senha"
          type="password"
          autoComplete={criar ? 'new-password' : 'current-password'}
          dica={criar ? `Pelo menos ${SENHA_MIN} caracteres.` : undefined}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          erro={erros.senha}
        />
        {!criar && contasReais && (
          <Link to="/esqueci-senha" className="auth-esqueci">
            Esqueci minha senha
          </Link>
        )}
        <button type="submit" className="btn btn-primary btn-cheio" disabled={enviando}>
          {enviando ? (criar ? 'Criando conta…' : 'Entrando…') : criar ? 'Criar conta' : 'Entrar'}
        </button>
      </form>

      <p className="auth-troca">
        {criar ? 'Já tem conta? ' : 'Não tem conta? '}
        <Link to={criar ? '/entrar' : '/criar-conta'} state={location.state}>
          {criar ? 'Entrar' : 'Criar conta'}
        </Link>
      </p>
    </div>
    </>
  );
}
