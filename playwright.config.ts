import { defineConfig, devices } from '@playwright/test';
import { E2E_PROJECT_ID } from './tests/e2e/helpers/constants';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://localhost:8081',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run web -- --port 8081 --host localhost',
    url: 'http://localhost:8081',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      EXPO_PUBLIC_USE_EMULATOR: 'true',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID: E2E_PROJECT_ID,
    },
  },
});