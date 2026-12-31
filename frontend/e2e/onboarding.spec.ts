import { expect, test, type Page } from '@playwright/test';
import { createUser } from './users';

const DISTRICT = 'Лозенец';

async function signIn(page: Page, baseUrl: string, options?: { withProfile: boolean }) {
  const user = await createUser(baseUrl, options);
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

function title(page: Page, name: string) {
  return page.getByRole('heading', { name, level: 1 });
}

const next = (page: Page) => page.getByRole('button', { name: 'Continue' }).click();

async function overflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test('a new player cannot skip onboarding and then lands where they were going', async ({
  page,
  baseURL,
}) => {
  await signIn(page, baseURL!, { withProfile: false });
  await expect(title(page, 'Where do you play?')).toBeVisible();
  for (const path of ['/games', '/onboarding', '/games?level=4']) {
    await page.goto(path);
    await expect(title(page, 'Where do you play?')).toBeVisible();
  }
  await expect(page).toHaveURL('/onboarding?next=%2Fgames%3Flevel%3D4');

  await page.getByRole('radio', { name: DISTRICT }).check();
  await next(page);
  await page.getByRole('radio', { name: /Skilled/ }).check();
  await next(page);
  await page.getByLabel('Year of birth').selectOption('1990');
  await page.getByRole('button', { name: 'Finish' }).click();

  await expect(page).toHaveURL('/games?level=4');
  await expect(title(page, 'Games')).toBeVisible();
  // The entry behind is a step of onboarding, which now sends the player straight on.
  await page.goBack();
  await expect(page).toHaveURL('/games?level=4');
  await expect(title(page, 'Games')).toBeVisible();
});

test('the back button returns to the previous step with the answer kept', async ({
  page,
  baseURL,
}) => {
  await signIn(page, baseURL!, { withProfile: false });
  await page.getByRole('radio', { name: DISTRICT }).check();
  await next(page);
  await expect(title(page, 'How do you play?')).toBeFocused();

  await page.goBack();

  await expect(page.getByRole('radio', { name: DISTRICT })).toBeChecked();
});

test('a returning player is not asked again', async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await expect(title(page, 'Games')).toBeVisible();

  await page.goto('/onboarding');

  await expect(page).toHaveURL('/games');
});

test('no step overflows sideways at 320px, at normal or double text size', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await signIn(page, baseURL!, { withProfile: false });
  const check = async () => {
    expect(await overflow(page)).toBe(0);
    const style = await page.addStyleTag({ content: 'html { font-size: 200% }' });
    expect(await overflow(page)).toBe(0);
    await style.evaluate((element) => (element as HTMLStyleElement).remove());
  };

  await page.getByRole('radio', { name: DISTRICT }).check();
  await check();
  await next(page);
  await page.getByRole('radio', { name: /Skilled/ }).check();
  await check();
  await next(page);
  await expect(page.getByLabel('Year of birth')).toBeVisible();
  await check();
});
