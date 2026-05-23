import type { Locator, Page } from '@playwright/test';

/**
 * Helpers de seletor.
 *
 * Convenção do projeto:
 *  1. Prefira `page.getByTestId('foo')` — exige `data-testid="foo"` no
 *     componente. É o seletor mais estável.
 *  2. Para conteúdos visíveis com semântica (botões, headings, labels),
 *     `page.getByRole('button', { name: 'Salvar' })` é tão bom quanto
 *     testid e ainda valida acessibilidade.
 *  3. Evite seletores baseados em classes CSS, hierarquia de DOM ou
 *     texto de placeholder — quebram a cada refactor.
 *
 * Ver `TESTING_WORKFLOW.md` (seção "Como tornar a interface testável").
 */

/**
 * Constrói um seletor CSS para um atributo data-testid.
 *
 *   testId('login-button') === '[data-testid="login-button"]'
 *
 * Prefira `page.getByTestId(...)` quando possível. Este helper existe
 * para casos onde uma string crua é necessária (por exemplo, dentro de
 * `page.locator(selector)` montado dinamicamente).
 */
export function testId(id: string): string {
  return `[data-testid="${id}"]`;
}

/**
 * Aguarda a página ficar visualmente estável.
 *
 * Usa networkidle como proxy. Quando a app expuser um sinal melhor
 * (ex.: window.__APP_READY__ = true), substitua aqui.
 */
export async function waitStable(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
}

/**
 * Retorna o primeiro locator visível, falhando se nenhum aparecer no
 * timeout padrão. Útil para tornar testes flaky mais diagnosticáveis
 * durante a autoria.
 */
export async function firstVisible(locator: Locator): Promise<Locator> {
  await locator.first().waitFor({ state: 'visible' });
  return locator.first();
}
