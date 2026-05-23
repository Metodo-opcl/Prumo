# tests/e2e/fixtures

Fixtures customizadas estendendo o `test` do Playwright.

Hoje há apenas o re-export padrão em `test.fixture.ts`. Adicione aqui
fixtures que apareçam em muitos testes — usuários autenticados, dados
semeados, mocks compartilhados.

Padrão recomendado: um arquivo por fixture lógica
(`authenticated-user.fixture.ts`, `seeded-records.fixture.ts`, ...) e
um `test.fixture.ts` central que compõe todas.

Ver exemplos: https://playwright.dev/docs/test-fixtures
