# tests/e2e

Testes end-to-end com Playwright.

## Como rodar

```bash
# Rodar tudo (chromium-only por padrão)
npm run test:e2e

# Modo UI (mais rico, ótimo durante autoria)
npm run test:e2e:ui

# Em browser visível (headed)
npm run test:e2e:headed

# Debug passo a passo
npm run test:e2e:debug

# Abrir o último relatório HTML
npm run test:e2e:report

# Gravar um teste pelo codegen
npm run test:e2e:codegen -- http://localhost:3000
```

## Estrutura

```
tests/e2e/
├── README.md
├── smoke.spec.ts            # runtime smoke — não exige servidor
├── _critical.fixme.spec.ts  # âncoras dos fluxos críticos (todos fixme)
├── fixtures/
│   ├── README.md
│   └── test.fixture.ts      # importe `test, expect` daqui
└── helpers/
    ├── README.md
    └── selectors.ts         # data-testid, waitStable, firstVisible
```

## Convenções

- **Sempre** importe `test, expect` de `tests/e2e/fixtures/test.fixture.ts`,
  não direto de `@playwright/test`.
- **Sempre** prefira `page.getByTestId(...)` ou `page.getByRole(...)` ao
  invés de classes CSS ou hierarquia de DOM.
- Um arquivo por feature/fluxo, com nome no padrão `<feature>.spec.ts`.
- Use `test.describe('<feature>', () => { ... })` para agrupar.
- Cenários alternativos e edge cases ficam no mesmo arquivo, em
  describes separados (`test.describe('<feature> — erros', ...)`).

Veja `TESTING_WORKFLOW.md` para o playbook completo.

## Quando o produto existir

1. Substitua `test.fixme(...)` em `_critical.fixme.spec.ts` por testes
   reais, movendo para `<area>.spec.ts`.
2. Descomente o bloco `webServer` em `playwright.config.ts` para subir o
   servidor de dev automaticamente.
3. Ajuste `BASE_URL` (env ou config) para a URL real do dev server.
