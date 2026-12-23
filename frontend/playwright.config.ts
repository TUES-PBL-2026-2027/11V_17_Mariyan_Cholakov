import { defineConfig, devices } from '@playwright/test';

// Not the default port, which another local project may be using.
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
const COLUMN_VIEWPORT = { width: 430, height: 900 };

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: BASE_URL },
  projects: [
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], viewport: COLUMN_VIEWPORT } },
  ],
  webServer: {
    command: `npm run dev -- -p ${PORT}`,
    url: BASE_URL,
    // A server left running could point at another API_ORIGIN.
    reuseExistingServer: false,
  },
});
