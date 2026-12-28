import { defineConfig, devices } from '@playwright/test';

// Not the default port, which another local project may be using.
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
// The tests create accounts, so without a setting they go to the test backend.
const TEST_API_ORIGIN = 'http://localhost:8081';
const BUILD_AND_START_TIMEOUT = 180_000;
const COLUMN_VIEWPORT = { width: 430, height: 900 };

export default defineConfig({
  testDir: 'e2e',
  timeout: 20_000,
  // A worker would stand between a test and the server; only the PWA spec lets one in.
  use: { baseURL: BASE_URL, serviceWorkers: 'block' },
  projects: [
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], viewport: COLUMN_VIEWPORT } },
  ],
  webServer: {
    // A production server, because a second `next dev` cannot run beside one in this folder.
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: BASE_URL,
    env: {
      // Read by the build, which writes it into the /api rewrite.
      API_ORIGIN: process.env.API_ORIGIN ?? TEST_API_ORIGIN,
      // The address in the share tags.
      APP_ORIGIN: BASE_URL,
      // Without a client id the pages have no Google button and never contact Google.
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: '',
    },
    timeout: BUILD_AND_START_TIMEOUT,
    // A server left running could point at another API_ORIGIN.
    reuseExistingServer: false,
  },
});
