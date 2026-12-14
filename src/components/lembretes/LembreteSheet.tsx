import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isoDe } from '../../lib/calendario';
import { hoje } from '../../lib/dates';
import {
  avisosQueJaPassaram,
  CATEGORIAS_LEMBRETE,
  DESCRICAO_MAX,
  OPCOES_AVISO,
  paraDados,
  rascunhoDe,
  rascunhoVazio,
  resumoAvisos,
  validar,
  type ErrosLembrete,
  type Lembrete,
  type Rascunho,
} from '../../lib/lembretes';
import { atualizarLembrete, criarLembrete, excluirLembrete } from '../../services/lembretes';
import { Field } from '../ui/Field';
import { Sheet } from '../ui/Sheet';

interface Props {
  aberto: boolean;
  /** Lembrete a editar; null = novo. */
  lembrete: Lembrete | null;
  /** Data já escolhida (ao tocar num dia do calendário). */
  dataInicial?: string;
  onFechar: () => void;
  onSalvo: (l: Lembrete, novo: boolean) => void;
  onExcluido: (id: string) => void;
}

const ORDEM_CAMPOS = ['titulo', 'data', 'hora', 'descricao', 'link', 'avisos'] as const;

/** Use uma `key` nova a cada abertura: o formulário começa do lembrete (ou do dia) escolhido. */
export function LembreteSheet({ aberto, lembrete, dataInicial, onFechar, onSalvo, onExcluido }: Props) {
  const novo = !lembrete;
  const [r, setR] = useState<Rascunho>(() => (lembrete ? rascunhoDe(lembrete) : rascunhoVazio(dataInicial)));
  const [erros, setErros] = useState<ErrosLembrete>({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const formId = useId();
  const descId = useId();

  const hojeIso = isoDe(hoje());
  const mudar = <K extends keyof Rascunho>(k: K, v: Rascunho[K]) => {
    setR((x) => ({ ...x, [k]: v }));
    if (erros[k as keyof ErrosLembrete]) setErros((e) => ({ ...e, [k]: undefined }));
  };
  const passaram = r.avisosAtivos ? avisosQueJaPassaram(r, hojeIso) : [];

  const salvar = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const e = validar(r, hojeIso, novo, lembrete?.data);
    setErros(e);
    setErroGeral('');
    const primeiro = ORDEM_CAMPOS.find((k) => e[k]);
    if (primeiro) {
      const alvo = ev.currentTarget.querySelector<HTMLElement>(`[name="${primeiro}"]`);
      alvo?.focus();
      return;
    }
    setSalvando(true);
    try {
      const dados = paraDados(r);
      const salvo = lembrete ? await atualizarLembrete(lembrete.id, dados) : await criarLembrete(dados);
      onSalvo(salvo, novo);
    } catch (err) {
      setErroGeral((err as Error).message);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!lembrete) return;
    setSalvando(true);
    try {
      await excluirLembrete(lembrete.id);
      onExcluido(lembrete.id);
    } catch (err) {
      setErroGeral((err as Error).message);
      setConfirmarExclusao(false);
    } finally {
      setSalvando(false);
    }
  };

  const rodape = confirmarExclusao ? (
    <div className="lembrete-confirmar" role="alertdialog" aria-labelledby={`${formId}-pergunta`}>
      <p id={`${formId}-pergunta`}>Excluir este lembrete? Os avisos dele também serão cancelados.</p>
      <div className="acoes-linha">
        <button type="button" className="btn btn-perigo" onClick={excluir} disabled={salvando}>
          {salvando ? 'Excluindo…' : 'Excluir lembrete'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setConfirmarExclusao(false)}>
          Manter
        </button>
      </div>
    </div>
  ) : (
    <div className="lembrete-rodape">
      <button type="submit" form={formId} className="btn btn-primary" disabled={salvando}>
        {salvando ? 'Salvando…' : novo ? 'Salvar lembrete' : 'Salvar alterações'}
      </button>
      {!novo && (
        <button type="button" className="link-btn lembrete-excluir" onClick={() => setConfirmarExclusao(true)}>
          Excluir
        </button>
      )}
    </div>
  );

  return (
    <Sheet aberto={aberto} onFechar={onFechar} titulo={novo ? 'Novo lembrete' : 'Editar lembrete'} rodape={rodape}>
      <form id={formId} className="lembrete-form" onSubmit={salvar} noValidate>
        {erroGeral && (
          <p className="alerta-erro" role="alert">
            {erroGeral}
          </p>
        )}

        <Field
          rotulo="Nome do lembrete"
          name="titulo"
          value={r.titulo}
          maxLength={140}
          placeholder="Ex.: Prova do Enem"
          autoComplete="off"
          onChange={(e) => mudar('titulo', e.target.value)}
          erro={erros.titulo}
        />

        <div className="lembrete-quando">
          <Field rotulo="Data" name="data" type="date" value={r.data} onChange={(e) => mudar('data', e.target.value)} erro={erros.data} />
          <Field
            rotulo="Horário (opcional)"
            name="hora"
            type="time"
            value={r.hora}
            onChange={(e) => mudar('hora', e.target.value)}
            erro={erros.hora}
          />
        </div>

        <fieldset className="grupo">
          <legend>Categoria</legend>
          <div className="interesses">
            {CATEGORIAS_LEMBRETE.map((c) => (
              <label key={c.id} className={`chip chip-check${r.categoria === c.id ? ' is-marcado' : ''}`}>
                <input
                  type="radio"
                  name="categoria"
                  className="sr-only"
                  value={c.id}
                  checked={r.categoria === c.id}
                  onChange={() => mudar('categoria', c.id)}
                />
                {c.nome}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="campo">
          <label htmlFor={descId}>Observação (opcional)</label>
          <div className={`campo-caixa${erros.descricao ? ' is-erro' : ''}`}>
            <textarea
              id={descId}
              name="descricao"
              rows={3}
              maxLength={DESCRICAO_MAX + 50}
              placeholder="Ex.: levar documento com foto"
              value={r.descricao}
              aria-invalid={erros.descricao ? true : undefined}
              aria-describedby={erros.descricao ? `${descId}-erro` : undefined}
              onChange={(e) => mudar('descricao', e.target.value)}
            />
          </div>
          {erros.descricao && (
            <p id={`${descId}-erro`} className="campo-erro">
              {erros.descricao}
            </p>
          )}
        </div>

        <Field
          rotulo="Link (opcional)"
          name="link"
          type="url"
          inputMode="url"
          placeholder="https://"
          autoComplete="url"
          value={r.link}
          onChange={(e) => mudar('link', e.target.value)}
          erro={erros.link}
        />

        <fieldset className="grupo lembrete-avisos">
          <legend>Avisos</legend>
          <label className="interruptor">
            <input
              type="checkbox"
              role="switch"
              checked={r.avisosAtivos}
              onChange={(e) => mudar('avisosAtivos', e.target.checked)}
            />
            Me avisar deste lembrete
          </label>
          {r.avisosAtivos && (
            <>
              <div className="interesses" role="group" aria-label="Quando avisar">
                {OPCOES_AVISO.map((o) => {
                  const marcado = r.avisos.includes(o.dias);
                  return (
                    <label key={o.dias} className={`chip chip-check${marcado ? ' is-marcado' : ''}`}>
                      <input
                        type="checkbox"
                        name="avisos"
                        className="sr-only"
                        checked={marcado}
                        onChange={() =>
                          mudar('avisos', marcado ? r.avisos.filter((d) => d !== o.dias) : [...r.avisos, o.dias])
                        }
                      />
                      {o.nome}
                    </label>
                  );
                })}
              </div>
              {erros.avisos ? (
                <p className="campo-erro">{erros.avisos}</p>
              ) : (
                <p className="campo-dica">
                  Por e-mail (e no celular, se ativar no <Link to="/perfil">Perfil</Link>), às 8h no horário de Brasília.
                  {passaram.length > 0 &&
                    ` ${resumoAvisos(passaram)}: ${passaram.length > 1 ? 'já passaram e não serão enviados' : 'já passou e não será enviado'}.`}
                </p>
              )}
            </>
          )}
        </fieldset>
      </form>
    </Sheet>
  );
}
