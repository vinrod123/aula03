# Aplicação de Enquete — Fullstack Architecture Document

**Data:** 2026-03-17
**Versão:** 0.1
**Status:** Draft
**Autor:** Aria (Architect Agent)

---

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-03-17 | 0.1 | Criação inicial da arquitetura | Aria (Architect) |

---

## Introduction

Este documento descreve a arquitetura completa da Aplicação de Enquete — uma ferramenta web leve para criação e votação de enquetes em sala de aula, sem cadastro e sem deploy em nuvem.

### Starter Template or Existing Project

N/A — Greenfield project. Stack totalmente custom: Node.js + Express + SQLite + HTML/CSS/JS puro. Nenhum starter template utilizado — decisão intencional para manter complexidade zero conforme PRD.

---

## High Level Architecture

### Technical Summary

Aplicação web monolítica em Node.js + Express servindo simultaneamente a API REST e os arquivos estáticos do frontend. O frontend é HTML/CSS/JS puro sem framework, consumindo a API via `fetch`. O banco de dados é SQLite (better-sqlite3), acessado de forma síncrona no processo do servidor. Toda a aplicação roda em localhost, sem deploy em nuvem, sem CDN, sem autenticação. O controle de voto único é feito por cookie HTTP por enquete. A arquitetura privilegia simplicidade absoluta sobre escalabilidade — adequada ao contexto educacional de uso pontual em sala de aula.

### Platform and Infrastructure

- **Plataforma:** Node.js 18+ em localhost
- **Serviços:** Nenhum externo — tudo local
- **Regiões:** N/A — uso em rede local

### Repository Structure

- **Structure:** Monorepo simples
- **Monorepo Tool:** N/A — sem tooling (Nx, Turborepo)
- **Package Organization:** Frontend e backend no mesmo repositório, estrutura flat

### High Level Architecture Diagram

```mermaid
graph TD
    Browser["🌐 Browser (Professor/Aluno)"]

    subgraph "localhost:3000"
        Static["Static Files\n(public/)"]
        Express["Express Server\n(src/server.js)"]
        Routes["API Routes\n(src/routes/)"]
        DB["SQLite\n(data/polls.db)"]
    end

    Browser -->|"GET / ou /poll/:id"| Static
    Browser -->|"POST/GET /api/..."| Routes
    Static -->|"serve HTML/CSS/JS"| Browser
    Routes --> Express
    Express --> DB
    DB -->|"resultado"| Express
    Express -->|"JSON response"| Browser
```

### Architectural Patterns

- **MVC simplificado:** Express routes (Controller) → db.js (Model) → HTML estático (View) — _Rationale:_ Separa responsabilidades sem overhead de frameworks
- **Static File Serving:** Express serve `public/` diretamente — _Rationale:_ Elimina necessidade de servidor web separado
- **Repository-lite:** `src/db.js` centraliza todas as queries SQLite — _Rationale:_ Isola acesso ao banco, facilita testes unitários
- **Cookie-based state:** Controle de voto único via cookie sem sessão server-side — _Rationale:_ Zero overhead de sessão, adequado para MVP sem autenticação

---

## Tech Stack

| Category | Technology | Version | Purpose | Rationale |
|----------|------------|---------|---------|-----------|
| Frontend Language | JavaScript | ES2020+ | Lógica do frontend | Stack mínima conforme PRD |
| Frontend Framework | Nenhum | — | N/A | HTML/CSS/JS puro conforme PRD |
| State Management | DOM nativo | — | Estado da página | fetch + manipulação direta do DOM |
| Backend Language | JavaScript | ES2020+ | Lógica do servidor | Node.js nativo |
| Backend Framework | Express.js | 4.x | HTTP server + routing | Mínimo, maduro, sem overhead |
| API Style | REST | — | Comunicação frontend↔backend | Simples, sem schema |
| Database | SQLite | 3.x | Persistência de dados | Arquivo local, zero config |
| ORM/Driver | better-sqlite3 | 9.x | Acesso ao SQLite | Síncrono, simples, performático |
| Controle de voto | Cookie HTTP | — | Anti-duplo-voto | cookie-parser no Express |
| Gráfico | Chart.js | 4.x (CDN) | Visualização de resultados | Sem build step, via CDN |
| Backend Testing | Jest | 29.x | Testes unitários das rotas | Maduro, zero config |
| HTTP Test Client | supertest | 6.x | Testes de rotas Express | Padrão para APIs Express |
| UUID | uuid | 9.x | Gerar IDs únicos de enquete | Padrão, leve |
| CSS | CSS puro | — | Estilização | Sem framework CSS |

---

## Data Models

### Poll (Enquete)

**Purpose:** Entidade central — representa uma enquete criada pelo professor.

**Key Attributes:**
- `id`: string (UUID v4) — identificador único, usado na URL
- `title`: string — título da enquete
- `created_at`: string (ISO 8601) — timestamp de criação

**Relationships:**
- Poll tem muitas Options (1:N)
- Poll tem muitos Votes (1:N indireta)

```javascript
// Poll
{ id: string, title: string, created_at: string }
```

### Option (Opção de Voto)

**Purpose:** Opção de resposta dentro de uma enquete. Mínimo 2 por enquete.

**Key Attributes:**
- `id`: integer (autoincrement)
- `poll_id`: string (FK → Poll.id)
- `label`: string — texto da opção
- `position`: integer — ordem de exibição

```javascript
// Option
{ id: number, poll_id: string, label: string, position: number }
```

### Vote (Voto)

**Purpose:** Registro de voto. Sem PII — sem IP, sem identificação do votante.

**Key Attributes:**
- `id`: integer (autoincrement)
- `option_id`: integer (FK → Option.id)
- `poll_id`: string (FK → Poll.id) — desnormalizado para queries de resultado
- `voted_at`: string (ISO 8601)

```javascript
// Vote
{ id: number, option_id: number, poll_id: string, voted_at: string }
```

### Diagrama de Relacionamento

```mermaid
erDiagram
    POLLS {
        text id PK
        text title
        text created_at
    }
    OPTIONS {
        integer id PK
        text poll_id FK
        text label
        integer position
    }
    VOTES {
        integer id PK
        integer option_id FK
        text poll_id FK
        text voted_at
    }

    POLLS ||--o{ OPTIONS : "tem"
    OPTIONS ||--o{ VOTES : "recebe"
    POLLS ||--o{ VOTES : "agrega"
```

---

## API Specification

```yaml
openapi: 3.0.0
info:
  title: Enquete API
  version: 1.0.0
  description: API REST para criação e votação de enquetes em sala de aula

servers:
  - url: http://localhost:3000
    description: Servidor local

paths:
  /api/polls:
    post:
      summary: Criar nova enquete
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [title, options]
              properties:
                title:
                  type: string
                  example: "Qual linguagem preferem?"
                options:
                  type: array
                  minItems: 2
                  items:
                    type: string
                  example: ["JavaScript", "Python", "Java"]
      responses:
        201:
          description: Enquete criada
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: string
                    format: uuid
                  link:
                    type: string
                    example: "/poll/abc-123"
        400:
          description: Dados inválidos

  /api/polls/{id}:
    get:
      summary: Buscar enquete por ID
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        200:
          description: Dados da enquete com opções
        404:
          description: Enquete não encontrada

  /api/polls/{id}/vote:
    post:
      summary: Registrar voto
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [optionId]
              properties:
                optionId:
                  type: integer
      responses:
        200:
          description: Voto registrado + Set-Cookie voted_{id}
        404:
          description: Enquete ou opção não encontrada
        409:
          description: Participante já votou

  /api/polls/{id}/results:
    get:
      summary: Buscar resultados com contagem e percentual
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        200:
          description: Resultados
          content:
            application/json:
              schema:
                type: object
                properties:
                  title:
                    type: string
                  options:
                    type: array
                    items:
                      type: object
                      properties:
                        label:
                          type: string
                        votes:
                          type: integer
                        percent:
                          type: number
        404:
          description: Enquete não encontrada
```

---

## Components

### 1. Express Server (`src/server.js`)

**Responsibility:** Entry point. Inicializa Express, registra middlewares (JSON, cookie-parser, static), monta rotas da API e sobe na porta 3000.

**Key Interfaces:**
- `GET /*` → serve `public/`
- `GET /poll/:id` → serve `public/poll.html`
- `/api/*` → delega para `src/routes/polls.js`

**Dependencies:** express, cookie-parser, src/db.js, src/routes/

### 2. Database Module (`src/db.js`)

**Responsibility:** Conexão SQLite, executa DDL no boot, exporta funções de acesso a dados.

**Key Interfaces:**
- `createPoll(title, options)` → UUID
- `getPoll(id)` → Poll + Options | null
- `registerVote(pollId, optionId)` → void
- `getResults(pollId)` → {title, options[{label, votes, percent}]} | null

**Dependencies:** better-sqlite3, uuid, data/polls.db

### 3. Polls Router (`src/routes/polls.js`)

**Responsibility:** 4 endpoints REST. Valida inputs, chama db.js, retorna JSON.

**Dependencies:** src/db.js, cookie-parser (via Express)

### 4. Página de Criação (`public/index.html` + `public/create.js`)

**Responsibility:** Formulário de criação. Campos dinâmicos, submit via fetch, redirect para /poll/{id}.

**Dependencies:** POST /api/polls

### 5. Página de Votação/Resultados (`public/poll.html` + `public/poll.js`)

**Responsibility:** Tela dual — votação OU resultados conforme cookie. Carrega dados, registra voto, exibe Chart.js.

**Dependencies:** GET /api/polls/:id, POST /api/polls/:id/vote, GET /api/polls/:id/results, Chart.js CDN

### Component Diagram

```mermaid
graph TD
    subgraph Browser
        Create["public/index.html\n+ create.js"]
        Poll["public/poll.html\n+ poll.js\n+ Chart.js CDN"]
    end

    subgraph "Express Server (localhost:3000)"
        Server["server.js\n(entry point)"]
        Router["routes/polls.js\n(API Router)"]
        DB["db.js\n(Data Access)"]
    end

    SQLite[("data/polls.db\nSQLite")]

    Create -->|"POST /api/polls"| Router
    Poll -->|"GET /api/polls/:id"| Router
    Poll -->|"POST /api/polls/:id/vote"| Router
    Poll -->|"GET /api/polls/:id/results"| Router
    Server -->|"monta"| Router
    Router -->|"chama"| DB
    DB -->|"lê/escreve"| SQLite
    Server -->|"serve static"| Create
    Server -->|"serve static"| Poll
```

---

## External APIs

N/A — sem integrações externas. Toda a aplicação é self-contained em localhost.

---

## Core Workflows

### Workflow 1: Criar Enquete

```mermaid
sequenceDiagram
    actor Professor
    participant Browser as Browser (index.html)
    participant Express as Express Server
    participant DB as db.js
    participant SQLite as polls.db

    Professor->>Browser: Preenche título + opções
    Professor->>Browser: Clica "Criar Enquete"
    Browser->>Express: POST /api/polls {title, options[]}
    Express->>Express: Valida input
    alt Validação falha
        Express-->>Browser: 400 {error: "mensagem"}
        Browser-->>Professor: Exibe erro no formulário
    else Validação OK
        Express->>DB: createPoll(title, options)
        DB->>SQLite: INSERT polls + options (transaction)
        SQLite-->>DB: OK
        DB-->>Express: {id: uuid}
        Express-->>Browser: 201 {id, link}
        Browser->>Browser: window.location = /poll/uuid
    end
```

### Workflow 2: Votar e Ver Resultado

```mermaid
sequenceDiagram
    actor Aluno
    participant Browser as Browser (poll.html)
    participant Express as Express Server
    participant DB as db.js
    participant SQLite as polls.db

    Aluno->>Browser: Acessa /poll/:id
    Browser->>Express: GET /api/polls/:id
    Express->>DB: getPoll(id)
    DB->>SQLite: SELECT poll + options
    SQLite-->>DB: dados
    DB-->>Express: {title, options[]}
    Express-->>Browser: 200

    Browser->>Browser: Verifica cookie voted_{id}
    alt Cookie existe
        Browser->>Express: GET /api/polls/:id/results
        Express-->>Browser: 200 resultados
        Browser-->>Aluno: Exibe gráfico Chart.js
    else Sem cookie
        Browser-->>Aluno: Exibe formulário de votação
        Aluno->>Browser: Seleciona opção + clica "Votar"
        Browser->>Express: POST /api/polls/:id/vote {optionId}
        Express->>Express: Verifica cookie no request
        alt Cookie presente (race condition)
            Express-->>Browser: 409
            Browser-->>Aluno: "Você já votou"
        else Sem cookie
            Express->>DB: registerVote(pollId, optionId)
            DB->>SQLite: INSERT votes
            SQLite-->>DB: OK
            Express-->>Browser: 200 + Set-Cookie: voted_{id}
            Browser->>Express: GET /api/polls/:id/results
            Express-->>Browser: 200 resultados
            Browser-->>Aluno: Exibe gráfico Chart.js
        end
    end
```

---

## Database Schema

```sql
CREATE TABLE IF NOT EXISTS polls (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS options (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id     TEXT NOT NULL,
    label       TEXT NOT NULL,
    position    INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (poll_id) REFERENCES polls(id)
);

CREATE TABLE IF NOT EXISTS votes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    option_id   INTEGER NOT NULL,
    poll_id     TEXT NOT NULL,
    voted_at    TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (option_id) REFERENCES options(id),
    FOREIGN KEY (poll_id)   REFERENCES polls(id)
);

CREATE INDEX IF NOT EXISTS idx_options_poll_id ON options(poll_id);
CREATE INDEX IF NOT EXISTS idx_votes_poll_id   ON votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_votes_option_id ON votes(option_id);
```

**Query de resultados:**

```sql
SELECT
    o.label,
    COUNT(v.id) AS votes,
    ROUND(COUNT(v.id) * 100.0 / NULLIF(total.cnt, 0), 1) AS percent
FROM options o
LEFT JOIN votes v ON v.option_id = o.id
CROSS JOIN (SELECT COUNT(*) AS cnt FROM votes WHERE poll_id = ?) AS total
WHERE o.poll_id = ?
GROUP BY o.id, o.label, o.position
ORDER BY o.position ASC;
```

---

## Frontend Architecture

### Component Architecture

```
public/
├── index.html    # Página de criação
├── poll.html     # Página de votação + resultados
├── create.js     # Lógica de criação
├── poll.js       # Lógica de votação/resultados
└── style.css     # Estilos globais
```

### State Management

```javascript
// Estado local via variáveis de módulo
const pollId   = window.location.pathname.split('/').pop();
const hasVoted = document.cookie.includes(`voted_${pollId}`);

function showVotingForm(poll)  { /* renderiza opções */ }
function showResults(results)   { /* renderiza Chart.js */ }
function showError(message)     { /* exibe erro */ }
```

### Routing

Server-side pelo Express:
```
GET /          → public/index.html
GET /poll/:id  → public/poll.html
GET /api/*     → API Router
```

### Frontend Services Layer

```javascript
async function apiPost(path, body) {
    const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error);
    }
    return res.json();
}

async function apiGet(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}
```

---

## Backend Architecture

### Service Architecture

```javascript
// src/server.js
const express      = require('express');
const cookieParser = require('cookie-parser');
const pollsRouter  = require('./routes/polls');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));
app.get('/poll/:id', (req, res) => res.sendFile('poll.html', { root: 'public' }));
app.use('/api/polls', pollsRouter);

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
```

### Database Architecture

```javascript
// src/db.js
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const db = new Database(path.join(__dirname, '../data/polls.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// DDL executado no boot
db.exec(`CREATE TABLE IF NOT EXISTS polls (...); ...`);

function createPoll(title, options) {
    const insert = db.transaction((title, opts) => {
        const id = uuidv4();
        db.prepare('INSERT INTO polls (id, title) VALUES (?, ?)').run(id, title);
        const stmt = db.prepare('INSERT INTO options (poll_id, label, position) VALUES (?, ?, ?)');
        opts.forEach((label, i) => stmt.run(id, label, i));
        return id;
    });
    return insert(title, options);
}

module.exports = { createPoll, getPoll, registerVote, getResults };
```

### Authentication

N/A — sem autenticação. Controle de voto via cookie:

```javascript
// routes/polls.js — POST /:id/vote
if (req.cookies[`voted_${id}`])
    return res.status(409).json({ error: 'Você já votou nesta enquete' });

// ... registra voto ...
res.cookie(`voted_${id}`, '1', { httpOnly: false, sameSite: 'Lax' })
   .json({ success: true });
```

---

## Unified Project Structure

```plaintext
enquete-app/
├── data/
│   └── polls.db              # SQLite — criado automaticamente (gitignored)
├── public/
│   ├── index.html            # Página de criação
│   ├── poll.html             # Página de votação + resultados
│   ├── create.js             # Lógica de criação
│   ├── poll.js               # Lógica de votação/resultados
│   └── style.css             # Estilos globais
├── src/
│   ├── server.js             # Entry point Express
│   ├── db.js                 # Data access layer
│   └── routes/
│       └── polls.js          # API Router — 4 endpoints
├── tests/
│   └── polls.test.js         # Testes unitários Jest
├── .gitignore                # node_modules/, data/polls.db
├── package.json
└── README.md
```

```json
{
  "scripts": {
    "start": "node src/server.js",
    "test":  "jest --testPathPattern=tests/"
  },
  "dependencies": {
    "better-sqlite3": "^9.0.0",
    "cookie-parser":  "^1.4.6",
    "express":        "^4.18.0",
    "uuid":           "^9.0.0"
  },
  "devDependencies": {
    "jest":      "^29.0.0",
    "supertest": "^6.0.0"
  }
}
```

---

## Development Workflow

### Prerequisites

```bash
node --version  # v18.x ou superior
npm --version   # 9.x ou superior
```

### Initial Setup

```bash
git clone <repo-url> enquete-app
cd enquete-app
npm install
npm start
# → http://localhost:3000
```

### Development Commands

```bash
npm start              # Inicia servidor
npm test               # Roda testes unitários
npx jest --watch       # Watch mode durante desenvolvimento
```

### Compartilhamento em Rede Local

```bash
# Windows — descobrir IP local
ipconfig
# → Ex: 192.168.1.100

# Alunos acessam via rede WiFi:
# http://192.168.1.100:3000/poll/{id}
```

### Environment Configuration

```bash
# Variáveis opcionais (.env)
PORT=3000           # padrão: 3000
DB_PATH=data/polls.db

# Nenhuma variável obrigatória — app sobe sem .env
```

---

## Deployment Architecture

**Frontend:** Servido pelo Express via `express.static('public')` — sem build step.

**Backend:** `npm start` na máquina do professor.

**Ambiente único:**

| Environment | URL | Purpose |
|-------------|-----|---------|
| Local | `http://localhost:3000` | Desenvolvimento e uso em sala de aula |
| Rede local | `http://{IP-local}:3000` | Acesso dos alunos via WiFi |

---

## Security and Performance

### Security Requirements

- **XSS Prevention:** Usar `textContent` (nunca `innerHTML`) para renderizar dados da API no DOM
- **SQL Injection:** Prevenido por prepared statements em todas as queries
- **CORS:** N/A — mesma origem (localhost:3000)
- **Cookie:** `sameSite: Lax`, `httpOnly: false` (necessário para leitura client-side)
- **PII:** Nenhum dado pessoal armazenado (NFR2)

### Performance Optimization

- **WAL Mode:** SQLite em WAL permite leituras concorrentes sem bloquear escritas
- **Índices:** 3 índices estratégicos em `poll_id` e `option_id`
- **Zero bundle:** Sem build step, sem transpilação — tempo de startup < 1s
- **Chart.js CDN:** Cacheado pelo browser após primeira carga

---

## Testing Strategy

### Testing Pyramid

```
     (sem E2E — fora do escopo MVP)
    /                               \
  (sem integração — fora do escopo)
 /                                   \
(sem frontend unit)        Backend Unit Tests ✅
                           Jest + supertest
```

### Test Organization

```
tests/
└── polls.test.js
    ├── POST /api/polls — happy path, título vazio, < 2 opções
    ├── GET /api/polls/:id — existente, inexistente
    ├── POST /api/polls/:id/vote — válido, duplo voto, optionId inválido
    └── GET /api/polls/:id/results — com votos, sem votos, inexistente
```

### Backend Test Example

```javascript
const request = require('supertest');
const express = require('express');
jest.mock('../src/db', () => require('./mocks/db.mock'));

const app = express();
app.use(express.json());
app.use(require('cookie-parser')());
app.use('/api/polls', require('../src/routes/polls'));

test('POST /api/polls cria enquete', async () => {
    const res = await request(app)
        .post('/api/polls')
        .send({ title: 'Qual linguagem?', options: ['JS', 'Python'] });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
});

test('POST /api/polls/:id/vote retorna 409 com cookie', async () => {
    const res = await request(app)
        .post('/api/polls/abc-123/vote')
        .set('Cookie', 'voted_abc-123=1')
        .send({ optionId: 1 });
    expect(res.status).toBe(409);
});
```

---

## Coding Standards

### Critical Rules

- **Prepared Statements Always:** `db.prepare('... WHERE id = ?').get(id)` — nunca concatenação SQL
- **textContent over innerHTML:** Renderizar dados da API sempre via `element.textContent`
- **Validação no Backend:** Toda validação existe no Express — frontend é apenas UX
- **Transação para operações compostas:** Múltiplas tabelas → `db.transaction()`
- **Cookie key consistente:** Sempre `voted_${pollId}` — backend e frontend
- **Sem process.env obrigatório:** Defaults hardcoded — app sobe sem .env

### Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Arquivos JS | kebab-case | `polls.js`, `db.js` |
| Funções | camelCase | `createPoll()`, `getResults()` |
| Rotas API | kebab-case | `/api/polls/:id/vote` |
| Tabelas SQLite | snake_case plural | `polls`, `options`, `votes` |
| Colunas SQLite | snake_case | `poll_id`, `voted_at` |
| Cookies | snake_case prefixado | `voted_{uuid}` |
| Variáveis JS | camelCase | `pollId`, `hasVoted` |
| Constantes | UPPER_SNAKE_CASE | `PORT`, `DB_PATH` |

---

## Error Handling Strategy

### Error Flow

```mermaid
sequenceDiagram
    participant FE as Frontend (JS)
    participant API as Express Router
    participant DB as db.js

    FE->>API: Request
    API->>API: Valida input
    alt Input inválido
        API-->>FE: 400 {error: "mensagem"}
        FE-->>FE: element.textContent = err.message
    else Input válido
        API->>DB: operação
        alt null (não encontrado)
            API-->>FE: 404 {error: "não encontrada"}
        else exceção
            API-->>FE: 500 {error: "Erro interno"}
        else sucesso
            API-->>FE: 200/201 {dados}
            FE-->>FE: renderiza UI
        end
    end
```

### Error Response Format

```javascript
{ error: string }  // formato único para todos os erros

// Exemplos:
{ error: "Título é obrigatório" }         // 400
{ error: "Enquete não encontrada" }        // 404
{ error: "Você já votou nesta enquete" }   // 409
{ error: "Erro interno do servidor" }      // 500
```

### Backend Error Handling

```javascript
router.post('/', (req, res) => {
    if (!title?.trim())
        return res.status(400).json({ error: 'Título é obrigatório' });
    try {
        const id = db.createPoll(title, options);
        res.status(201).json({ id, link: `/poll/${id}` });
    } catch (err) {
        console.error('[POST /api/polls]', err.message);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});
```

### Frontend Error Handling

```javascript
try {
    await apiPost(`/api/polls/${pollId}/vote`, { optionId });
    await renderResults();
} catch (err) {
    errorEl.textContent = err.message || 'Erro inesperado.';
}
```

---

## Monitoring and Observability

**Stack:** Console logs no terminal — adequado para uso educacional em localhost.

```javascript
// src/server.js — log de requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Inicialização
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
```

Ferramentas de APM, error tracking ou logging estruturado estão fora do escopo MVP.

---

## Checklist Results Report

### Executive Summary

- **Completude da Arquitetura:** ~90%
- **Adequação ao MVP:** ✅ Just Right
- **Prontidão para Implementação:** Ready

### Category Analysis

| Category | Status | Notes |
|----------|--------|-------|
| High Level Architecture | PASS | Diagrama claro, padrões definidos |
| Tech Stack | PASS | Stack mínima e completa |
| Data Models | PASS | 3 entidades, ERD definido |
| API Specification | PASS | 4 endpoints com OpenAPI 3.0 |
| Components | PASS | 5 componentes com interfaces claras |
| Core Workflows | PASS | 2 fluxos principais com sequence diagrams |
| Database Schema | PASS | DDL completo + queries otimizadas |
| Frontend Architecture | PASS | Padrões vanilla JS definidos |
| Backend Architecture | PASS | Express + SQLite patterns documentados |
| Project Structure | PASS | 7 arquivos, estrutura flat |
| Development Workflow | PASS | npm install + npm start |
| Security & Performance | PASS | XSS, SQL injection, WAL mode |
| Testing Strategy | PASS | Jest + supertest, casos documentados |
| Coding Standards | PASS | 6 regras críticas + naming conventions |
| Monitoring | PASS | Console logs adequados ao contexto |

### Final Decision

**✅ READY FOR IMPLEMENTATION** — Arquitetura completa e consistente com o PRD. O @dev pode iniciar a implementação pela Story 1.1 (Project Setup).

---

## Next Steps

### Dev Prompt

> @dev: Revise `docs/architecture.md` e implemente a Aplicação de Enquete seguindo exatamente a arquitetura definida. Comece pela Story 1.1 (Project Setup) em `docs/prd.md`. Stack: Node.js 18+ + Express 4.x + better-sqlite3 9.x + HTML/CSS/JS puro + Chart.js CDN. Estrutura de pastas em `enquete-app/`. Siga as 6 regras críticas de coding standards.

---

*Arquitetura gerada por Aria (Architect Agent) — AIOX v2.0*
*Baseada no PRD de Morgan (PM Agent) — 2026-03-17*
