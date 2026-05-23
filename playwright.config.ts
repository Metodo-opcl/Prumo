import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config — see https://playwright.dev/docs/test-configuration
 *
 * Local:  `npm run test:e2e`
 * UI:     `npm run test:e2e:ui`
 * CI:     `CI=1 npm run test:e2e` (retries=2, workers=1, forbidOnly=true)
 *
 * BASE_URL pode ser definido via env quando o app rodar:
 *   BASE_URL=http://localhost:5173 npm run test:e2e
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Habilitar conforme a necessidade do produto:
    // { name: 'firefox',       use: { ...devices['Desktop Firefox'] } },
    // { name: 'webkit',        use: { ...devices['Desktop Safari'] } },
    // { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
    // { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
  ],

  // Quando existir servidor de dev local, descomente abaixo. O Playwright
  // sobe o servidor antes dos testes e desliga ao final (a menos que já
  // exista um rodando, com reuseExistingServer).
  //
  // webServer: {
  //   command: 'npm run dev',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  //   timeout: 120_000,
  // },
});
