import { test, expect } from './fixtures/test.fixture';

/**
 * Smoke da app real (Next.js + design tokens).
 *
 * Diferente de `smoke.spec.ts` (que valida só o runtime do Playwright),
 * este teste exige o Next dev server rodando — o `webServer` em
 * `playwright.config.ts` cuida disso.
 */

test.describe('app shell', () => {
  test('home renderiza Prumo com paleta e fontes corretas', async ({ page }) => {
    await page.goto('/');

    // Título Prumo em Playfair Display, cor verde musgo
    const title = page.getByTestId('hero-title');
    await expect(title).toHaveText('Prumo');
    await expect(title).toHaveCSS('color', 'rgb(45, 74, 45)'); // #2D4A2D

    // Subtítulo presente
    await expect(page.getByTestId('hero-subtitle')).toBeVisible();
  });

  test('body usa fundo creme (nunca branco puro)', async ({ page }) => {
    await page.goto('/');
    const bg = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(bg).toBe('rgb(245, 242, 236)'); // #F5F2EC
  });

  test('CSS variables do design system estão definidas em :root', async ({ page }) => {
    await page.goto('/');
    const tokens = await page.evaluate(() => {
      const styles = getComputedStyle(document.documentElement);
      return {
        primary: styles.getPropertyValue('--color-primary').trim(),
        bg: styles.getPropertyValue('--color-bg').trim(),
        accent: styles.getPropertyValue('--color-accent').trim(),
        danger: styles.getPropertyValue('--color-danger').trim(),
        planGold: styles.getPropertyValue('--color-plan-gold').trim(),
      };
    });

    expect(tokens.primary).toBe('#2D4A2D');
    expect(tokens.bg).toBe('#F5F2EC');
    expect(tokens.accent).toBe('#C9A84C');
    expect(tokens.danger).toBe('#C0392B');
    expect(tokens.planGold).toBe('#C9A84C');
  });

  test('versão tag usa fonte monoespaçada', async ({ page }) => {
    await page.goto('/');
    const tag = page.getByTestId('version-tag');
    await expect(tag).toContainText('v0.1.0');
    const fontFamily = await tag.evaluate(
      (el) => getComputedStyle(el).fontFamily,
    );
    // DM Mono pode aparecer com prefixo da CSS variable; basta indicar mono.
    expect(fontFamily.toLowerCase()).toMatch(/mono/);
  });
});
