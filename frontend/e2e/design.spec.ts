import { expect, test, type Page } from '@playwright/test';

const NARROW_AND_WIDE = [320, 430];

async function openSheet(page: Page) {
  const trigger = page.getByRole('button', { name: 'How ratings work' });
  await trigger.click();
  const sheet = page.getByRole('dialog', { name: 'How ratings work' });
  await expect(sheet).toBeVisible();
  return { trigger, sheet };
}

test.beforeEach(async ({ page }) => {
  await page.goto('/design');
});

test('Escape closes the sheet, returns focus and lets it open again', async ({ page }) => {
  const { trigger, sheet } = await openSheet(page);
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');

  await page.keyboard.press('Escape');

  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
  await openSheet(page);
});

test('a tap on the backdrop closes the sheet and a tap inside does not', async ({ page }) => {
  const { sheet } = await openSheet(page);

  await sheet.getByRole('heading').click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(10, 10);

  await expect(sheet).toBeHidden();
});

test('a drag that starts inside the sheet and ends on the backdrop keeps it open', async ({
  page,
}) => {
  const { sheet } = await openSheet(page);
  await sheet.getByRole('heading').hover();
  await page.mouse.down();
  await page.mouse.move(10, 10);

  await page.mouse.up();

  await expect(sheet).toBeVisible();
});

test('a row button scrolls under the tab bar, not over it', async ({ page }) => {
  const join = page.getByRole('listitem').getByRole('button', { name: 'Join' });
  const tabBar = page.getByRole('navigation', { name: 'Main' });
  // A short window makes the first row land exactly behind the bar.
  const row = await join.boundingBox();
  await page.setViewportSize({ width: 430, height: Math.round(row!.y + row!.height) });

  const isBarOnTop = await tabBar.evaluate(
    (bar, x) => {
      const { top, height } = bar.getBoundingClientRect();
      return bar.contains(document.elementFromPoint(x, top + height / 2));
    },
    row!.x + row!.width / 2,
  );

  expect(isBarOnTop).toBe(true);
});

test('the app is light on a dark device until dark is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  const root = page.locator('html');
  await expect(root).toHaveCSS('color-scheme', 'light');

  await page.getByRole('radio', { name: 'Dark' }).check({ force: true });

  await expect(root).toHaveCSS('color-scheme', 'dark');
});

for (const width of NARROW_AND_WIDE) {
  test(`nothing overflows sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    expect(overflow).toBe(0);
  });
}
