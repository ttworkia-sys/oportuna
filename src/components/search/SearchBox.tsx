import { Search } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategoria } from '../../data/categorias';
import { useOportunidades } from '../../app/OportunidadesProvider';
import { DUR } from '../../lib/motion';
import { buscar } from '../../lib/search';

/**
 * Busca com sugestões instantâneas (aceita erro de digitação e falta de acento).
 * Teclado: ↑ ↓ escolhem, Enter abre, Esc fecha.
 */
export function SearchBox({ valorInicial = '', exemplos }: { valorInicial?: string; exemplos?: string[] }) {
  const navigate = useNavigate();
  const id = useId();
  const listaId = `${id}-sugestoes`;
  const [q, setQ] = useState(valorInicial);
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(-1);
  const [focado, setFocado] = useState(false);
  const [exemplo, setExemplo] = useState(0);
  const reduzir = useReducedMotion();
  const { oportunidades } = useOportunidades();

  // Exemplos que se alternam no campo (fade de 200ms). Param ao focar e com "reduzir movimento".
  useEffect(() => {
    if (!exemplos || exemplos.length < 2 || reduzir || focado || q) return;
    const t = window.setInterval(() => setExemplo((i) => (i + 1) % exemplos.length), 3000);
    return () => window.clearInterval(t);
  }, [exemplos, reduzir, focado, q]);

  const sugestoes = useMemo(() => (q.trim() ? buscar(oportunidades, q).slice(0, 5) : []), [q, oportunidades]);
  // última opção: ver todos os resultados da busca
  const total = sugestoes.length + (q.trim() ? 1 : 0);
  const mostrar = aberta && total > 0;

  const irPara = (indice: number) => {
    setAberta(false);
    if (indice >= 0 && indice < sugestoes.length) navigate(`/oportunidade/${sugestoes[indice].slug}`);
    else if (q.trim()) navigate(`/explorar?q=${encodeURIComponent(q.trim())}`);
    else navigate('/explorar');
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    irPara(mostrar ? ativa : -1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && total > 0) {
      e.preventDefault();
      setAberta(true);
      setAtiva((a) => (a + 1) % total);
    } else if (e.key === 'ArrowUp' && total > 0) {
      e.preventDefault();
      setAberta(true);
      setAtiva((a) => (a <= 0 ? total - 1 : a - 1));
    } else if (e.key === 'Escape') {
      setAberta(false);
      setAtiva(-1);
    }
  };

  return (
    <form role="search" className="searchbox" onSubmit={onSubmit}>
      <label htmlFor={`${id}-campo`} className="sr-only">
        Buscar oportunidades
      </label>
      <div className="searchbox-campo">
        <Search size={20} aria-hidden="true" className="searchbox-lupa" />
        <input
          id={`${id}-campo`}
          type="search"
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={mostrar && ativa >= 0 ? `${id}-op-${ativa}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          placeholder={exemplos ? '' : 'Enem, bolsa, olimpíada…'}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setAberta(true);
            setAtiva(-1);
          }}
          onFocus={() => {
            setAberta(true);
            setFocado(true);
          }}
          onBlur={() => {
            setAberta(false);
            setFocado(false);
          }}
          onKeyDown={onKeyDown}
        />
        {exemplos && !q && (
          <span className="searchbox-exemplo" aria-hidden="true">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={exemplo}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DUR.padrao / 2 }}
              >
                Ex.: {exemplos[exemplo]}
              </motion.span>
            </AnimatePresence>
          </span>
        )}
        <button type="submit" className="btn btn-primary searchbox-btn">
          Buscar
        </button>
      </div>
      <ul id={listaId} role="listbox" aria-label="Sugestões" className="searchbox-lista" hidden={!mostrar}>
        {sugestoes.map((o, i) => (
          <li
            key={o.id}
            id={`${id}-op-${i}`}
            role="option"
            aria-selected={ativa === i}
            className="searchbox-opcao"
            // mousedown em vez de click: acontece antes do campo perder o foco
            onMouseDown={(e) => {
              e.preventDefault();
              irPara(i);
            }}
          >
            <span className="searchbox-opcao-titulo">{o.titulo}</span>
            <span className="searchbox-opcao-meta">{getCategoria(o.categoria).nome}</span>
          </li>
        ))}
        {q.trim() && (
          <li
            id={`${id}-op-${sugestoes.length}`}
            role="option"
            aria-selected={ativa === sugestoes.length}
            className="searchbox-opcao searchbox-opcao-todos"
            onMouseDown={(e) => {
              e.preventDefault();
              irPara(-1);
            }}
          >
            Ver resultados para “{q.trim()}”
          </li>
        )}
      </ul>
    </form>
  );
}
