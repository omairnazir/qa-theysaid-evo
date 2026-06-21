import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for evo.dev.theysaid.io E2E tests.
 *
 * Environment variables (set in .env or export before running):
 *   TEST_EMAIL    – registered user email
 *   TEST_PASSWORD – registered user password
 *   BASE_URL      – defaults to https://evo.dev.theysaid.io
 */
export default defineConfig({
  testDir: './tests',

  /* Run tests in parallel up to 4 workers (as per assessment requirements) */
  workers: 4,
  fullyParallel: true,
  retries: 1,

  /* Reporter */
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  /* Global timeout per test */
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: process.env.BASE_URL ?? 'https://evo.dev.theysaid.io',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
    headless: true,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Uncomment to run on more browsers:
    // { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // { name: 'webkit',  use: { ...devices['Desktop Safari']  } },
  ],
});
