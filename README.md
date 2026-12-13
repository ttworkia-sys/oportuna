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

## Contas (Entrar e Criar conta)

Por enquanto as contas são simuladas: ficam guardadas só no navegador de quem usa. A senha não é guardada em texto, mas isso ainda não é seguro para um site público.
Toda a parte de contas está em `src/services/` (`auth.ts`, `profile.ts`, `saved.ts`). Para usar um servidor de verdade (ex.: Supabase), só esses arquivos precisam mudar.

## Contato

O e-mail de contato (oportunaaapp@gmail.com) fica em `src/config/site.ts`, no campo `contato`.

## Testes

```bash
npm test
```

Confere datas, busca, filtros, alertas, recomendações, calendário, os dados das oportunidades e os cabeçalhos de segurança.
