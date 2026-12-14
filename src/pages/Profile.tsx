import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { useSaved } from '../app/SavedProvider';
import { PageHeader } from '../components/layout/PageHeader';
import { AvisosConfig } from '../components/lembretes/AvisosConfig';
import { Avatar } from '../components/ui/Avatar';
import { Field } from '../components/ui/Field';
import { PageSkeleton } from '../components/ui/Skeleton';
import { CATEGORIAS } from '../data/categorias';
import { prepararFoto } from '../lib/foto';
import { usePageMeta } from '../lib/seo';
import { ESTADOS, NIVEIS, type Nivel, type Perfil } from '../services/profile';
import { temServidor } from '../services/servidor';

export default function Profile() {
  usePageMeta('Perfil');
  const { usuario, carregando } = useAuth();
  if (carregando) return <PageSkeleton />;
  if (!usuario) return <PerfilVisitante />;
  return <PerfilForm key={usuario.id} inicial={usuario} />;
}

function PerfilVisitante() {
  return (
    <>
      <PageHeader titulo="Perfil">
        <p>Entre ou crie uma conta para guardar seu nome, seu nível de ensino e seus interesses.</p>
      </PageHeader>
      <div className="container page vazio">
        <div className="acoes-linha">
          <Link to="/entrar" state={{ de: '/perfil' }} className="btn btn-primary">
            Entrar
          </Link>
          <Link to="/criar-conta" state={{ de: '/perfil' }} className="btn btn-secondary">
            Criar conta
          </Link>
        </div>
      </div>
    </>
  );
}

function PerfilForm({ inicial }: { inicial: Perfil }) {
  const { atualizarPerfil, sair } = useAuth();
  const { avisar } = useSaved();
  const navigate = useNavigate();
  const [p, setP] = useState<Perfil>(inicial);
  const [erroNome, setErroNome] = useState('');
  const [erroFoto, setErroFoto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const arquivoRef = useRef<HTMLInputElement>(null);

  const mudar = <K extends keyof Perfil>(chave: K, valor: Perfil[K]) => setP((x) => ({ ...x, [chave]: valor }));

  const escolherFoto = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setErroFoto('');
    try {
      mudar('foto', await prepararFoto(arquivo));
    } catch (e) {
      setErroFoto(e instanceof Error ? e.message : 'Não foi possível ler a imagem.');
    }
    if (arquivoRef.current) arquivoRef.current.value = '';
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!p.nome.trim()) {
      setErroNome('Digite seu nome.');
      (e.currentTarget.elements.namedItem('nome') as HTMLInputElement | null)?.focus();
      return;
    }
    setErroNome('');
    setSalvando(true);
    await atualizarPerfil({ ...p, nome: p.nome.trim(), cidade: p.cidade.trim() });
    setSalvando(false);
    avisar('Perfil salvo');
  };

  return (
    <>
    <PageHeader titulo="Perfil" />
    <div className="container page perfil">
      <form className="perfil-form" onSubmit={onSubmit} noValidate>
        <div className="perfil-foto">
          <Avatar nome={p.nome} foto={p.foto} tamanho={88} />
          <div className="perfil-foto-acoes">
            <label className="btn btn-secondary btn-sm">
              {p.foto ? 'Trocar foto' : 'Escolher foto'}
              <input
                ref={arquivoRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => escolherFoto(e.target.files?.[0])}
              />
            </label>
            {p.foto && (
              <button type="button" className="link-btn" onClick={() => mudar('foto', '')}>
                Remover foto
              </button>
            )}
            {erroFoto && (
              <p className="campo-erro" role="alert">
                {erroFoto}
              </p>
            )}
          </div>
        </div>

        <Field rotulo="Nome" name="nome" autoComplete="name" value={p.nome} onChange={(e) => mudar('nome', e.target.value)} erro={erroNome} />
        <div className="campo">
          <span className="campo-rotulo">E-mail</span>
          <p className="perfil-email">{p.email}</p>
        </div>

        <div className="campo">
          <label htmlFor="perfil-nivel">Nível de ensino</label>
          <div className="campo-caixa">
            <select id="perfil-nivel" value={p.nivel} onChange={(e) => mudar('nivel', e.target.value as Nivel)}>
              <option value="">Escolha</option>
              {NIVEIS.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="grupo">
          <legend>Interesses</legend>
          <div className="interesses">
            {CATEGORIAS.map((c) => {
              const marcado = p.interesses.includes(c.id);
              return (
                <label key={c.id} className={`chip chip-check${marcado ? ' is-marcado' : ''}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={marcado}
                    onChange={() =>
                      mudar('interesses', marcado ? p.interesses.filter((x) => x !== c.id) : [...p.interesses, c.id])
                    }
                  />
                  {c.nome}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="perfil-local">
          <Field rotulo="Cidade" autoComplete="address-level2" value={p.cidade} onChange={(e) => mudar('cidade', e.target.value)} />
          <div className="campo">
            <label htmlFor="perfil-estado">Estado</label>
            <div className="campo-caixa">
              <select id="perfil-estado" value={p.estado} onChange={(e) => mudar('estado', e.target.value)}>
                <option value="">UF</option>
                {ESTADOS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-cheio" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar perfil'}
        </button>
      </form>

      {temServidor && <AvisosConfig userId={inicial.id} />}

      <button
        type="button"
        className="link-btn perfil-sair"
        onClick={async () => {
          await sair();
          navigate('/');
        }}
      >
        Sair da conta
      </button>
    </div>
    </>
  );
}
