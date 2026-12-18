import { Bell, ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { useOportunidades } from '../app/OportunidadesProvider';
import { useSaved } from '../app/SavedProvider';
import { LembreteSheet } from '../components/lembretes/LembreteSheet';
import { PageHeader } from '../components/layout/PageHeader';
import {
  baixarIcs,
  chaveMes,
  gerarIcs,
  getDatas,
  isoDe,
  NOMES_MESES,
  nomeDoMes,
  semanasDoMes,
  type DataMarcada,
} from '../lib/calendario';
import { formatarData, hoje } from '../lib/dates';
import { horaCurta, nomeCategoria, resumoAvisos, type Lembrete } from '../lib/lembretes';
import { usePageMeta } from '../lib/seo';
import { listarLembretes } from '../services/lembretes';
import { temServidor } from '../services/servidor';

const DIAS_SEMANA = [
  ['D', 'Domingo'],
  ['S', 'Segunda'],
  ['T', 'Terça'],
  ['Q', 'Quarta'],
  ['Q', 'Quinta'],
  ['S', 'Sexta'],
  ['S', 'Sábado'],
];

function lerMes(valor: string | null): { ano: number; mes: number } {
  const m = valor?.match(/^(\d{4})-(\d{2})$/);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return { ano: Number(m[1]), mes: Number(m[2]) - 1 };
  const h = hoje();
  return { ano: h.getFullYear(), mes: h.getMonth() };
}

type Item = { tipo: 'oficial'; d: DataMarcada } | { tipo: 'pessoal'; l: Lembrete };
const dataDo = (i: Item) => (i.tipo === 'oficial' ? i.d.data : i.l.data);

const contar = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

export default function Calendar() {
  usePageMeta('Calendário', 'Datas de abertura e encerramento das inscrições, mês a mês, e os seus lembretes.');
  const [params, setParams] = useSearchParams();
  const { salvos, avisar } = useSaved();
  const { oportunidades } = useOportunidades();
  const { usuario, carregando: carregandoConta } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const soSalvos = params.get('salvos') === '1';
  const { ano, mes } = lerMes(params.get('mes'));
  const chave = chaveMes(ano, mes);
  const hojeIso = isoDe(hoje());

  /* ---------- Lembretes pessoais ---------- */
  const comLembretes = temServidor;
  // Os lembretes ficam marcados com o dono: ao trocar de conta, os da anterior somem na hora.
  const [lembretes, setLembretes] = useState<{ dono: string; itens: Lembrete[] }>({ dono: '', itens: [] });
  const [estado, setEstado] = useState<'pronto' | 'carregando' | 'erro'>('carregando');
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [painel, setPainel] = useState<{ aberto: boolean; lembrete: Lembrete | null; data?: string; vez: number }>({
    aberto: false,
    lembrete: null,
    vez: 0,
  });

  const usuarioId = usuario?.id ?? '';
  useEffect(() => {
    if (!comLembretes || !usuarioId) return;
    let ativo = true;
    listarLembretes()
      .then((itens) => {
        if (!ativo) return;
        setLembretes({ dono: usuarioId, itens });
        setEstado('pronto');
      })
      .catch((e: Error) => {
        if (!ativo) return;
        setErro(e.message);
        setEstado('erro');
      });
    return () => {
      ativo = false;
    };
  }, [comLembretes, usuarioId, tentativa]);
  const meus = comLembretes && usuarioId && lembretes.dono === usuarioId ? lembretes.itens : [];
  const tentarDeNovo = () => {
    setEstado('carregando');
    setTentativa((t) => t + 1);
  };

  const abrirNovo = (data?: string) => {
    if (!usuario) {
      navigate('/entrar', { state: { de: `${location.pathname}${location.search}` } });
      return;
    }
    const inicioDoMes = `${chave}-01`;
    setPainel((p) => ({ aberto: true, lembrete: null, data: data ?? (inicioDoMes > hojeIso ? inicioDoMes : hojeIso), vez: p.vez + 1 }));
  };
  const abrirEdicao = (l: Lembrete) => setPainel((p) => ({ aberto: true, lembrete: l, vez: p.vez + 1 }));
  const fechar = useCallback(() => setPainel((p) => ({ ...p, aberto: false })), []);

  const aoSalvar = (l: Lembrete, novo: boolean) => {
    setLembretes((x) => ({ ...x, itens: [...x.itens.filter((i) => i.id !== l.id), l] }));
    fechar();
    avisar(novo ? 'Lembrete criado' : 'Lembrete atualizado');
    if (!l.data.startsWith(chave)) mudar({ mes: l.data.slice(0, 7) });
  };
  const aoExcluir = (id: string) => {
    setLembretes((x) => ({ ...x, itens: x.itens.filter((i) => i.id !== id) }));
    fechar();
    avisar('Lembrete excluído');
  };

  /* ---------- Datas do mês ---------- */
  const lista = soSalvos ? oportunidades.filter((o) => salvos.includes(o.id)) : oportunidades;
  const oficiais = getDatas(lista);
  const itens: Item[] = [
    ...oficiais.map((d): Item => ({ tipo: 'oficial', d })),
    ...meus.map((l): Item => ({ tipo: 'pessoal', l })),
  ].sort((a, b) => {
    const porData = dataDo(a).localeCompare(dataDo(b));
    if (porData) return porData;
    if (a.tipo !== b.tipo) return a.tipo === 'pessoal' ? -1 : 1;
    if (a.tipo === 'pessoal' && b.tipo === 'pessoal') return (a.l.hora ?? '').localeCompare(b.l.hora ?? '');
    return 0;
  });
  const doMes = itens.filter((i) => dataDo(i).startsWith(chave));

  const oficiaisPorDia = new Map<string, number>();
  const pessoaisPorDia = new Map<string, number>();
  for (const i of doMes) {
    const m = i.tipo === 'oficial' ? oficiaisPorDia : pessoaisPorDia;
    m.set(dataDo(i), (m.get(dataDo(i)) ?? 0) + 1);
  }
  const proxima = itens.find((i) => dataDo(i) > `${chave}-31`);
  const anterior = [...itens].reverse().find((i) => dataDo(i) < `${chave}-01`);

  const mudar = (novo: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(novo).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    setParams(p, { replace: true });
  };
  const irPara = (a: number, m: number) => {
    const d = new Date(a, m, 1);
    mudar({ mes: chaveMes(d.getFullYear(), d.getMonth()) });
  };

  const podeTocarNoDia = comLembretes && !carregandoConta;

  return (
    <>
      <PageHeader titulo="Calendário">
        <p>
          {comLembretes
            ? 'Datas de inscrição confirmadas nos sites oficiais e os seus lembretes, com aviso por e-mail.'
            : 'Datas de inscrição confirmadas nos sites oficiais.'}
        </p>
      </PageHeader>
      <div className="container page calendario">
        <div className="cal-barra">
          <div className="cal-mes">
            <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => irPara(ano, mes - 1)}>
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <h2 className="secao-titulo" aria-live="polite">
              {nomeDoMes(ano, mes)}
            </h2>
            <button type="button" className="icon-btn" aria-label="Próximo mês" onClick={() => irPara(ano, mes + 1)}>
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
          <div className="cal-acoes">
            <button
              type="button"
              className="chip chip-toggle"
              aria-pressed={soSalvos}
              onClick={() => mudar({ salvos: soSalvos ? null : '1' })}
            >
              Só os salvos
            </button>
            {comLembretes && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => abrirNovo()}>
                <Plus size={18} aria-hidden="true" />
                Adicionar lembrete
              </button>
            )}
          </div>
        </div>

        <table className={`cal-grade${podeTocarNoDia ? ' cal-grade-toque' : ''}`}>
          <caption className="sr-only">{nomeDoMes(ano, mes)}</caption>
          <thead>
            <tr>
              {DIAS_SEMANA.map(([curto, nome]) => (
                <th key={nome} scope="col">
                  <abbr title={nome}>{curto}</abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {semanasDoMes(ano, mes).map((semana, i) => (
              <tr key={i}>
                {semana.map((dia, j) => {
                  if (!dia) return <td key={j} />;
                  const n = oficiaisPorDia.get(dia) ?? 0;
                  const p = pessoaisPorDia.get(dia) ?? 0;
                  const numero = Number(dia.slice(8));
                  const descricao = [n && contar(n, 'data oficial', 'datas oficiais'), p && contar(p, 'lembrete seu', 'lembretes seus')]
                    .filter(Boolean)
                    .join(' e ');
                  const conteudo = (
                    <>
                      <span className="cal-num">{numero}</span>
                      {n > 0 && <span className="cal-ponto" aria-hidden="true" />}
                      {p > 0 && (
                        <span className="cal-marca-lembrete" aria-hidden="true">
                          <Bell size={11} strokeWidth={2.5} />
                        </span>
                      )}
                    </>
                  );
                  const classes = `${dia === hojeIso ? 'is-hoje' : ''}${n ? ' tem-data' : ''}${p ? ' tem-lembrete' : ''}`;
                  return (
                    <td key={j} className={classes}>
                      {podeTocarNoDia && dia >= hojeIso ? (
                        <button
                          type="button"
                          className="cal-dia"
                          aria-label={`${numero} de ${NOMES_MESES[mes].toLowerCase()}${descricao ? `, ${descricao}` : ''}. Adicionar lembrete neste dia`}
                          onClick={() => abrirNovo(dia)}
                        >
                          {conteudo}
                        </button>
                      ) : (
                        <>
                          {conteudo}
                          {descricao && <span className="sr-only">{descricao}</span>}
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {comLembretes && (
          <div className="cal-legenda">
            <span>
              <span className="cal-legenda-oficial" aria-hidden="true" />
              Datas oficiais
            </span>
            <span>
              <span className="cal-marca-lembrete cal-marca-solta" aria-hidden="true">
                <Bell size={11} strokeWidth={2.5} />
              </span>
              Seus lembretes
            </span>
            {usuario && <span className="cal-legenda-dica">Toque em um dia para criar um lembrete.</span>}
          </div>
        )}

        {comLembretes && !carregandoConta && !usuario && (
          <p className="aviso cal-convite">
            <Link to="/entrar" state={{ de: `${location.pathname}${location.search}` }}>
              Entre na sua conta
            </Link>{' '}
            para criar lembretes de provas, cursos e inscrições e receber um aviso por e-mail antes da data.
          </p>
        )}
        {estado === 'erro' && (
          <div className="alerta-erro cal-erro" role="alert">
            <span>{erro}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={tentarDeNovo}>
              Tentar de novo
            </button>
          </div>
        )}

        <section aria-labelledby="cal-lista-titulo" className="cal-lista" aria-busy={Boolean(usuarioId) && estado === 'carregando'}>
          <h3 id="cal-lista-titulo" className="sr-only">
            Datas de {nomeDoMes(ano, mes)}
          </h3>
          {doMes.length > 0 ? (
            <ol className="cal-itens">
              {doMes.map((i) =>
                i.tipo === 'oficial' ? (
                  <li key={`${i.d.o.id}-${i.d.tipo}`} className="cal-item">
                    <span className="cal-item-data">{formatarData(i.d.data).slice(0, 5)}</span>
                    <div>
                      <p className="cal-item-tipo">
                        {i.d.tipo === 'abre' ? 'Abrem as inscrições' : 'Encerram as inscrições'}
                      </p>
                      <Link to={`/oportunidade/${i.d.o.slug}`} className="alerta-titulo">
                        {i.d.o.titulo}
                      </Link>
                    </div>
                  </li>
                ) : (
                  <li key={i.l.id} className="cal-item cal-item-pessoal">
                    <span className="cal-item-data">{formatarData(i.l.data).slice(0, 5)}</span>
                    <div className="cal-item-corpo">
                      <p className="cal-item-tipo">
                        <Bell size={14} aria-hidden="true" className="cal-item-sino" />
                        Seu lembrete · {nomeCategoria(i.l.categoria)}
                        {i.l.hora && ` · ${horaCurta(i.l.hora)}`}
                      </p>
                      <button type="button" className="cal-item-titulo" onClick={() => abrirEdicao(i.l)}>
                        {i.l.titulo}
                        <span className="sr-only">: editar</span>
                      </button>
                      <p className="cal-item-avisos">
                        {i.l.avisosAtivos && i.l.avisos.length
                          ? `Aviso: ${resumoAvisos(i.l.avisos).toLowerCase()}`
                          : 'Avisos desligados'}
                      </p>
                    </div>
                  </li>
                ),
              )}
            </ol>
          ) : (
            <div className="cal-vazio">
              <p className="aviso">
                {soSalvos
                  ? 'Nenhuma data dos seus salvos neste mês.'
                  : comLembretes
                    ? 'Nenhuma data neste mês.'
                    : 'Nenhuma data confirmada neste mês.'}
              </p>
              <div className="acoes-linha">
                {proxima && (
                  <button type="button" className="btn btn-secondary" onClick={() => mudar({ mes: dataDo(proxima).slice(0, 7) })}>
                    Ir para a próxima data ({formatarData(dataDo(proxima))})
                  </button>
                )}
                {!proxima && anterior && (
                  <button type="button" className="btn btn-secondary" onClick={() => mudar({ mes: dataDo(anterior).slice(0, 7) })}>
                    Ver a data mais recente ({formatarData(dataDo(anterior))})
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {oficiais.length > 0 && (
          <div className="cal-rodape">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => baixarIcs(soSalvos ? 'oportuna-salvos.ics' : 'oportuna.ics', gerarIcs(lista))}
            >
              <Download size={18} aria-hidden="true" />
              Baixar para a minha agenda
            </button>
            <p className="painel-nota">
              Funciona no Google Agenda, no Apple Calendário e no Outlook, com lembretes 7 dias e 1 dia antes de cada
              encerramento.
            </p>
          </div>
        )}
        <p className="painel-nota">
          Muitas oportunidades ainda não publicaram as datas e aparecem como &quot;Prazo no edital&quot;. Veja todas em{' '}
          <Link to="/explorar">Explorar</Link>.
        </p>
      </div>

      {comLembretes && usuario && (
        <LembreteSheet
          key={painel.vez}
          aberto={painel.aberto}
          lembrete={painel.lembrete}
          dataInicial={painel.data}
          onFechar={fechar}
          onSalvo={aoSalvar}
          onExcluido={aoExcluir}
        />
      )}
    </>
  );
}
