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

## Contato

O e-mail de contato (oportunaaapp@gmail.com) fica em `src/config/site.ts`, no campo `contato`.

## Testes

```bash
npm test
```

Confere datas, busca, filtros, alertas, recomendações, calendário, lembretes, o e-mail e as notificações de aviso,
os dados das oportunidades e os cabeçalhos de segurança.

Testes do banco (privacidade entre contas, horário dos avisos, sem repetição), com o Supabase local ligado
(`npx supabase start`, precisa do Docker):

```bash
npm run test:db
```
