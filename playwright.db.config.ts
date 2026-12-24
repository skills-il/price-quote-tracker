import { defineConfig, devices } from '@playwright/test';

// The App with a Supabase database: a build made with the local project's settings (see AGENTS.md).
// One worker, in order: the first test creates the owner that the others sign in with.
export default defineConfig({
  testDir: 'e2e-db',
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:3172', locale: 'he-IL', ...devices['Desktop Chrome'] },
  webServer: { command: 'npx next start -p 3172', url: 'http://localhost:3172', reuseExistingServer: false, timeout: 60_000 },
});
