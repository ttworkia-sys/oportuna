/**
 * Testa as fontes de oportunidades SEM gravar nada: mostra quais respondem,
 * quantos itens trazem e quais viraram oportunidades.
 *
 * Rodar: npm run testar-fontes
 * (ou Actions > Testar fontes > Run workflow, no GitHub)
 * Para testar só uma fonte: npm run testar-fontes -- capes-noticias
 * Com BRAVE_SEARCH_API_KEY no ambiente, testa também a busca em sites oficiais.
 */
import { coletarTudo } from '../supabase/functions/_shared/coleta/coletar.ts';
import { FONTES } from '../supabase/functions/_shared/coleta/fontes.ts';

const so = process.argv.slice(2);
const fontes = so.length ? FONTES.filter((f) => so.includes(f.id)) : FONTES;
const hojeIso = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);

const { registros, relatorio } = await coletarTudo(fontes, { hojeIso, chaveBusca: process.env.BRAVE_SEARCH_API_KEY });

console.log('\nFONTES\n');
for (const r of relatorio) {
  const estado = r.ok ? (r.itens > 0 ? 'OK ' : 'VAZIA') : 'ERRO';
  const desc = Object.entries(r.descartes).map(([k, v]) => `${k}: ${v}`).join(', ');
  console.log(`${estado}  ${r.fonte.padEnd(18)} itens: ${String(r.itens).padStart(3)}  aceitos: ${String(r.aceitos).padStart(3)}${r.erro ? `  (${r.erro})` : ''}${desc ? `  descartes: ${desc}` : ''}`);
}

console.log(`\nOPORTUNIDADES ENCONTRADAS (${registros.length})\n`);
for (const o of registros) {
  const prazo = o.inscricao_fim ? `até ${o.inscricao_fim}` : 'prazo no edital';
  console.log(`- [${o.categoria}] ${o.titulo} (${o.instituicao}, ${prazo})\n  ${o.link_oficial}`);
  if (o.prazo_trecho) console.log(`  trecho: "${o.prazo_trecho}"`);
}

const comErro = relatorio.filter((r) => !r.ok).length;
if (comErro === relatorio.length && relatorio.length > 0) process.exit(1);
