# docs/testing

Templates reutilizáveis de QA e de prompts para LLM.

| Arquivo | Quando usar |
|---|---|
| [`feature-test-plan.template.md`](./feature-test-plan.template.md) | Ao iniciar uma feature nova. Esboce critérios de aceite, cenários e riscos antes de codar. |
| [`qa-checklist.template.md`](./qa-checklist.template.md) | Antes de declarar uma feature pronta. Garante que estados, a11y, responsividade e regressões foram considerados. |
| [`bug-report.template.md`](./bug-report.template.md) | Sempre que encontrar um bug (testando ou explorando). Substitui o "vou anotar depois". |
| [`llm-review-prompt.md`](./llm-review-prompt.md) | Para usar com Claude/Codex revisando um diff sob ótica de QA. Cole o prompt, anexe o diff. |
| [`llm-scenario-generator-prompt.md`](./llm-scenario-generator-prompt.md) | Para gerar cenários Playwright a partir da descrição de uma feature. |

Todos os templates são curtos, operacionais e pensados para copy-paste.
Quando uma seção não se aplica, escreva "n/a" — **não delete**. A
sensação de completude estrutural ajuda quem lê depois.

Veja também: [`../../TESTING_WORKFLOW.md`](../../TESTING_WORKFLOW.md).
