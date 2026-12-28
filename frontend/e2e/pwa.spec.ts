import { expect, test, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

const THEMES = [
  { theme: 'light', ground: 'rgb(247, 243, 235)', themeColor: '#f7f3eb' },
  { theme: 'dark', ground: 'rgb(21, 19, 15)', themeColor: '#1d1b17' },
];

/** Every address the worker has stored. */
function storedPaths(page: Page) {
  return page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return requests.flat().map((request) => new URL(request.url).pathname);
  });
}

async function installWorker(page: Page) {
  await page.goto('/login');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) =>
        navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }),
      );
    }
  });
}

test('the manifest and its icons are served to someone signed out', async ({ page, request }) => {
  await page.goto('/login');
  const manifestPath = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(manifestPath!)).json();

  expect(manifest).toMatchObject({ name: 'Deuce', start_url: '/', display: 'standalone' });
  expect(manifest.icons).toContainEqual(expect.objectContaining({ purpose: 'maskable' }));
  for (const icon of manifest.icons as { src: string }[]) {
    const response = await request.get(icon.src);
    expect(response.headers()['content-type']).toBe('image/png');
  }
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await request.get(apple!)).headers()['content-type']).toBe('image/png');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
    'content',
    'Deuce',
  );
});

test('the worker keeps the offline page and its files, and nothing else', async ({ page }) => {
  // As an earlier build would have left it.
  await page.addInitScript(async () => {
    if (!navigator.serviceWorker.controller) await caches.open('deuce-offline-old');
  });
  await installWorker(page);
  await expect
    .poll(() => page.evaluate(() => caches.keys()))
    .toEqual([expect.not.stringContaining('old')]);
  const paths = await storedPaths(page);

  const others = paths.filter((path) => !path.startsWith('/_next/static/'));
  expect(others).toEqual(['/offline']);

  // Whatever the offline page asks for must be there when it cannot be fetched.
  const asked = new Set<string>();
  const fresh = await page.context().browser()!.newContext({ serviceWorkers: 'block' });
  const visit = await fresh.newPage();
  visit.on('request', (request) => {
    const { pathname } = new URL(request.url());
    const isPrefetch = request.headers()['next-router-prefetch'] !== undefined;
    if (pathname.startsWith('/_next/static/') && !isPrefetch) asked.add(pathname);
  });
  await visit.goto(new URL('/offline', page.url()).href, { waitUntil: 'networkidle' });
  await fresh.close();

  expect(asked.size).toBeGreaterThan(0);
  expect([...asked].filter((path) => !paths.includes(path))).toEqual([]);
});

for (const { theme, ground, themeColor } of THEMES) {
  test(`offline shows the offline screen in ${theme}, and online brings the page back`, async ({
    page,
    context,
  }) => {
    await page.addInitScript((chosen) => localStorage.setItem('deuce.theme', chosen), theme);
    await installWorker(page);
    await context.setOffline(true);
    const failed: string[] = [];
    page.on('requestfailed', (request) => failed.push(new URL(request.url()).pathname));

    await page.goto('/register');

    const title = page.getByRole('heading', { name: 'No connection' });
    await expect(title).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/register');
    await expect(page.locator('main')).toHaveCSS('background-color', ground);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', themeColor);
    await page.evaluate(() => document.fonts.ready);
    const fontsLoaded = await page.evaluate(() =>
      [...document.fonts].some((font) => font.family.includes('Geist') && font.status === 'loaded'),
    );
    expect(fontsLoaded).toBe(true);
    expect(failed.filter((path) => path.startsWith('/_next/static/'))).toEqual([]);

    await page.getByRole('link', { name: 'Try again' }).click();
    await expect(title).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('link', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  });
}
