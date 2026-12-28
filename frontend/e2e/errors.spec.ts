import { expect, test } from '@playwright/test';
import { logIn } from './feed';
import { createUser } from './users';

test('a root layout that breaks still shows a screen with a way on', async ({ page }) => {
  // The theme is applied from the root layout, so this throws above every other boundary.
  await page.addInitScript(() => {
    window.getComputedStyle = () => {
      throw new Error('broken on purpose');
    };
  });

  await page.goto('/login');

  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to the start page' })).toBeVisible();
});

// An answer of the wrong shape breaks the drawing of the screen, not the request.
const BROKEN_SCREENS = [
  { path: '/groups', api: '**/api/me/groups', body: '[null]', hasTabBar: true },
  { path: '/players/999999', api: '**/api/players/999999', body: '{}', hasTabBar: false },
];

for (const { path, api, body, hasTabBar } of BROKEN_SCREENS) {
  test(`a screen that breaks at ${path} offers a retry and a way home`, async ({
    page,
    baseURL,
  }) => {
    await logIn(page, await createUser(baseURL!));
    await page.route(api, (route) => route.fulfill({ contentType: 'application/json', body }));

    await page.goto(path);

    const title = page.getByRole('heading', { name: 'Something went wrong' });
    await expect(title).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to games' })).toBeVisible();
    const tabBar = page.getByRole('navigation', { name: 'Main' });
    await expect(tabBar).toHaveCount(hasTabBar ? 1 : 0);

    await page.unroute(api);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(title).toBeHidden();
  });
}
