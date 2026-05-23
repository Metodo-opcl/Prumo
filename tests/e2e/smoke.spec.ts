import { test, expect } from './fixtures/test.fixture';

/**
 * Smoke real do runtime de testes — não exige servidor.
 *
 * Valida que:
 *  - Playwright está instalado e o chromium consegue iniciar
 *  - page.setContent + getByTestId funcionam
 *  - JavaScript executa dentro do browser controlado
 *
 * Estes asserts são o "ping" do sistema de testes. Se eles falham, o
 * pipeline E2E está quebrado independentemente do produto.
 */

test.describe('runtime smoke', () => {
  test('renderiza conteúdo inline e localiza por testid', async ({ page }) => {
    await page.setContent(`
      <!doctype html>
      <html lang="pt-BR">
        <head><title>Prumo smoke</title></head>
        <body>
          <h1 data-testid="title">Prumo</h1>
          <p data-testid="msg">runtime ok</p>
        </body>
      </html>
    `);

    await expect(page).toHaveTitle('Prumo smoke');
    await expect(page.getByTestId('title')).toHaveText('Prumo');
    await expect(page.getByTestId('msg')).toBeVisible();
  });

  test('executa JavaScript dentro do browser', async ({ page }) => {
    await page.setContent(`
      <html><body>
        <span id="out"></span>
        <script>
          document.title = 'executed';
          document.getElementById('out').textContent = String(2 + 2);
        </script>
      </body></html>
    `);

    await expect(page).toHaveTitle('executed');
    await expect(page.locator('#out')).toHaveText('4');
  });
});
