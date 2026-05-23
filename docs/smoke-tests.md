# Smoke Tests

Lista de fluxos críticos que **devem** ser verificados após qualquer
deploy de produção (e idealmente após deploys em staging também).

> **Status atual:** PENDÊNCIA OBRIGATÓRIA.
>
> Este projeto ainda não tem código de aplicação. Quando os primeiros
> fluxos forem implementados, atualize este arquivo com smoke tests
> concretos (comandos, URLs, payloads, asserts mínimos) substituindo os
> placeholders genéricos abaixo.

---

## Cobertura Mínima Esperada Por Categoria

Quando aplicável ao escopo do produto, todos os itens abaixo devem ter
smoke test concreto e curto (≤ 5 min do início ao fim):

- [ ] **Autenticação / login** — login válido, login inválido, logout.
- [ ] **Tela ou endpoint principal** — abre, carrega dados, responde no
      tempo esperado.
- [ ] **CRUD de entidade crítica** — criar, ler, atualizar, deletar com
      validação básica.
- [ ] **Filtros e paginação** — busca por filtro principal; segunda
      página devolve dados diferentes.
- [ ] **Exportações / importações** — exportar um pequeno conjunto;
      importar um arquivo conhecido sem erro.
- [ ] **Integrações externas** — healthcheck de cada integração
      configurada.
- [ ] **Rotinas de background** — fila de jobs processa um job de teste
      em até X minutos.
- [ ] **Fluxos financeiros / operacionais sensíveis** — operação de
      valor mínimo com confirmação de idempotência.
- [ ] **Permissões / acesso por perfil** — usuário sem permissão recebe
      403; admin acessa rota restrita.
- [ ] **Migrations** — schema atual reflete o esperado
      (`pg_dump --schema-only` diff, ou equivalente).
- [ ] **Healthcheck de APIs externas** — endpoint `/health` retorna OK
      e mostra status de dependências.

---

## Formato Recomendado Por Smoke Test

Quando substituir cada placeholder, use este formato:

```markdown
### <nome do fluxo>

- **Objetivo:** o que este teste valida.
- **Pré-condição:** estado necessário (usuário de teste, feature flag,
  ambiente).
- **Passos:**
  1. ...
  2. ...
- **Resultado esperado:** o que deve acontecer (HTTP code, texto, log,
  evento).
- **Tempo limite:** N segundos.
- **Em caso de falha:** ação imediata (página oncall, rollback, ticket).
```

---

## Onde Rodar

- **Local / dev:** opcional, útil ao desenvolver.
- **CI:** smoke tests "rápidos" como parte do job de E2E quando houver
  ambiente disponível.
- **Staging:** todos os smoke tests, após cada deploy de staging.
- **Produção:** todos os smoke tests, após cada deploy de produção
  (`docs/deploy-policy.md` § Pós-Deploy).

---

## Quando Atualizar Este Arquivo

- Ao implementar um novo fluxo crítico.
- Ao alterar um fluxo existente de forma incompatível.
- Ao identificar regressão em produção que poderia ter sido pega por
  smoke test (registrar e adicionar).

---

## Pendência

> Implementar smoke tests concretos é obrigatório antes de declarar o
> projeto "saneado" (ver `ENGINEERING_WORKFLOW.md` § 10.5).
