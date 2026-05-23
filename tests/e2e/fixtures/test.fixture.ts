import { test as base, expect } from '@playwright/test';

/**
 * Fixture base do projeto.
 *
 * Hoje apenas re-exporta `test` e `expect` do Playwright. Conforme o
 * produto crescer, estenda aqui para acoplar dependências comuns aos
 * testes (usuários autenticados, seed de dados, mocks, etc.).
 *
 * Padrão de extensão:
 *
 *   type MyFixtures = { adminUser: User };
 *   export const test = base.extend<MyFixtures>({
 *     adminUser: async ({}, use) => {
 *       const user = await seedAdmin();
 *       await use(user);
 *       await cleanupUser(user.id);
 *     },
 *   });
 *
 * Importe sempre daqui (não do '@playwright/test' diretamente) para que
 * as fixtures personalizadas fiquem disponíveis em todos os specs:
 *
 *   import { test, expect } from '../fixtures/test.fixture';
 */
export const test = base;
export { expect };
