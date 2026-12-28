import { defineConfig, devices } from '@playwright/test';

// Not 4200 and 3001, so that the tests run next to `npm start` and `npm run start:api`.
const APP_PORT = 4300;
const LIVE_SITE_PORT = 4301;
/** Also set in `src/environments/environment.e2e.ts`. */
const API_PORT = 3101;

const appUrl = `http://localhost:${APP_PORT}/`;
const liveSiteUrl = `http://localhost:${LIVE_SITE_PORT}/dashboard-account/`;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'workbench',
      testDir: 'e2e/workbench',
      use: { baseURL: appUrl },
    },
    {
      name: 'live-site',
      testDir: 'e2e/live-site',
      use: { baseURL: liveSiteUrl },
    },
  ],
  webServer: [
    {
      name: 'mock API',
      command: 'npm run start:api',
      env: { PORT: String(API_PORT) },
      url: `http://localhost:${API_PORT}/accounts/101`,
    },
    {
      name: 'app',
      command: `npm start -- --configuration e2e --port ${APP_PORT}`,
      url: appUrl,
      timeout: 120_000,
    },
    {
      name: 'live site',
      command: 'npm run build:pages && tsx e2e/live-site/server.ts',
      env: { PORT: String(LIVE_SITE_PORT) },
      url: liveSiteUrl,
      timeout: 120_000,
    },
  ],
});
