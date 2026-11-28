import 'dotenv/config';
import { defineConfig } from '@playwright/test';
import { randomBytes } from 'node:crypto';
const base = new URL(
  process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || 'postgresql://localhost/ctc_test',
);
if (!process.env.TEST_DATABASE_URL) {
  if (!['localhost', '127.0.0.1'].includes(base.hostname))
    throw new Error('Set a separate TEST_DATABASE_URL before E2E tests');
  base.pathname = '/ctc_test';
}
process.env.TEST_DATABASE_URL = base.toString();
const frontend = 'http://127.0.0.1:3100';
const proxySecret = randomBytes(32).toString('hex');
process.env.E2E_BASE_URL = frontend;
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  globalSetup: './tests/e2e/setup.ts',
  use: {
    actionTimeout: 15000,
    baseURL: frontend,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: [
    {
      command: process.platform === 'win32' ? 'npm.cmd run dev:backend' : 'npm run dev:backend',
      url: 'http://127.0.0.1:4100/health',
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        DATABASE_URL: base.toString(),
        PORT: '4100',
        FRONTEND_URL: frontend,
        CORS_ORIGIN: frontend,
        API_PROXY_SECRET: proxySecret,
        STORAGE_PROVIDER: 'local',
      },
    },
    {
      command:
        process.platform === 'win32'
          ? 'npm.cmd run dev -- --port 3100'
          : 'npm run dev -- --port 3100',
      url: frontend + '/admin/login',
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        DATABASE_URL: '',
        NEXT_DIST_DIR: '.next-e2e',
        SITE_URL: frontend,
        BACKEND_URL: 'http://127.0.0.1:4100',
        API_PROXY_SECRET: proxySecret,
      },
    },
  ],
});
