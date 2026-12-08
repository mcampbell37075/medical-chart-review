import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:3101',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: '.venv/bin/python -m tests.browser_server',
    cwd: '..',
    url: 'http://127.0.0.1:3101/api/charts',
  },
});
