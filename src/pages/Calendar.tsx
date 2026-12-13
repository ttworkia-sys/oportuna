import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSaved } from '../app/SavedProvider';
import { PageHeader } from '../components/layout/PageHeader';
import { OPORTUNIDADES } from '../data/oportunidades';
import { baixarIcs, chaveMes, gerarIcs, getDatas, isoDe, nomeDoMes, semanasDoMes } from '../lib/calendario';
import { formatarData, hoje } from '../lib/dates';
import { usePageMeta } from '../lib/seo';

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

export default function Calendar() {
  usePageMeta('Calendário', 'Datas de abertura e encerramento das inscrições, mês a mês.');
  const [params, setParams] = useSearchParams();
  const { salvos } = useSaved();
  const soSalvos = params.get('salvos') === '1';
  const { ano, mes } = lerMes(params.get('mes'));
  const chave = chaveMes(ano, mes);

  const lista = soSalvos ? OPORTUNIDADES.filter((o) => salvos.includes(o.id)) : OPORTUNIDADES;
  const todas = getDatas(lista);
  const doMes = todas.filter((d) => d.data.startsWith(chave));
  const porDia = new Map<string, number>();
  doMes.forEach((d) => porDia.set(d.data, (porDia.get(d.data) ?? 0) + 1));
  const hojeIso = isoDe(hoje());
  const proxima = todas.find((d) => d.data > `${chave}-31`);
  const anterior = [...todas].reverse().find((d) => d.data < `${chave}-01`);

  const mudar = (novo: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(novo).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    setParams(p, { replace: true });
  };
  const irPara = (a: number, m: number) => {
    const d = new Date(a, m, 1);
    mudar({ mes: chaveMes(d.getFullYear(), d.getMonth()) });
  };

  return (
    <>
      <PageHeader titulo="Calendário">
        <p>Datas de inscrição confirmadas nos sites oficiais.</p>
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
          <button
            type="button"
            className="chip chip-toggle"
            aria-pressed={soSalvos}
            onClick={() => mudar({ salvos: soSalvos ? null : '1' })}
          >
            Só os salvos
          </button>
        </div>

        <table className="cal-grade">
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
                  const n = dia ? (porDia.get(dia) ?? 0) : 0;
                  return (
                    <td key={j} className={`${dia === hojeIso ? 'is-hoje' : ''}${n ? ' tem-data' : ''}`}>
                      {dia && (
                        <>
                          <span className="cal-num">{Number(dia.slice(8))}</span>
                          {n > 0 && (
                            <>
                              <span className="cal-ponto" aria-hidden="true" />
                              <span className="sr-only">{n === 1 ? '1 data' : `${n} datas`}</span>
                            </>
                          )}
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <section aria-labelledby="cal-lista-titulo" className="cal-lista">
          <h3 id="cal-lista-titulo" className="sr-only">
            Datas de {nomeDoMes(ano, mes)}
          </h3>
          {doMes.length > 0 ? (
            <ol className="cal-itens">
              {doMes.map((d) => (
                <li key={`${d.o.id}-${d.tipo}`} className="cal-item">
                  <span className="cal-item-data">{formatarData(d.data).slice(0, 5)}</span>
                  <div>
                    <p className="cal-item-tipo">{d.tipo === 'abre' ? 'Abrem as inscrições' : 'Encerram as inscrições'}</p>
                    <Link to={`/oportunidade/${d.o.slug}`} className="alerta-titulo">
                      {d.o.titulo}
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="cal-vazio">
              <p className="aviso">
                {soSalvos ? 'Nenhuma data dos seus salvos neste mês.' : 'Nenhuma data confirmada neste mês.'}
              </p>
              <div className="acoes-linha">
                {proxima && (
                  <button type="button" className="btn btn-secondary" onClick={() => mudar({ mes: proxima.data.slice(0, 7) })}>
                    Ir para a próxima data ({formatarData(proxima.data)})
                  </button>
                )}
                {!proxima && anterior && (
                  <button type="button" className="btn btn-secondary" onClick={() => mudar({ mes: anterior.data.slice(0, 7) })}>
                    Ver a data mais recente ({formatarData(anterior.data)})
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {todas.length > 0 && (
          <div className="cal-rodape">
            <button
              type="button"
              className="btn btn-primary"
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
    </>
  );
}
