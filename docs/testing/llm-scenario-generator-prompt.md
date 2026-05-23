# Prompt — LLM Gerador De Cenários Playwright

Cole este prompt em uma sessão de Claude ou Codex para gerar **cenários
Playwright** a partir da descrição de uma feature. Substitua `{...}` pelo
contexto real.

---

## Início Do Prompt

Você está atuando como **engenheiro de QA + autor de testes Playwright**
deste projeto. Sua tarefa é propor specs E2E para a feature descrita
abaixo, seguindo as convenções do repositório.

### Contexto do projeto

- Playbook: `TESTING_WORKFLOW.md`
- Specs vivem em `tests/e2e/<feature>.spec.ts`.
- Importe sempre de `tests/e2e/fixtures/test.fixture.ts`:
  ```ts
  import { test, expect } from './fixtures/test.fixture';
  ```
- Seletores: prefira `page.getByTestId('foo')` ou
  `page.getByRole('button', { name: 'Salvar' })`.
- Sem `waitForTimeout(N)` fixo. Espere por estado.
- Cada teste deve ser isolado e descritivo no nome.
- Quando o teste depende de feature ainda não implementada, use
  `test.fixme(...)` como contrato.

### Feature

- Nome: `{nome curto}`
- Objetivo: `{para que serve, do ponto de vista do usuário}`
- Telas/rotas envolvidas: `{listar}`
- Estados visíveis previstos: `{normal / vazio / loading / erro / sucesso}`
- Permissões: `{quem pode usar}`
- data-testid já existentes (se algum): `{listar}`
- Critérios de aceite resumidos: `{listar do plano de testes}`

### O Que Quero De Volta

Responda em PT-BR em 3 partes.

#### 1. Inventário de cenários

Liste em tópicos, agrupados por: principal, alternativo, edge, erro,
permissão, a11y. Cada item:
`<descrição curta> | <criticidade alta/média/baixa> | <observação se houver>`.

#### 2. Spec Playwright

Um único bloco de código TypeScript pronto para colar em
`tests/e2e/<feature>.spec.ts`. Regras:

- Inclua todos os imports necessários a partir do fixture central.
- Use `test.describe` para agrupar por área (`'<feature> — caminho feliz'`,
  `'<feature> — erros'`, etc.).
- Cenários para os quais a feature já existe → `test(...)` com asserts
  específicos (sem TODO genérico).
- Cenários que dependem de algo ainda não pronto → `test.fixme(...)`
  com nome claro do que testar.
- Sem `try/catch` ao redor de asserts. Sem `if/else` no corpo do teste.
- Use comentários **apenas** quando explicam um "porquê" não óbvio.

#### 3. Notas de implementação

- testids que você sugere o time adicionar no produto (lista
  `data-testid="..."` + onde).
- Pré-condições que o teste precisa (usuário autenticado, dado
  semeado).
- Riscos de flakiness e como mitigar.

**Não** invente rotas/URLs/dados que não foram informados. Se faltar
informação, **pergunte** em vez de inventar.

## Fim Do Prompt

---

## Exemplo de saída esperada (resumo)

```ts
import { test, expect } from './fixtures/test.fixture';

test.describe('pedido — cancelamento', () => {
  test('usuário autor cancela pedido em rascunho', async ({ page }) => {
    await page.goto('/pedidos/123');
    await page.getByTestId('cancelar-pedido').click();
    await page.getByTestId('confirmar-cancelamento').click();
    await expect(page.getByTestId('status')).toHaveText('Cancelado');
  });

  test.fixme('admin cancela pedido já enviado', async () => {});

  test('usuário não-autor não vê botão de cancelar', async ({ page }) => {
    // ...
  });
});
```

Adapte e cole no arquivo apropriado. Antes de commitar, rode:

```bash
npm run test:e2e -- tests/e2e/<feature>.spec.ts
```
