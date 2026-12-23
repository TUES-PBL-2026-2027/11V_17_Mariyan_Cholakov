import { expect, test } from '@playwright/test';

test('the welcome page leads to registering and logging in', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Find your next game.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Get started' })).toHaveAttribute(
    'href',
    '/register',
  );
  await expect(page.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
});

test('the splash plays on a cold load only', async ({ page }) => {
  await page.goto('/');
  const splash = page.getByTestId('splash');
  await expect(splash).toHaveCount(1);
  await expect(splash).toBeHidden();

  await page.getByRole('link', { name: 'Log in' }).click();
  await page.getByRole('link', { name: 'Back' }).click();

  await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();
  await expect(splash).toHaveCount(0);
});

test('reduced motion has no splash and no entrance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');

  await expect(page.getByTestId('splash')).toHaveCSS('display', 'none');
  // The wrapper around the promise is what rises in, and opacity is not inherited.
  const promise = page.getByRole('heading', { name: 'Find your next game.' }).locator('..');
  await expect(promise).toHaveCSS('animation-name', 'none');
  await expect(promise).toHaveCSS('opacity', '1');
  await expect(page.getByRole('link', { name: 'Get started' })).toBeInViewport();
});
