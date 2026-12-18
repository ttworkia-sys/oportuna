# Oportuna

## Produto
App de BUSCA de oportunidades acadêmicas gratuitas para estudantes de todo o Brasil (vestibulares, bolsas, cursos, eventos, competições, intercâmbios, programas educacionais, estágios). Meta: achar uma oportunidade em até 3 toques. Mobile-first: 375 → 768 → 1280.

## Regras
- Uma tarefa e uma ação principal por tela. A Home não explica o projeto (isso fica em Sobre).
- PT-BR, textos curtos, maiúscula só na primeira palavra. Botões dizem o que acontece ("Ir para o site oficial", "Ver 12 resultados").
- Nunca invente dados, datas, números, depoimentos ou e-mails. Sem data oficial = "Prazo no edital".
- Conferidas à mão em `src/data/oportunidades.ts`; coletadas todo dia de fontes oficiais vêm do banco (`oportunidades_coletadas`). Telas usam `useOportunidades()` (`src/app/OportunidadesProvider.tsx`), nunca `OPORTUNIDADES` direto. Status calculado pelas datas (`src/lib/dates.ts`).
- Dados do usuário passam por `src/services/`. Com `VITE_SUPABASE_URL`, contas, lembretes, salvos e perfil vão para o Supabase (`servidor.ts`, `sincronizar.ts`: localStorage é a cópia rápida, mudanças vão para o servidor ou ficam numa fila); sem ele, tudo fica no localStorage como antes. "Esqueci minha senha" em `pages/NovaSenha.tsx`.
- Proibido: gradientes decorativos, CAIXA ALTA espaçada, "→" em todo botão, palavra do título em outra cor, numeração falsa, cards sem necessidade, mesma sombra em tudo.
- Funções: busca, Explorar com filtros, Detalhes, Salvos, Painel (alertas de prazo dos salvos, recomendações), Calendário (com arquivo .ics e lembretes pessoais com aviso por e-mail/push), Perfil (avisos), modo escuro, aviso de cookies e Política de privacidade.
- Fora do escopo: admin, comentários.

## Tokens (`src/styles/tokens.css`, `src/lib/motion.ts`)
- Cores: #19365B navy, #3B6EA5 blue, #A9CBE8 sky, #EAF2FA ice, #FFFFFF, #263445 texto, #5C6774 texto suave, #D5E2EF borda. Use os papéis (`--surface`, `--surface-2`, `--ink`, `--btn`, `--erro`): eles mudam no modo escuro (`[data-tema='escuro']`). Faixas azul-marinho continuam no escuro. Status: Aberta #1E6B3A/#E3F3E8, Em breve #8A5300/#FFF1D6, Encerrada #4D5966/#EEF1F4 (só para status).
- Fontes: Fraunces (títulos) e Nunito Sans (texto), auto-hospedadas, só latim, swap.
- Tamanhos: 13, 16, 18, 24, 32–44px. Espaço: 8/16/24/32/48/64. Raios: 12px controles, 20px blocos grandes, pílula. Elevação azulada: e1 (barras fixas, cards), e2 (painéis, sugestões, avisos). Cada categoria tem `tom`/`tinta` em `src/data/categorias.ts`.
- Movimento (Motion, `reducedMotion="user"`): 100ms feedback, 200ms padrão, 300ms painéis, máx 400ms; easing cubic-bezier(0.22,1,0.36,1); só transform/opacity (exceto traço do logo e acordeão). Logo se desenha 700ms 1x por sessão.

## Workflow
- Fases: 1 Fundação+Home, 2 Explorar, 3 Detalhes+Salvos, 4 Contas/Perfil/Sobre/404, 5 QA (Lighthouse mobile ≥90). Não avançar sem aprovação.
- Cada mudança: `npm run build`, `npm run lint` e `npm test` sem erros/avisos (mexeu em `supabase/`? também `npm run test:db` com `npx supabase start`), screenshots 375/768/1280, console limpo, teste de teclado e de reduzir movimento.
- Usuário é iniciante: explicar em português simples; pedir confirmação antes de instalar dependências grandes ou apagar arquivos; uma pergunta objetiva quando faltar decisão.

## Segurança
- Cabeçalhos em `public/_headers` (Netlify/Cloudflare) e `vercel.json` (Vercel). A CSP só aceita o script embutido do `index.html` pelo código sha256; `npm test` avisa se ele mudar.
- Senhas das contas locais: PBKDF2 (600 mil repetições). Contas de verdade: Supabase Auth (`*.supabase.co` já liberado em `connect-src`).
- Lembretes: privacidade garantida por RLS no banco (nunca só no site). Avisos: `pg_cron` (a cada hora) → função `enviar-avisos` (protegida por `CRON_SECRET`) → Brevo/Resend e Web Push. E-mails da conta: Send Email Hook → função `email-conta` → Brevo (sem SMTP). Registro em `avisos_enviados` impede repetição; fuso America/Sao_Paulo; aviso às 8h.
- Chaves: só públicas no site (`VITE_*`). Segredos (service_role, Brevo, VAPID privada, CRON_SECRET) só em Supabase > Edge Functions > Secrets. Veja README > Contas, lembretes e avisos.
- Datas e dados: sem fonte oficial = "Prazo no edital". `verificadoEm` = dia da última conferência.
- Coleta: `pg_cron` (diária, 9h20 UTC) → função `coletar-oportunidades` (protegida por `CRON_SECRET`). Fontes em `supabase/functions/_shared/coleta/fontes.ts` (só domínios oficiais; testar com `npm run testar-fontes` ou Actions > Testar fontes). Prazo só com trecho da fonte (`prazo_trecho`). Tabela com leitura pública só das visíveis (RLS) e escrita só pelo servidor.
