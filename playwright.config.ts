import { defineConfig, devices } from '@playwright/test';
import process from 'node:process';

export default defineConfig({
  testDir: './e2e',

  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],

  webServer: [
    {
      command: 'node e2e/mocks/deepl.mts',
      url: 'http://127.0.0.1:3335/v2/languages?type=source',
      reuseExistingServer: false,
    },
    {
      command: 'npm run build -w @translator/api && npm run start -w @translator/api',
      url: 'http://127.0.0.1:3334/languages',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        PORT: '3334',
        DEEPL_API_KEY: 'e2e-test-key:fx',
        DEEPL_API_URL: 'http://127.0.0.1:3335',
        WEB_ORIGINS: 'http://127.0.0.1:4173',
        MAX_TEXT_LENGTH: '1500',
      },
    },
    {
      command:
        'npm run build -w @translator/web && npm run preview -w @translator/web -- --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        VITE_API_URL: 'http://127.0.0.1:3334',
        VITE_MAX_TEXT_LENGTH: '1500',
      },
    },
  ],
});
