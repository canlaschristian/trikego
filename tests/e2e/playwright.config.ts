import { defineConfig } from '@playwright/test';

// The stack must be running (docker compose up --build). Then, in this folder: npx playwright test
// Once before: npm ci, then npx playwright install --only-shell chromium
export default defineConfig({
  workers: 1,
  retries: 0,
  // A forgotten test.only would switch all other tests off.
  forbidOnly: !!process.env['CI'],
  timeout: 20_000,
  use: {
    baseURL: `http://127.0.0.1:${process.env['APP_PORT'] ?? 8080}`,
    // For a test that has failed: npx playwright show-trace <file>
    trace: 'retain-on-failure',
  },
  // The two sizes of LOOK-1.
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 664 } } },
    { name: 'computer', use: { viewport: { width: 1280, height: 720 } } },
  ],
});
