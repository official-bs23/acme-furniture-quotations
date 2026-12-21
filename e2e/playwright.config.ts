import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3100;
const WEB_PORT = 4173;

/**
 * Starts the API on an in-memory database with demo data and a fixed clock (15 December 2026, 10:00 Dhaka),
 * then the built web app, which forwards /api to that API. Nothing else needs to be running.
 */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${WEB_PORT}`, ...devices['Desktop Chrome'], trace: 'off' },
  webServer: [
    {
      command: 'npm --prefix ../api run start:e2e',
      url: `http://localhost:${API_PORT}/api/v1/health`,
      env: { PORT: String(API_PORT), E2E_NOW: '2026-12-15T04:00:00.000Z', E2E_PASSWORD: 'demo-password-1' },
      timeout: 180_000,
      reuseExistingServer: false,
    },
    {
      command: `npm --prefix ../web run build && npm --prefix ../web run preview -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      timeout: 180_000,
      reuseExistingServer: false,
    },
  ],
});
