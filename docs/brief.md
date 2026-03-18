# Project Brief: Aplicação de Enquete

**Data:** 2026-03-17
**Status:** Draft
**Autor:** Atlas (Analyst Agent)

---

## Executive Summary

Aplicação web simples para criação e votação de enquetes, voltada para uso educacional em sala de aula presencial. O criador define o nome da enquete e as opções de voto, compartilha via link único, e os participantes votam sem necessidade de cadastro. Após votar, cada participante visualiza um gráfico com os resultados. Cada participante pode votar apenas uma vez (controle por sessão/cookie).

- **Problema:** Votação manual em sala de aula (levantar mão, papel) é difícil de quantificar e não oferece feedback visual imediato
- **Solução:** Ferramenta web leve, sem login, acessível via link, com resultado gráfico instantâneo
- **Público:** Professores (criadores) e alunos (participantes)

---

## Problem Statement

Professores que conduzem dinâmicas em sala de aula presencial não têm uma ferramenta rápida, sem cadastro e sem custo para coletar votos e mostrar resultados visualmente de forma imediata. Ferramentas existentes como Google Forms ou Mentimeter exigem cadastro ou são pagas.

**Impacto:**
- Votações manuais consomem tempo e não geram registro visual
- Participantes não veem o resultado agregado da turma em tempo real
- Ferramentas complexas criam fricção desnecessária para uso pontual

---

## Proposed Solution

Aplicação web com stack leve (HTML/CSS/JS + Node.js + SQLite) que permite:
1. Criar uma enquete com nome e opções em segundos
2. Compartilhar via link único gerado automaticamente
3. Votar com um clique, sem cadastro
4. Ver o resultado em gráfico imediatamente após votar

**Diferencial:** Zero fricção — sem login, sem instalação, funciona no browser.

---

## Target Users

### Segmento Primário: Criador (Professor/Facilitador)
- Conduz dinâmicas em sala de aula presencial
- Acessa pelo computador
- Precisa de ferramenta rápida e sem cadastro
- Compartilha o link com os alunos via projetor ou chat

### Segmento Secundário: Participante (Aluno)
- Acessa via link pelo computador
- Vota em segundos
- Quer ver o resultado da turma após votar

---

## Goals & Success Metrics

### Objetivos
- Reduzir o tempo de coleta de votos em sala de aula
- Eliminar a necessidade de votação manual
- Oferecer feedback visual imediato aos participantes

### Métricas de Sucesso do Usuário
- Criador consegue criar e compartilhar uma enquete em menos de 1 minuto
- Participante consegue votar em menos de 30 segundos
- Gráfico de resultados exibido imediatamente após o voto

### KPIs
- Tempo médio de criação de enquete: < 60 segundos
- Taxa de conclusão de voto: > 90% dos que acessam o link
- Erros de duplo voto: 0 (por sessão)

---

## MVP Scope

### Core Features (Must Have)

- **Criar enquete:** Formulário com nome da enquete e opções de voto adicionadas dinamicamente
- **Link único:** Gerado automaticamente ao criar a enquete
- **Votar:** Participante acessa pelo link, escolhe uma opção, 1 voto por participante (sessão/cookie)
- **Gráfico de resultados:** Exibido imediatamente após o voto (barras ou pizza, estático)
- **Página de resultados:** Criador pode ver os resultados a qualquer momento via link

### Fora do Escopo do MVP

- QR Code para compartilhamento
- Data de expiração da enquete
- Autenticação / login
- Atualização de resultados em tempo real (WebSocket)
- Editar ou excluir enquete
- Encerramento manual da enquete
- Responsividade mobile

### MVP Success Criteria

Criador consegue criar uma enquete, compartilhar o link, receber votos de múltiplos participantes e visualizar o gráfico de resultados — tudo sem nenhum cadastro ou login.

---

## Technical Considerations

### Stack

- **Frontend:** HTML, CSS, JavaScript puro (sem frameworks)
- **Backend:** Node.js com API REST simples
- **Banco de dados:** SQLite (arquivo local, persistência entre reinicializações)
- **Hospedagem:** Localhost (uso local, sem deploy em nuvem no MVP)

### Arquitetura de Alto Nível

```
/
├── public/          # HTML, CSS, JS do frontend
├── src/
│   ├── server.js    # Servidor Node.js (Express ou http nativo)
│   ├── db.js        # Conexão e queries SQLite
│   └── routes/      # Rotas da API
├── data/
│   └── polls.db     # Banco SQLite
└── package.json
```

### Rotas da API (sugestão)

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | /api/polls | Criar nova enquete |
| GET | /api/polls/:id | Buscar enquete por ID |
| POST | /api/polls/:id/vote | Registrar voto |
| GET | /api/polls/:id/results | Buscar resultados |

### Considerações de Segurança

- Controle de 1 voto por cookie/sessão (limitação aceita para MVP)
- Sem dados sensíveis — não há PII armazenado

---

## Constraints & Assumptions

### Restrições

- **Orçamento:** Zero — sem serviços pagos
- **Timeline:** A definir
- **Infraestrutura:** Localhost apenas
- **Técnico:** Sem frameworks frontend, stack mínima

### Assumptions

- Usuários acessam via computador com browser moderno
- Rede local disponível para compartilhamento do link
- Limpeza de cookies é considerada comportamento aceitável (risco de duplo voto aceito)
- Não há requisito de escala (uso em sala de aula, poucos participantes simultâneos)

---

## Risks & Open Questions

### Riscos (aceitos para MVP)

- **Duplo voto via limpeza de cookie:** Aceitável no contexto educacional
- **Concorrência no SQLite:** Mitigável com queries atômicas
- **Perda de dados:** SQLite em arquivo — persiste entre reinicializações do servidor

### Questões Abertas (pós-MVP)

- O criador precisa encerrar a enquete manualmente?
- Resultados visíveis para qualquer pessoa com o link, ou apenas para quem votou?
- Listagem de enquetes criadas?

---

## Post-MVP Vision

### Fase 2
- QR Code para compartilhamento
- Data de expiração da enquete
- Encerramento manual pelo criador
- Gráfico em tempo real (WebSocket)

### Fase 3
- Autenticação para gerenciar múltiplas enquetes
- Histórico de enquetes criadas
- Exportar resultados (CSV/PDF)
- Responsividade mobile

---

## Next Steps

1. Handoff para **@pm** criar o PRD com base neste brief
2. **@architect** definir arquitetura detalhada e estrutura de pastas
3. **@sm** criar stories de desenvolvimento
4. **@dev** iniciar implementação

---

*Este Project Brief foi gerado pelo Atlas (Analyst Agent) — AIOX v2.0*
*Handoff: Este brief fornece o contexto completo para criação do PRD pelo @pm.*
