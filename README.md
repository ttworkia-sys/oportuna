# Oportuna

Oportunidades que abrem caminhos.

## Como ver o site no seu computador

1. Instale o [Node.js](https://nodejs.org) (versão 18 ou mais nova).
2. Abra o terminal nesta pasta e rode, uma vez:

```bash
npm install
```

3. Para abrir o site:

```bash
npm run dev
```

4. Abra no navegador o endereço que aparecer (normalmente http://localhost:5173).

Outros comandos: `npm run build` (gera a versão final na pasta `dist`) e `npm run lint` (procura erros no código).

## Como cadastrar uma oportunidade

Tudo fica em um único arquivo: `src/data/oportunidades.ts`.

1. Abra o arquivo e copie um bloco inteiro, de `{` até `},`.
2. Cole no fim da lista (antes do `];`) e troque os valores:

```ts
{
  id: 'op-030',                  // único, nunca repita
  slug: 'nome-curto',            // vira o endereço: /oportunidade/nome-curto
  titulo: 'Nome da oportunidade',
  instituicao: 'Quem organiza',
  categoria: 'bolsas',           // vestibulares, bolsas, cursos, eventos, competicoes, intercambios ou programas
  inscricaoInicio: '2027-03-01', // AAAA-MM-DD. Sem data oficial? apague a linha
  inscricaoFim: '2027-03-31',    // AAAA-MM-DD. Sem data oficial? apague a linha
  local: 'Online',
  modalidade: 'Online',          // 'Online', 'Presencial' ou 'Presencial e online'
  custo: 'Gratuito',
  resumo: 'Uma ou duas frases.',
  requisitos: ['Requisito 1', 'Requisito 2'],
  documentos: [],                // vazio = o site manda consultar o edital
  passoAPasso: [],
  linkOficial: 'https://site-oficial',
  verificadoEm: '2027-02-15',    // dia em que você conferiu na fonte oficial
},
```

3. Salve. Com `npm run dev` aberto, o site atualiza sozinho.

Regras importantes:
- Só use informação da fonte oficial. Nada de inventar datas.
- Não preencha a situação (Aberta, Em breve, Encerrada): o site calcula pelas datas.
- Sem datas, o card mostra "Prazo no edital".

## O que falta confirmar (conferido em 12/12/2026)

Os sites oficiais ainda não publicaram estas informações. Quando saírem, preencha no arquivo de dados.

| Oportunidade | Falta confirmar |
|---|---|
| Enem | Edital 2027: datas de inscrição, taxa, documentos, passo a passo |
| Sisu | Datas de inscrição dos estudantes em 2027 |
| ProUni | Datas de inscrição dos estudantes em 2027/1 |
| OBMEP | Calendário 2027 |
| OBI | Calendário 2027 |
| FEBRACE | Inscrições de 2028 (as de 2027 encerraram em 20/10/2026); custo |
| Fulbright | Prazos de cada programa (variam) |
| PIBIC | Edital de cada universidade |
| SENAI | Vagas e prazos por estado |
| SBPC (Reunião Anual) | Inscrições da 79ª edição (25 a 31/07/2027, João Pessoa); custo |
| OBA, OBR, ONC | Calendário 2027 |
| Jovens Embaixadores | Edital 2027 |
| Ismart | Inscrições para 2028 |
| Chevening | Inscrições para 2028-2029 |
| MOSTRATEC | Regulamento e prazos 2027 |
| DAAD | Prazos de cada programa (variam) |
| Pé-de-Meia | Regras de 2027 |
| Olitef | Data de início das inscrições (até 01/09/2027) e séries que podem participar |

Em todas: documentos necessários e passo a passo (hoje o site manda consultar o edital).

Observação: em 12/12/2026 a conferência foi feita por busca na web (notícias e páginas oficiais citadas), porque os sites oficiais não abriam no ambiente de trabalho. Vale abrir o link oficial de cada uma antes de divulgar.

## Contas, lembretes e avisos

Sem servidor configurado, o site funciona como antes: contas simuladas no navegador e sem lembretes.
Com o **Supabase** configurado, as contas passam a ser de verdade (com e-mail confirmado) e o Calendário ganha
**lembretes pessoais com aviso por e-mail** (e notificação no celular, se a pessoa ligar).

Como funciona:

- Os lembretes, os salvos e o perfil ficam no banco do Supabase (e aparecem em qualquer aparelho). As regras do banco (RLS) deixam cada pessoa ver e mudar só os próprios.
- "Esqueci minha senha" manda um link por e-mail para criar uma senha nova.
- A cada hora, uma tarefa agendada no banco (`pg_cron`) chama a função `enviar-avisos`, que manda os avisos do dia
  às 8h (horário de Brasília). O que já foi enviado fica registrado e nunca é mandado de novo.
- Os e-mails saem pelo **Brevo** (grátis até 300 por dia, funciona sem domínio próprio).
- Cada e-mail tem um link para parar os avisos. No Perfil também dá para desligar.

### Passo a passo para ligar (uma vez só)

**1. Supabase (servidor, grátis)**
1. Crie uma conta em supabase.com e um projeto novo. Na região, escolha **South America (São Paulo)**. Guarde a
   senha do banco que você criar.
2. Em **Project Settings > API**, anote o **Project URL**, a chave **anon public** e o **Reference ID** (o código do projeto).
3. Em **Authentication > URL Configuration**, coloque em **Site URL**: `https://ttworkia-sys.github.io/oportuna/`
4. Em **Authentication > Emails > Confirm signup**, troque o assunto por `Confirme seu e-mail na Oportuna` e cole o
   conteúdo de `supabase/templates/confirmacao.html`.

**2. Brevo (e-mail, grátis)**
1. Crie uma conta em brevo.com.
2. Em **Senders, Domains & Dedicated IPs > Senders**, adicione `oportunaaapp@gmail.com` e confirme pelo código que chega no Gmail.
3. Em **SMTP & API > API Keys**, crie uma chave e anote.
4. Os e-mails da conta (confirmação de cadastro) também saem pela API do Brevo, pela função `email-conta`
   (Supabase > Authentication > Hooks > Send Email). Não precisa de SMTP. O segredo `SEND_EMAIL_HOOK_SECRET`
   (formato `v1,whsec_...`) fica nos segredos da função e no gancho.

**3. Chaves das notificações**
No computador, rode `npm run chaves-push` (ou peça ao Claude). Saem duas linhas: a pública e a privada.

**4. Segredos da função (Supabase > Edge Functions > Secrets)**
Cadastre (modelo em `supabase/functions/.env.example`):

| Nome | O que colocar |
|---|---|
| `CRON_SECRET` | Uma senha longa inventada por você (40 letras e números) |
| `SITE_URL` | `https://ttworkia-sys.github.io/oportuna/` |
| `EMAIL_REMETENTE` | `oportunaaapp@gmail.com` |
| `BREVO_API_KEY` | A chave do Brevo |
| `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` | As duas chaves do passo 3 |
| `VAPID_SUBJECT` | `mailto:oportunaaapp@gmail.com` |
| `SEND_EMAIL_HOOK_SECRET` | O segredo do gancho de e-mail (Authentication > Hooks) |

**5. GitHub (Settings > Secrets and variables > Actions)**
- Aba **Variables** (públicas): `VITE_SUPABASE_URL` (Project URL), `VITE_SUPABASE_ANON_KEY` (anon public) e
  `VITE_VAPID_PUBLIC_KEY` (a chave pública do passo 3).
- Aba **Secrets** (secretas): `SUPABASE_ACCESS_TOKEN` (crie em supabase.com > Account > Access Tokens),
  `SUPABASE_PROJECT_ID` (o Reference ID) e `SUPABASE_DB_PASSWORD` (a senha do banco).

**6. Mandar tudo para o Supabase**
Em **Actions > Atualizar servidor > Run workflow**. Ele cria as tabelas, as regras e a função de avisos.
Depois rode também **Actions > Publicar site > Run workflow**, para o site passar a usar o servidor.

**7. Ligar a tarefa de cada hora**
No Supabase, abra **SQL Editor**, cole `supabase/configurar-agendamento.sql`, troque o endereço do projeto e a senha
(a mesma do `CRON_SECRET`) e clique em **Run**.

Nunca coloque a chave **service_role** nem a chave privada VAPID no código ou nas Variables do GitHub.

### Arquivos

- Banco e regras: `supabase/migrations/` (lembretes; salvos e perfil)
- Função de avisos: `supabase/functions/enviar-avisos/` (e-mail em `_shared/modelo-email.ts`)
- Site: `src/services/servidor.ts`, `auth.ts`, `lembretes.ts`, `push.ts`; tela em `src/pages/Calendar.tsx` e
  `src/components/lembretes/`
- Notificações: `public/sw.js` e `public/manifest.webmanifest`

## Oportunidades de todo o Brasil (coleta automática)

Além das oportunidades conferidas à mão (`src/data/oportunidades.ts`), o site mostra oportunidades
encontradas **todo dia** em sites oficiais de todo o Brasil: governo, universidades, institutos federais e
fundações de pesquisa.

Como funciona:

- Às 6h20 (horário de Brasília), a tarefa agendada do banco chama a função `coletar-oportunidades`.
- A função lê cada fonte da lista (feeds RSS, API do WordPress e, se ligada, busca em sites oficiais),
  guarda só o que é **oportunidade com chamada para estudantes** e descarta o resto (resultados, gabaritos,
  concursos para servidores, notícias comuns).
- **Nada é inventado**: título, resumo e link vêm da fonte. O prazo só é preenchido quando o texto diz com
  todas as letras ("inscrições até 15/03/2027"), e o trecho fica visível na página. Sem isso: "Prazo no edital".
- Só entram links do **domínio oficial** da fonte. Link de outro site é descartado.
- **Sem repetidas**: o mesmo link (com ou sem "www", com ou sem rastreio) ou o mesmo título da mesma
  instituição vira uma linha só. A que já está conferida à mão sempre vence.
- **Situação**: prazo vencido → Encerrada; a fonte disse "inscrições encerradas" → Encerrada; encerrada há mais
  de 60 dias ou sem prazo e publicada há mais de 150 dias → sai da lista; link que sumiu (erro 404) duas vezes
  seguidas → sai da lista.
- No site, cada uma mostra a **fonte original**. Em Explorar dá para filtrar por **Estado** e por **Origem**
  (conferidas pela Oportuna ou encontradas em sites oficiais) e ordenar por **Mais recentes**.

### Ligar (uma vez só, depois do passo a passo de Contas, lembretes e avisos)

1. Rode **Actions > Atualizar servidor > Run workflow**. Ele cria a tabela e publica a função de coleta.
2. Pronto: a tarefa diária usa os mesmos segredos do Vault dos avisos. Para rodar na hora, no SQL Editor:
   `select public.disparar_coleta();`
3. (Opcional) Busca em sites oficiais de todo o Brasil: crie uma chave em api-dashboard.search.brave.com e cadastre
   como `BRAVE_SEARCH_API_KEY` em Supabase > Edge Functions > Secrets (e em GitHub > Secrets, para o teste de fontes).

Para ver como foi cada coleta: SQL Editor > `select feita_em, resumo from public.coletas order by feita_em desc limit 5;`
Para esconder uma oportunidade: `update public.oportunidades_coletadas set oculta = true where slug = 'o-slug';`

### Como adicionar uma fonte nova

1. Abra `supabase/functions/_shared/coleta/fontes.ts`, copie um bloco e troque os valores. Use só sites oficiais.
   - `tipo: 'rss'`: endereço de um feed RSS ou Atom (sites gov.br costumam ter `.../noticias/RSS`; WordPress, `/feed/`).
   - `tipo: 'wordpress'`: endereço do site WordPress e os `termos` de busca.
   - `dominios`: o domínio dos links aceitos. `uf`: sigla do estado, ou `null` se for nacional.
2. Rode **Actions > Testar fontes > Run workflow** (dá para informar só o id da fonte nova). Ele mostra se a fonte
   respondeu, quantos itens trouxe e quais viraram oportunidades, **sem gravar nada**.
3. Se estiver certo, troque `conferida: false` por `true`, rode `npm test` e mande para o GitHub.
   Depois rode **Actions > Atualizar servidor** para publicar a função com a fonte nova.

As fontes iniciais (15, conferidas no teste de 18/12/2026) cobrem as 5 regiões: USP, FAPESP, Unesp, UFRJ, UFJF,
Ufes, UFPR, UFSC, UFRGS, UFSM, UnB, UFG, UFMS, IFPE e Ufam. Ficaram de fora, por enquanto: os feeds de notícias
da CAPES, CNPq, MEC e Inep (os endereços RSS do gov.br não existem), o IFSP (bloqueia acesso automático) e sites
que não responderam a tempo (UFBA, UFPE, Fiocruz). Fonte que deixar de responder só aparece como erro no
relatório; a coleta das outras continua.

Arquivos: `supabase/functions/coletar-oportunidades/` (função), `supabase/functions/_shared/coleta/` (fontes, leitura,
regras), `supabase/migrations/20261218120000_oportunidades_coletadas.sql` (banco), `src/services/coletadas.ts` e
`src/app/OportunidadesProvider.tsx` (site).

## Contato

O e-mail de contato (oportunaaapp@gmail.com) fica em `src/config/site.ts`, no campo `contato`.

## Testes

```bash
npm test
```

Confere datas, busca, filtros, alertas, recomendações, calendário, lembretes, o e-mail e as notificações de aviso,
os dados das oportunidades, a coleta automática (leitura de RSS/Atom/WordPress, regras, prazos, repetidas) e os
cabeçalhos de segurança.

Testes do banco (privacidade entre contas, horário dos avisos, sem repetição, oportunidades coletadas), com o Supabase local ligado
(`npx supabase start`, precisa do Docker):

```bash
npm run test:db
```
