import { defineConfig, devices } from '@playwright/test';

// Runs against a production build in demo mode, the way the Live demo runs.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:3170', locale: 'he-IL' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx next start -p 3170',
    url: 'http://localhost:3170',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
