import { Search, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOportunidades } from '../app/OportunidadesProvider';
import { PageHeader } from '../components/layout/PageHeader';
import { OpenO } from '../components/brand/OpenO';
import { OpportunityCard } from '../components/opportunity/OpportunityCard';
import { Sheet } from '../components/ui/Sheet';
import { CATEGORIAS, type CategoriaId } from '../data/categorias';
import { DUR, EASE_IN, EASE_OUT } from '../lib/motion';
import { usePageMeta } from '../lib/seo';
import {
  aplicarFiltros,
  contarFiltrosPainel,
  ESTADOS,
  FILTROS_VAZIOS,
  lerFiltros,
  ORIGENS,
  paraParams,
  PRAZOS,
  SITUACOES,
  type Filtros,
  type Ordem,
  type Origem,
} from '../lib/url-filters';

const plural = (n: number) => (n === 1 ? '1 oportunidade' : `${n} oportunidades`);
const verResultados = (n: number) => (n === 1 ? 'Ver 1 resultado' : `Ver ${n} resultados`);

export default function Explore() {
  usePageMeta('Explorar', 'Busque e filtre bolsas, olimpíadas, cursos, intercâmbios e outras oportunidades gratuitas.');
  const [params, setParams] = useSearchParams();
  const filtros = useMemo(() => lerFiltros(params), [params]);
  const { oportunidades } = useOportunidades();
  const resultados = useMemo(() => aplicarFiltros(oportunidades, filtros), [oportunidades, filtros]);

  const [painelAberto, setPainelAberto] = useState(false);
  const [rascunho, setRascunho] = useState<Filtros>(filtros);
  const contagemRascunho = useMemo(() => aplicarFiltros(oportunidades, rascunho).length, [oportunidades, rascunho]);
  const buscaRef = useRef<HTMLInputElement>(null);

  const atualizar = useCallback(
    (mudanca: Partial<Filtros>) => setParams(paraParams({ ...filtros, ...mudanca }), { replace: true }),
    [filtros, setParams],
  );

  const abrirPainel = () => {
    setRascunho(filtros);
    setPainelAberto(true);
  };
  const fecharPainel = useCallback(() => setPainelAberto(false), []);
  const aplicarPainel = () => {
    atualizar({ situacao: rascunho.situacao, prazo: rascunho.prazo, uf: rascunho.uf, origem: rascunho.origem });
    setPainelAberto(false);
  };

  const nPainel = contarFiltrosPainel(filtros);
  const temFiltro = Boolean(filtros.q.trim() || filtros.cat || nPainel);

  // Filtros do painel ativos: cada um vira um chip com "x" para remover.
  // (Busca e categoria já aparecem no campo e nos chips de cima.)
  const ativos: { chave: string; nome: string; remover: () => void }[] = [
    ...filtros.situacao.map((s) => ({
      chave: s,
      nome: SITUACOES.find((x) => x.id === s)?.nome ?? s,
      remover: () => atualizar({ situacao: filtros.situacao.filter((x) => x !== s) }),
    })),
    ...(filtros.prazo
      ? [
          {
            chave: 'prazo',
            nome: PRAZOS.find((x) => x.id === filtros.prazo)?.nome ?? '',
            remover: () => atualizar({ prazo: null }),
          },
        ]
      : []),
    ...(filtros.uf
      ? [
          {
            chave: 'uf',
            nome: ESTADOS.find((e) => e.uf === filtros.uf)?.nome ?? filtros.uf,
            remover: () => atualizar({ uf: null }),
          },
        ]
      : []),
    ...(filtros.origem
      ? [
          {
            chave: 'origem',
            nome: ORIGENS.find((x) => x.id === filtros.origem)?.nome ?? '',
            remover: () => atualizar({ origem: null }),
          },
        ]
      : []),
  ];

  const limparTudo = () => {
    setParams(paraParams({ ...FILTROS_VAZIOS, ordem: filtros.ordem }), { replace: true });
    buscaRef.current?.focus();
  };

  const escolherCategoria = (id: CategoriaId | null) => atualizar({ cat: filtros.cat === id ? null : id });

  return (
    <>
      <PageHeader titulo="Explorar">
        <form role="search" className="searchbox" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="explorar-busca" className="sr-only">
            Buscar oportunidades
          </label>
          <div className="searchbox-campo">
            <Search size={20} aria-hidden="true" className="searchbox-lupa" />
            <input
              id="explorar-busca"
              ref={buscaRef}
              type="search"
              autoComplete="off"
              enterKeyHint="search"
              placeholder="Enem, bolsa, olimpíada…"
              value={filtros.q}
              onChange={(e) => atualizar({ q: e.target.value })}
            />
            {filtros.q && (
              <button type="button" className="icon-btn" aria-label="Limpar busca" onClick={() => atualizar({ q: '' })}>
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      </PageHeader>
      <div className="container page explorar">


      <ul className="categorias-chips" aria-label="Categorias">
        <li>
          <button
            type="button"
            className="chip chip-toggle"
            aria-pressed={filtros.cat === null}
            onClick={() => atualizar({ cat: null })}
          >
            Todas
          </button>
        </li>
        {CATEGORIAS.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className="chip chip-toggle"
              aria-pressed={filtros.cat === c.id}
              onClick={() => escolherCategoria(c.id)}
            >
              {c.nome}
            </button>
          </li>
        ))}
      </ul>

      <div className="explorar-barra">
        <button type="button" className="btn btn-secondary btn-sm" onClick={abrirPainel} aria-haspopup="dialog">
          <SlidersHorizontal size={18} aria-hidden="true" />
          Filtros{nPainel > 0 && ` (${nPainel})`}
        </button>
        <p className="contador" aria-live="polite" aria-atomic="true">
          {plural(resultados.length)}
        </p>
        <label className="ordenar">
          <span className="sr-only">Ordenar por</span>
          <select value={filtros.ordem} onChange={(e) => atualizar({ ordem: e.target.value as Ordem })}>
            <option value="prazo">Prazo mais próximo</option>
            <option value="recentes">Mais recentes</option>
            <option value="az">A–Z</option>
          </select>
        </label>
      </div>

      {ativos.length > 0 && (
        <ul className="filtros-ativos" aria-label="Filtros ativos">
          {ativos.map((a) => (
            <li key={a.chave}>
              <button type="button" className="chip chip-ativo" onClick={a.remover} aria-label={`Remover filtro ${a.nome}`}>
                {a.nome}
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
          {ativos.length > 1 && (
            <li>
              <button type="button" className="link-btn" onClick={limparTudo}>
                Limpar tudo
              </button>
            </li>
          )}
        </ul>
      )}

      <h2 className="sr-only">Resultados</h2>
      {resultados.length > 0 ? (
        <motion.ul className="card-grid resultados" layout="position">
          <AnimatePresence mode="popLayout" initial={false}>
            {resultados.map((o) => (
              <motion.li
                key={o.id}
                className="card-celula"
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: DUR.padrao, ease: EASE_OUT } }}
                exit={{ opacity: 0, transition: { duration: DUR.feedback, ease: EASE_IN } }}
                transition={{ layout: { duration: DUR.padrao, ease: EASE_OUT } }}
              >
                <OpportunityCard oportunidade={o} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <div className="vazio">
          <OpenO size={96} cor="var(--sky)" corPonto="var(--blue)" espessura={3} />
          <h2>Nada encontrado</h2>
          <p>{temFiltro ? 'Tente outra palavra ou tire alguns filtros.' : 'Ainda não há oportunidades cadastradas.'}</p>
          {temFiltro && (
            <button type="button" className="btn btn-primary" onClick={limparTudo}>
              Limpar filtros
            </button>
          )}
        </div>
      )}

      <Sheet
        aberto={painelAberto}
        onFechar={fecharPainel}
        titulo="Filtros"
        rodape={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRascunho((r) => ({ ...r, situacao: [], prazo: null, uf: null, origem: null }))}
            >
              Limpar
            </button>
            <button type="button" className="btn btn-primary btn-cheio" onClick={aplicarPainel}>
              {verResultados(contagemRascunho)}
            </button>
          </>
        }
      >
        <fieldset className="grupo">
          <legend>Situação</legend>
          <div className="grupo-opcoes">
            {SITUACOES.map((s) => {
              const marcado = rascunho.situacao.includes(s.id);
              return (
                <label key={s.id} className="opcao">
                  <input
                    type="checkbox"
                    checked={marcado}
                    onChange={() =>
                      setRascunho((r) => ({
                        ...r,
                        situacao: marcado ? r.situacao.filter((x) => x !== s.id) : [...r.situacao, s.id],
                      }))
                    }
                  />
                  <span>{s.nome}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="grupo">
          <legend>Prazo de inscrição</legend>
          <div className="grupo-opcoes">
            <label className="opcao">
              <input
                type="radio"
                name="prazo"
                checked={rascunho.prazo === null}
                onChange={() => setRascunho((r) => ({ ...r, prazo: null }))}
              />
              <span>Qualquer prazo</span>
            </label>
            {PRAZOS.map((p) => (
              <label key={p.id} className="opcao">
                <input
                  type="radio"
                  name="prazo"
                  checked={rascunho.prazo === p.id}
                  onChange={() => setRascunho((r) => ({ ...r, prazo: p.id }))}
                />
                <span>{p.nome}</span>
              </label>
            ))}
          </div>
          <p className="grupo-dica">Mostra só inscrições abertas que terminam nesse período.</p>
        </fieldset>
        <fieldset className="grupo">
          <legend>Estado</legend>
          <label className="campo-caixa">
            <span className="sr-only">Estado</span>
            <select
              value={rascunho.uf ?? ''}
              onChange={(e) => setRascunho((r) => ({ ...r, uf: e.target.value || null }))}
            >
              <option value="">Todo o Brasil</option>
              {ESTADOS.map((e) => (
                <option key={e.uf} value={e.uf}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <p className="grupo-dica">Mostra as do estado e as que valem para todo o Brasil ou são online.</p>
        </fieldset>
        <fieldset className="grupo">
          <legend>Origem</legend>
          <div className="grupo-opcoes">
            <label className="opcao">
              <input
                type="radio"
                name="origem"
                checked={rascunho.origem === null}
                onChange={() => setRascunho((r) => ({ ...r, origem: null }))}
              />
              <span>Todas</span>
            </label>
            {ORIGENS.map((x) => (
              <label key={x.id} className="opcao">
                <input
                  type="radio"
                  name="origem"
                  checked={rascunho.origem === x.id}
                  onChange={() => setRascunho((r) => ({ ...r, origem: x.id as Origem }))}
                />
                <span>{x.nome}</span>
              </label>
            ))}
          </div>
          <p className="grupo-dica">As encontradas em sites oficiais são atualizadas todo dia. Confira sempre o edital.</p>
        </fieldset>
      </Sheet>
      </div>
    </>
  );
}
