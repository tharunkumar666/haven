import { defineConfig, devices } from '@playwright/test';

/**
 * Checks the deployed site, not a local build, because what matters before
 * filming is what a visitor actually gets.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: process.env['E2E_URL'] ?? 'https://haven-d3h.pages.dev',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
