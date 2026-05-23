# Testing Workflow

Playbook oficial de testes deste projeto. Aplica-se a pessoas e agentes
de IA (Claude, Codex). Em caso de conflito com instruções informais,
este documento prevalece.

Leia também:
[`ENGINEERING_WORKFLOW.md`](./ENGINEERING_WORKFLOW.md),
[`AGENTS.md`](./AGENTS.md),
[`CLAUDE.md`](./CLAUDE.md),
templates em [`docs/testing/`](./docs/testing/).

---

## 1. Objetivo

Garantir que mudanças entrem em produção com **risco controlado**, sem
que isso vire fricção excessiva. Priorizamos cobertura **dos fluxos
críticos** — não cobertura por cobertura.

Três promessas que os testes devem honrar:

1. **Detectar regressões nos fluxos críticos** antes do merge.
2. **Dar a humanos e agentes de IA um critério objetivo** de "pronto".
3. **Servir de documentação executável** do comportamento esperado.

---

## 2. Filosofia (pragmática, não dogmática)

Adotamos uma **pirâmide invertida pragmática**:

- **Maior peso em E2E (Playwright)** dos fluxos críticos.
- Testes unitários e de integração entram conforme a dor real (lógica
  de negócio complexa, edge cases, módulos puros).
- **Não** perseguimos métrica de cobertura percentual. Perseguimos
  cobertura dos fluxos que, se quebrarem, afetam usuário ou operação.

> "Se o fluxo quebra e ninguém reclama, ele não precisava do teste.
> Se ninguém roda o teste, ele não existe."

---

## 3. Papel Do Playwright

Playwright é a ferramenta **oficial** de testes E2E neste projeto.

- Roda contra um browser real (chromium por padrão).
- Cobre o fluxo do usuário ponta a ponta (rede, render, interação).
- É a única ferramenta cuja falha **bloqueia merge** automaticamente
  via CI.

Outras ferramentas (vitest, jest, etc.) podem ser introduzidas
conforme a stack evoluir; quando entrarem, este documento será
atualizado.

---

## 4. Teste Automatizado vs. Teste Guiado Por LLM

Os dois se complementam.

### 4.1 Teste Automatizado (Playwright)

- Determinístico, repetível, executável por CI.
- Cobre **comportamento contratual**: "se A acontecer, B deve aparecer".
- Foco em **fluxos críticos** e em **regressões já vistas**.

### 4.2 Teste Guiado Por LLM (Claude/Codex)

- Não substitui o automatizado; **amplia** o que ele cobre.
- Útil para **exploração**, **casos não óbvios**, **revisão de risco**.
- O agente atua como QA analista, usando prompts em
  [`docs/testing/`](./docs/testing/).

Quando usar cada um:

| Situação | Use |
|---|---|
| Validar que login funciona em todo deploy | Playwright |
| Descobrir edge cases que não pensamos | LLM |
| Garantir que o botão "Salvar" cria registro | Playwright |
| Avaliar se a mensagem de erro está clara | LLM (+ revisão humana) |
| Checar regressão antes de merge | Playwright (CI) |
| Revisar um diff sob ótica de QA | LLM |

---

## 5. O Que É Um "Fluxo Crítico"

Um fluxo é crítico quando ele tem **pelo menos um** destes atributos:

1. **Afeta receita** — pagamento, conversão, assinatura.
2. **Afeta segurança/permissão** — login, logout, controle de acesso.
3. **Afeta dados do usuário** — criação, edição, exclusão de registros.
4. **Tem alta frequência de uso** — quem usa todo dia.
5. **Quebra silenciosa custa caro** — falhas que o usuário não percebe
   mas geram dado errado.

Listagem viva dos fluxos críticos deste projeto:
[`tests/e2e/_critical.fixme.spec.ts`](./tests/e2e/_critical.fixme.spec.ts).
Cada teste `fixme` ali é um contrato a ser preenchido quando a feature
existir.

---

## 6. Como Rodar Os Testes

Pré-requisitos: `npm install` + `npm run test:e2e:install` (chromium).

```bash
# Roda tudo (chromium, headless, paralelo)
npm run test:e2e

# Modo UI (ótimo durante a autoria — pode pausar, inspecionar, re-rodar)
npm run test:e2e:ui

# Browser visível
npm run test:e2e:headed

# Debug com inspector
npm run test:e2e:debug

# Abrir relatório HTML do último run
npm run test:e2e:report

# Rodar UM arquivo
npx playwright test tests/e2e/smoke.spec.ts

# Rodar UM teste por nome
npx playwright test -g "renderiza conteúdo inline"

# Gravar um teste (codegen)
npm run test:e2e:codegen -- http://localhost:3000
```

Variáveis úteis:

- `BASE_URL=http://localhost:5173 npm run test:e2e`
- `CI=1 npm run test:e2e` (ativa retries=2, workers=1, forbidOnly).

---

## 7. Como Escrever Novos Testes

1. **Importe sempre** a partir do fixture central:
   ```ts
   import { test, expect } from './fixtures/test.fixture';
   ```
2. **Prefira `getByTestId` e `getByRole`** a classes ou texto frágil.
3. **Um arquivo por feature**, com `test.describe` agrupando cenários.
4. **Nome descritivo** no teste: explique o esperado, não a mecânica.
   - Ruim: `test('clica botão', ...)`.
   - Bom: `test('login com senha errada mostra erro vinculado ao campo', ...)`.
5. **Asserções específicas** (não `toBeTruthy()`). Use `toHaveText`,
   `toBeVisible`, `toHaveURL`, etc.
6. **Sem `sleep`/`waitForTimeout` fixos** salvo último recurso. Use
   `expect(...).toPass()` ou esperas baseadas em estado.
7. **Isolamento**: cada teste pode rodar sozinho. Sem ordem implícita.

### Onde colocar

| Tipo | Caminho |
|---|---|
| E2E de uma feature `<area>` | `tests/e2e/<area>.spec.ts` |
| Smoke runtime | `tests/e2e/smoke.spec.ts` |
| Âncoras (fixme) | `tests/e2e/_critical.fixme.spec.ts` |
| Page Object grande | `tests/e2e/pages/<area>.page.ts` |
| Fixture compartilhada | `tests/e2e/fixtures/<nome>.fixture.ts` |
| Helper compartilhado | `tests/e2e/helpers/<nome>.ts` |

### Como nomear

- Arquivo: `<feature>.spec.ts` em kebab-case (`pedido-cancelamento.spec.ts`).
- Describes: nome de domínio em português (`'autenticação'`,
  `'pedidos — cancelamento'`).
- Testes: frase que descreve o resultado esperado.

---

## 8. Como Analisar Falhas

1. Rode com relatório:
   ```bash
   npm run test:e2e
   npm run test:e2e:report
   ```
2. No HTML report, abra o teste que falhou e veja:
   - **screenshot** no momento da falha
   - **trace** (linha do tempo de ações, request/responses, DOM)
   - **video** (se a falha ocorreu em retry)
3. Para reproduzir local:
   ```bash
   npx playwright test -g "<nome do teste>" --headed
   ```
4. Para entrar no inspetor passo a passo:
   ```bash
   npx playwright test -g "<nome do teste>" --debug
   ```
5. Se o teste é flaky (passa às vezes), **não retry como fix**.
   Reproduza e corrija a causa (race, espera ruim, ordem).

---

## 9. Como Registrar Bugs Encontrados

Use o template em
[`docs/testing/bug-report.template.md`](./docs/testing/bug-report.template.md).

Mínimo aceitável:

- **Resumo** (uma linha).
- **Como reproduzir** (passos numerados).
- **Resultado observado** vs. **esperado**.
- **Ambiente** (browser, OS, env).
- **Anexos** (screenshot, trace, vídeo, link do report).
- **Regressão?** sim/não/desconhecido + último estado conhecido bom.

Se o bug foi encontrado por um teste automático, anexar o link da
execução do CI.

---

## 10. Critérios Mínimos De "Pronto"

Antes de marcar uma tarefa como concluída:

- [ ] Há **critério de aceite testável** escrito (não na cabeça).
- [ ] Fluxos críticos afetados têm cobertura E2E (ou ticket
      registrado se a cobertura ficar para depois — com justificativa).
- [ ] Os testes existentes continuam verdes (`npm run test:e2e`).
- [ ] Os testes novos não dependem de timing/sleeps.
- [ ] PR descreve **o que** foi testado e **como** validar manualmente.
- [ ] Estado vazio, erro e loading foram validados quando aplicáveis.

---

## 11. Como Claude E Codex Devem Usar Os Testes

Regras operacionais (idênticas em `AGENTS.md` e `CLAUDE.md`):

1. **Toda feature nova começa pelos critérios de aceite testáveis.**
   Use [`docs/testing/feature-test-plan.template.md`](./docs/testing/feature-test-plan.template.md).
2. **Antes de implementar**, esboce os cenários: principais,
   alternativos, edge cases.
3. **Ao final**, proponha cenários Playwright (mesmo que ainda como
   `test.fixme`). Use [`docs/testing/llm-scenario-generator-prompt.md`](./docs/testing/llm-scenario-generator-prompt.md).
4. **Antes de declarar pronto**, rode `npm run test:e2e` localmente
   e cole o resumo no PR.
5. **Em PR de outro agente**, atue como QA: use
   [`docs/testing/llm-review-prompt.md`](./docs/testing/llm-review-prompt.md)
   para inspecionar o diff sob ótica de regressão.
6. **Falhas exploratórias** (a UI ficou em estado estranho, mensagem
   confusa) viram entrada em `docs/testing/bug-report.template.md`,
   não silêncio.

---

## 12. Checklists

### 12.1 Checklist De Validação De Feature

- [ ] Critérios de aceite escritos (testáveis).
- [ ] Cenários principais com teste E2E.
- [ ] Pelo menos um cenário negativo (erro/permissão/dado inválido).
- [ ] Estados vazio/loading/erro/sucesso validados.
- [ ] Acessibilidade básica: foco visível, teclado, contraste.
- [ ] Sem regressão nos fluxos adjacentes (`npm run test:e2e`).
- [ ] Documentação afetada atualizada.

### 12.2 Checklist De Regressão

- [ ] Rodei todos os E2E do projeto.
- [ ] Validei manualmente os fluxos próximos ao código mudado.
- [ ] Verifiquei estados de erro reais (não só caminho feliz).
- [ ] Verifiquei mobile, se o produto tiver mobile.
- [ ] Conferi performance perceptível (sem regressão visível).

### 12.3 Checklist Para PR

- [ ] PR descreve **o que muda** e **por quê** (linkando issue).
- [ ] Lista os fluxos impactados.
- [ ] Mostra **como o autor testou** (passos + screenshots).
- [ ] CI verde (incluindo job de Playwright quando existir).
- [ ] Plano de rollback presente se afeta produção.
- [ ] Sem TODOs vagos; pendências viraram tickets.

---

## 13. Erros Comuns A Evitar

- **Seletor frágil**: `page.locator('.btn-primary > span:nth-child(2)')`.
  Use `getByTestId('save')` ou `getByRole('button', { name: 'Salvar' })`.
- **Texto sensível a I18n**: testar por texto literal que muda com
  idioma. Use testid ou role.
- **Timing fixo**: `await page.waitForTimeout(2000)`. Use esperas
  baseadas em estado.
- **Teste que depende de outro teste**: ordem é implícita e quebra.
  Cada teste deve preparar e limpar seu estado.
- **Mock de tudo**: E2E deve exercitar o sistema real até onde for
  viável; mocks só nas bordas externas (terceiros lentos/caros).
- **`if/else` no teste**: condicional esconde flakiness. Decida o
  estado esperado e asserte direto.
- **Cobertura por cobertura**: 100 testes triviais que ninguém roda
  valem menos que 5 testes dos fluxos críticos.
- **Pular `--no-verify`**: nunca passe por cima dos hooks/CI para
  destravar. Corrija a causa.

---

## 14. Como Tornar A Interface Testável

Diretrizes que se aplicam ao código de produto (não ao teste):

1. **`data-testid`** nos pontos de interação chave:
   `<button data-testid="save-pedido">Salvar</button>`.
2. **Texto consistente em CTAs** (não muda a cada release).
3. **Estados expostos no DOM** quando possível
   (`<button aria-busy="true">`, `<div role="alert">`).
4. **Mensagens de erro visíveis** próximas ao campo, com
   `aria-describedby` apontando para a mensagem.
5. **URLs estáveis e semânticas** (`/pedidos/123` em vez de
   `?id=123#tab=info`).
6. **Sem `Math.random()` em IDs visíveis** — quebra screenshot e
   asserts.
7. **Sem dependência exclusiva de cor** para indicar estado.

---

## 15. Cobertura Atual

| Área | Status |
|---|---|
| Smoke do runtime | OK (2 testes em `smoke.spec.ts`) |
| Autenticação | Pendente (4 fixme) |
| Navegação | Pendente (3 fixme) |
| CRUD principal | Pendente (4 fixme) |
| Busca/filtro | Pendente (3 fixme) |
| Formulários | Pendente (3 fixme) |
| Estados (vazio/loading/erro/sucesso) | Pendente (4 fixme) |
| Permissões | Pendente (2 fixme) |
| Acessibilidade básica | Pendente (2 fixme) |

Atualize esta tabela ao implementar/desimplementar coberturas.

---

## 16. Próximos Passos

1. Quando uma feature for implementada, abrir o `fixme`
   correspondente em `_critical.fixme.spec.ts`, mover para o spec
   dedicado e escrever o teste real.
2. Descomentar `webServer` em `playwright.config.ts` quando houver
   `npm run dev`.
3. Avaliar adicionar `firefox`/`webkit` ao `projects` quando a base
   E2E estiver estável.
4. Avaliar adicionar testes unitários (vitest/jest) conforme a
   complexidade da lógica de negócio crescer.
5. Integrar Playwright ao CI (`.github/workflows/ci.yml`) — o CI
   defensivo atual já roda `npm test` se existir; basta o script
   `test` ficar como `playwright test`, o que já está configurado.
