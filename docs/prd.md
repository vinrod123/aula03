# Aplicação de Enquete — Product Requirements Document (PRD)

**Data:** 2026-03-17
**Versão:** 0.1
**Status:** Draft
**Autor:** Morgan (PM Agent)

---

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-03-17 | 0.1 | Criação inicial do PRD | Morgan (PM) |

---

## Goals and Background Context

### Goals

- Permitir que professores criem enquetes em menos de 60 segundos, sem cadastro
- Possibilitar votação anônima de alunos via link único, com 1 clique
- Exibir gráfico de resultados imediatamente após o voto
- Eliminar votações manuais (levantar a mão, papel) em sala de aula
- Entregar uma ferramenta com zero fricção: sem login, sem instalação, sem custo

### Background Context

Professores que conduzem dinâmicas em sala de aula presencial carecem de uma ferramenta rápida e gratuita para coletar votos e exibir resultados visualmente. Alternativas existentes como Google Forms e Mentimeter exigem cadastro ou são pagas, criando fricção desnecessária para uso pontual.

A solução proposta é uma aplicação web leve (HTML/CSS/JS + Node.js + SQLite) que funciona em localhost, acessível via link compartilhado, focada exclusivamente no fluxo: criar → compartilhar → votar → ver resultado.

---

## Requirements

### Functional

- **FR1:** O criador pode criar uma enquete informando um título e pelo menos 2 opções de voto via formulário web
- **FR2:** O sistema gera automaticamente um link único (URL) para cada enquete criada
- **FR3:** O participante acessa a enquete via link único e visualiza o título e as opções disponíveis
- **FR4:** O participante pode selecionar uma opção e registrar seu voto com um clique
- **FR5:** O sistema controla o voto único por participante via cookie/sessão — um mesmo browser não pode votar duas vezes na mesma enquete
- **FR6:** Após votar, o participante é redirecionado para uma página de resultados com gráfico (barras ou pizza)
- **FR7:** O criador pode acessar os resultados da enquete a qualquer momento via link único
- **FR8:** O gráfico de resultados exibe a contagem e percentual de votos por opção

### Non Functional

- **NFR1:** A aplicação deve rodar inteiramente em localhost sem necessidade de deploy em nuvem
- **NFR2:** Nenhum dado pessoal identificável (PII) deve ser armazenado
- **NFR3:** O tempo de resposta para registrar um voto deve ser inferior a 500ms em rede local
- **NFR4:** A stack deve ser mínima: HTML/CSS/JS puro no frontend, Node.js no backend, SQLite como banco de dados
- **NFR5:** O banco de dados SQLite deve persistir entre reinicializações do servidor
- **NFR6:** A aplicação não requer autenticação ou cadastro em nenhum fluxo

---

## User Interface Design Goals

### Overall UX Vision

Interface minimalista e utilitária — zero fricção. Cada tela tem um único objetivo. O criador não deve precisar de instruções para usar a ferramenta, e o participante deve conseguir votar em menos de 30 segundos sem nenhuma orientação prévia.

### Key Interaction Paradigms

- **Single Action per Screen:** Cada página faz uma coisa só (criar, votar, ver resultado)
- **Progressive Disclosure:** O criador adiciona opções dinamicamente (+Adicionar opção)
- **Immediate Feedback:** Resultado aparece instantaneamente após o voto, sem navegação extra

### Core Screens and Views

1. **Página de Criação** — Formulário com campo de título + opções dinâmicas + botão "Criar Enquete"
2. **Página de Votação** — Título da enquete + opções como botões de seleção + botão "Votar"
3. **Página de Resultados** — Gráfico de barras ou pizza com contagem e percentual por opção

### Accessibility

Nenhum requisito formal de acessibilidade definido para o MVP (contexto educacional controlado, uso em computadores com browser moderno).

### Branding

Sem branding definido. Estilo neutro, limpo e funcional. Paleta monocromática com accent color para botões de ação.

### Target Device and Platforms

Desktop Only — uso em sala de aula via computador. Responsividade mobile está explicitamente fora do escopo do MVP.

---

## Technical Assumptions

### Repository Structure

**Monorepo** — Projeto único com frontend e backend no mesmo repositório.

### Service Architecture

**Monolith** — Servidor Node.js único servindo tanto a API REST quanto os arquivos estáticos do frontend (`public/`). Sem separação de serviços, sem Docker, sem orquestração.

### Testing Requirements

**Unit Only** — Testes unitários para as rotas da API (criação de enquete, registro de voto, busca de resultados). Sem testes e2e ou de integração no MVP.

### Additional Technical Assumptions

- **Runtime:** Node.js 18+ (LTS)
- **Framework backend:** Express.js
- **Banco de dados:** SQLite via pacote `better-sqlite3` (síncrono, sem servidor)
- **Frontend:** HTML/CSS/JS puro — sem bundler, sem transpilação, sem frameworks
- **Gráfico:** Chart.js via CDN
- **ID de enquete:** UUID v4 gerado no backend
- **Controle de voto:** Cookie HTTP `voted_{id}` por enquete
- **Hospedagem:** Localhost apenas — sem configuração de deploy

---

## Epic List

- **Epic 1: Foundation & Enquete Core** — Estabelecer infraestrutura do projeto e entregar fluxo completo de criação de enquete com link único
- **Epic 2: Votação & Resultados** — Implementar fluxo do participante: acessar, votar e visualizar gráfico de resultados

---

## Epic 1: Foundation & Enquete Core

**Goal:** Configurar o projeto completo (estrutura de pastas, Node.js, Express, SQLite) e implementar o fluxo de criação de enquete — ao final, o criador consegue abrir o app, preencher um formulário com título e opções, e receber um link único para compartilhar.

### Story 1.1 — Project Setup

As a developer,
I want a working Node.js + Express + SQLite project scaffold,
so that the team has a runnable foundation to build features on.

**Acceptance Criteria:**
1. Repositório inicializado com `package.json`, `.gitignore` e estrutura de pastas (`public/`, `src/`, `src/routes/`, `data/`)
2. Express server rodando em `localhost:3000` com rota `GET /health` retornando `{ status: "ok" }`
3. SQLite inicializado via `better-sqlite3` com criação automática do arquivo `data/polls.db` na primeira execução
4. Script `npm start` sobe o servidor sem erros
5. README com instruções de instalação e execução

### Story 1.2 — Criar Enquete (API)

As a creator,
I want a POST /api/polls endpoint,
so that I can create a poll and receive a unique link.

**Acceptance Criteria:**
1. `POST /api/polls` aceita `{ title: string, options: string[] }` com mínimo de 2 opções
2. Retorna `{ id: uuid, link: "/poll/{uuid}" }` com status 201
3. Enquete e opções persistidas no SQLite (tabelas `polls` e `options`)
4. Validação: título não-vazio, mínimo 2 opções — retorna 400 com mensagem clara em caso de erro
5. Testes unitários para o endpoint cobrindo happy path e casos de erro

### Story 1.3 — Página de Criação (Frontend)

As a creator,
I want a web form to create a poll,
so that I can do it without touching the terminal or API directly.

**Acceptance Criteria:**
1. Página `GET /` serve `public/index.html` com formulário de criação
2. Campo de título + mínimo 2 campos de opção exibidos por padrão
3. Botão "+ Adicionar opção" insere novo campo dinamicamente (sem reload)
4. Submit do formulário chama `POST /api/polls` via fetch e redireciona para `/poll/{id}` ao receber 201
5. Mensagem de erro exibida na página se a API retornar 400

---

## Epic 2: Votação & Resultados

**Goal:** Implementar o fluxo completo do participante — acessar enquete via link, votar uma única vez (controle por cookie), e ver o gráfico de resultados imediatamente após o voto — entregando o produto MVP completo e testável end-to-end.

### Story 2.1 — Votar (API)

As a participant,
I want a POST /api/polls/:id/vote endpoint,
so that my vote is recorded in the database.

**Acceptance Criteria:**
1. `POST /api/polls/:id/vote` aceita `{ optionId: number }` e registra o voto no SQLite
2. Retorna 200 com `{ success: true }` após voto registrado
3. Retorna 404 se enquete ou opção não existir
4. Retorna 409 se cookie de voto já existir para esta enquete (`voted_{id}`)
5. Testes unitários cobrindo happy path, enquete inexistente e duplo voto

### Story 2.2 — Resultados (API)

As a participant or creator,
I want a GET /api/polls/:id/results endpoint,
so that I can fetch vote counts per option.

**Acceptance Criteria:**
1. `GET /api/polls/:id/results` retorna `{ title, options: [{ label, votes, percent }] }`
2. Percentual calculado com base no total de votos (0% se nenhum voto ainda)
3. Retorna 404 se enquete não existir
4. Testes unitários cobrindo enquete com votos, sem votos e inexistente

### Story 2.3 — Página de Votação & Resultados (Frontend)

As a participant,
I want to open the poll link and vote,
so that I can participate without any registration.

**Acceptance Criteria:**
1. `GET /poll/:id` serve `public/poll.html` com título e opções carregados via `GET /api/polls/:id`
2. Participante seleciona uma opção e clica "Votar" — chama `POST /api/polls/:id/vote`
3. Cookie `voted_{id}` setado no browser após voto bem-sucedido
4. Após voto, página exibe gráfico de resultados (Chart.js via CDN) sem navegação extra
5. Se cookie já existir ao carregar a página, exibe diretamente o gráfico (sem permitir votar novamente)
6. Mensagem clara exibida se a enquete não existir (404)

---

## Checklist Results Report

### Executive Summary

- **PRD Completeness:** ~82%
- **MVP Scope:** Just Right
- **Readiness for Architecture Phase:** Nearly Ready

### Category Analysis

| Category | Status | Critical Issues |
|----------|--------|-----------------|
| 1. Problem Definition & Context | PARTIAL | Sem competitive analysis formal; sem pesquisa de usuário documentada |
| 2. MVP Scope Definition | PASS | Escopo bem delimitado, out-of-scope explícito |
| 3. User Experience Requirements | PASS | 3 telas definidas, fluxos claros |
| 4. Functional Requirements | PASS | 8 FRs testáveis e rastreáveis |
| 5. Non-Functional Requirements | PARTIAL | Sem requisitos de disponibilidade ou fault tolerance (aceito para localhost MVP) |
| 6. Epic & Story Structure | PASS | 2 epics sequenciais, 5 stories com ACs testáveis |
| 7. Technical Guidance | PASS | Stack completa definida com rationale |
| 8. Cross-Functional Requirements | PARTIAL | Sem data retention policy; sem monitoring (aceito para MVP local) |
| 9. Clarity & Communication | PASS | Documento estruturado, linguagem consistente |

### Top Issues by Priority

**MEDIUM:**
- Competitive analysis não documentada formalmente (Google Forms, Mentimeter) — contexto existe no brief mas não no PRD
- Data retention policy ausente — aceitável para MVP local mas deve ser endereçado em Fase 2
- Sem critério explícito para "mover além do MVP"

**LOW:**
- Stakeholders formais não identificados além de "professor" e "aluno"
- Sem diagrama de fluxo visual (aceitável para MVP simples)

### Final Decision

**NEARLY READY FOR ARCHITECT** — O PRD cobre todos os requisitos essenciais para o MVP. As lacunas identificadas (competitive analysis, data retention) são aceitáveis dado o contexto educacional e o escopo localhost. O @architect pode iniciar com este documento.

---

## Next Steps

### UX Expert Prompt

> @ux-design-expert: Revise o PRD em `docs/prd.md` e proponha wireframes de baixa fidelidade para as 3 telas core (Criação, Votação, Resultados). Stack: HTML/CSS/JS puro, Desktop Only, estilo minimalista sem branding definido.

### Architect Prompt

> @architect: Revise o PRD em `docs/prd.md` e crie o documento de arquitetura para a Aplicação de Enquete. Stack definida: Node.js 18+ + Express + SQLite (better-sqlite3) + HTML/CSS/JS puro + Chart.js CDN. Monolith em monorepo, localhost only. Defina estrutura de pastas, schema do banco de dados (tabelas polls, options, votes), rotas da API e estratégia de testes unitários.

---

*PRD gerado por Morgan (PM Agent) — AIOX v2.0*
*Baseado no Project Brief de Atlas (Analyst Agent) — 2026-03-17*
