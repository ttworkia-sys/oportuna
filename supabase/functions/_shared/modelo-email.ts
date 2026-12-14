/**
 * Texto e HTML do e-mail de aviso. Sem dependências: roda no servidor (Deno)
 * e nos testes do site (Vitest).
 */

export interface DadosAviso {
  titulo: string;
  data: string; // AAAA-MM-DD
  hora: string | null; // HH:MM ou HH:MM:SS
  categoria: string;
  descricao: string | null;
  link: string | null;
  diasAntes: number;
  /** Endereço do site, terminando em "/". Ex.: https://ttworkia-sys.github.io/oportuna/ */
  site: string;
  tokenDescadastro: string;
}

export const NOMES_CATEGORIA: Record<string, string> = {
  vestibular: 'Vestibular',
  curso: 'Curso',
  inscricao: 'Inscrição',
  prova: 'Prova',
  outro: 'Outro',
};

const DIAS_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "sexta-feira, 10 de janeiro de 2027" (sem depender do fuso do servidor). */
export function dataPorExtenso(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return `${DIAS_SEMANA[dia]}, ${d} de ${MESES[m - 1]} de ${a}`;
}

export const horaCurta = (hora: string | null) => (hora ? hora.slice(0, 5).replace(':', 'h') : null);

export function quando(diasAntes: number): string {
  if (diasAntes === 0) return 'Hoje';
  if (diasAntes === 1) return 'Amanhã';
  return `Faltam ${diasAntes} dias`;
}

export function assunto(d: Pick<DadosAviso, 'titulo' | 'diasAntes'>): string {
  return `${quando(d.diasAntes)}: ${d.titulo}`;
}

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Só deixa passar links http(s); qualquer outra coisa vira null. */
export function linkSeguro(link: string | null): string | null {
  if (!link) return null;
  try {
    const u = new URL(link);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export const linkCalendario = (d: Pick<DadosAviso, 'site' | 'data'>) =>
  `${d.site}#/calendario?mes=${d.data.slice(0, 7)}`;
export const linkDescadastro = (d: Pick<DadosAviso, 'site' | 'tokenDescadastro'>) =>
  `${d.site}#/descadastrar?t=${encodeURIComponent(d.tokenDescadastro)}`;

function linhaQuando(d: DadosAviso): string {
  const h = horaCurta(d.hora);
  return h ? `${dataPorExtenso(d.data)}, às ${h}` : dataPorExtenso(d.data);
}

export function textoPuro(d: DadosAviso): string {
  const link = linkSeguro(d.link);
  return [
    `${quando(d.diasAntes)}: ${d.titulo}`,
    `${NOMES_CATEGORIA[d.categoria] ?? 'Lembrete'} · ${linhaQuando(d)}`,
    d.descricao ? `\n${d.descricao}` : '',
    link ? `\nSeu link: ${link}` : '',
    `\nVer no calendário da Oportuna: ${linkCalendario(d)}`,
    `\nVocê recebeu este aviso porque criou este lembrete na Oportuna.`,
    `Não quer mais receber avisos por e-mail? ${linkDescadastro(d)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** E-mail curto, com tabelas e estilos embutidos (é o que os leitores de e-mail entendem). */
export function html(d: DadosAviso): string {
  const link = linkSeguro(d.link);
  const descricao = d.descricao
    ? `<p style="margin:16px 0 0;font-size:16px;line-height:1.5;color:#263445">${escapar(d.descricao).replace(/\n/g, '<br>')}</p>`
    : '';
  const seuLink = link
    ? `<p style="margin:12px 0 0;font-size:16px;line-height:1.5"><a href="${escapar(link)}" style="color:#3B6EA5">Abrir o seu link</a></p>`
    : '';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapar(assunto(d))}</title></head>
<body style="margin:0;padding:0;background:#EAF2FA;font-family:'Nunito Sans',Arial,Helvetica,sans-serif;color:#263445">
<span style="display:none;max-height:0;overflow:hidden">${escapar(linhaQuando(d))}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAF2FA">
<tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
<tr><td style="padding:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:bold;color:#19365B">Oportuna</td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #D5E2EF;border-radius:20px;padding:24px">
<p style="margin:0;font-size:13px;font-weight:bold;color:#3B6EA5">${escapar(quando(d.diasAntes))} · ${escapar(NOMES_CATEGORIA[d.categoria] ?? 'Lembrete')}</p>
<h1 style="margin:8px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#19365B">${escapar(d.titulo)}</h1>
<p style="margin:8px 0 0;font-size:16px;line-height:1.5;color:#263445">${escapar(linhaQuando(d))}</p>
${descricao}
${seuLink}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px"><tr><td style="background:#19365B;border-radius:12px">
<a href="${escapar(linkCalendario(d))}" style="display:inline-block;padding:12px 20px;font-size:16px;font-weight:bold;color:#FFFFFF;text-decoration:none">Ver no calendário</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 8px 0;font-size:13px;line-height:1.5;color:#5C6774">
Você recebeu este aviso porque criou este lembrete na Oportuna.<br>
<a href="${escapar(linkDescadastro(d))}" style="color:#5C6774">Não quero mais receber avisos por e-mail</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Texto curto da notificação push. */
export function textoPush(d: Pick<DadosAviso, 'titulo' | 'data' | 'hora' | 'diasAntes' | 'site'>) {
  const h = horaCurta(d.hora);
  return {
    title: `${quando(d.diasAntes)}: ${d.titulo}`,
    body: h ? `${dataPorExtenso(d.data)}, às ${h}` : dataPorExtenso(d.data),
    url: linkCalendario(d),
  };
}
