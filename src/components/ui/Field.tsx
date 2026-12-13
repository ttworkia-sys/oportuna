import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
  erro?: string;
  dica?: string;
}

/** Campo de formulário com rótulo, dica e mensagem de erro ligados ao leitor de tela. */
export function Field({ rotulo, erro, dica, type = 'text', ...resto }: Props) {
  const id = useId();
  const [mostrar, setMostrar] = useState(false);
  const senha = type === 'password';
  const descricao = [dica && `${id}-dica`, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined;

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className={`campo-caixa${erro ? ' is-erro' : ''}`}>
        <input
          id={id}
          type={senha && mostrar ? 'text' : type}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao}
          {...resto}
        />
        {senha && (
          <button
            type="button"
            className="icon-btn"
            aria-label={mostrar ? 'Esconder senha' : 'Mostrar senha'}
            onClick={() => setMostrar((m) => !m)}
          >
            {mostrar ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        )}
      </div>
      {dica && (
        <p id={`${id}-dica`} className="campo-dica">
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className="campo-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
