import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import sharp from 'sharp';
import { dateText, dayOf, shortWeekday, timeText } from '../src/lib/sofia-time';
import { CLUB, DISTRICT, expectNoOverflow, postUpcomingGame } from './feed';
import { createUser, type Credentials } from './users';

const MAX_IMAGE_BYTES = 300 * 1024;
const NARROW = { width: 320, height: 568 };

async function share(baseUrl: string) {
  const game = await postUpcomingGame(baseUrl);
  return { ...game, path: `/g/${game.shareCode}` };
}

async function headOf(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  const html = await response.text();
  return html.slice(0, html.indexOf('</head>'));
}

const tags = (head: string, name: string) =>
  [...head.matchAll(new RegExp(`(?:name|property)="${name}" content="([^"]*)"`, 'g'))].map(
    (found) => found[1]!,
  );

const tag = (head: string, name: string) => tags(head, name)[0];

const PREVIEW_TAGS = ['og:title', 'og:description', 'og:image', 'twitter:image'];

async function expectPicture(request: APIRequestContext, address: string) {
  const picture = await request.get(address);
  expect(picture.status()).toBe(200);
  expect(picture.headers()['content-type']).toBe('image/jpeg');
  const bytes = await picture.body();
  const size = { format: 'jpeg', width: 1200, height: 630 };
  expect(await sharp(bytes).metadata()).toMatchObject(size);
  expect(bytes.byteLength).toBeLessThan(MAX_IMAGE_BYTES);
  return picture;
}

test('the first HTML carries the tags of the preview, and the picture', async ({
  request,
  baseURL,
}) => {
  const { path, startsAt } = await share(baseURL!);
  const day = `${shortWeekday(dayOf(startsAt))} ${dateText(dayOf(startsAt))}`;
  const title = `Singles, ${day} at ${timeText(startsAt)}`;

  const head = await headOf(request, path);
  const image = tag(head, 'og:image')!;

  expect(head).toContain(`<title>${title}</title>`);
  expect(tag(head, 'og:title')).toBe(title);
  expect(tag(head, 'og:description')).toBe(`${CLUB} · Level 3.5 · 1 spot open`);
  expect(image).toBe(`${baseURL}${path}/card.jpg`);
  expect(tag(head, 'twitter:image')).toBe(image);
  for (const name of PREVIEW_TAGS) expect(tags(head, name)).toHaveLength(1);
  const picture = await expectPicture(request, image);
  expect(picture.headers()['cache-control']).toBe('public, max-age=300');
});

for (const path of ['/', '/login']) {
  test(`${path} carries the site's own preview`, async ({ request, baseURL }) => {
    const head = await headOf(request, path);
    const image = tag(head, 'og:image')!;

    expect(tag(head, 'og:title')).toBe('Deuce');
    expect(tag(head, 'og:site_name')).toBe('Deuce');
    expect(tag(head, 'og:description')).toBe('Find a game of tennis with players at your level.');
    expect(image.startsWith(`${baseURL}/_next/static/`)).toBe(true);
    expect(tag(head, 'twitter:image')).toBe(image);
    for (const name of PREVIEW_TAGS) expect(tags(head, name)).toHaveLength(1);
    await expectPicture(request, image);
  });
}

test('an unknown code is not found, as a page and as a picture', async ({ page, request }) => {
  const response = await page.goto('/g/unknown0000');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'That one landed long.' })).toBeVisible();
  await expect(page).toHaveTitle('Out · Deuce');
  expect((await request.get('/g/unknown0000/card.jpg')).status()).toBe(404);
});

async function expectGamePage(page: Page, id: number) {
  await expect(page).toHaveURL(`/games/${id}`);
  await expect(page.getByRole('button', { name: 'Join this game' })).toBeVisible();
}

async function fillRegistration(page: Page) {
  await page.getByLabel('Name').fill('E2E player');
  await page.getByLabel('Email').fill(`e2e-${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill(randomUUID());
  await page.getByRole('button', { name: 'Create account' }).click();
}

async function finishOnboarding(page: Page) {
  await page.getByRole('radio', { name: DISTRICT }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('radio', { name: /Club player/ }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Year of birth').selectOption('1990');
  await page.getByRole('button', { name: 'Finish' }).click();
}

test('a visitor joins by creating an account and lands on the game', async ({ page, baseURL }) => {
  const { id, path } = await share(baseURL!);
  await page.goto(path);
  await page.getByRole('link', { name: 'Join this game' }).click();
  // The way back survives switching between the two forms.
  await page.getByRole('link', { name: 'Log in' }).click();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page).toHaveURL(`/register?next=${encodeURIComponent(path)}`);

  await fillRegistration(page);
  await finishOnboarding(page);
  await expectGamePage(page, id);
});

async function logIn(page: Page, { email, password }: Credentials) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

test('a player with an account logs in and lands on the game', async ({ page, baseURL }) => {
  const { id, path } = await share(baseURL!);
  const user = await createUser(baseURL!);
  await page.goto(path);
  await page.getByRole('link', { name: 'Log in' }).click();

  await logIn(page, user);
  await expectGamePage(page, id);

  // The share page is still behind, and must not send the player straight back.
  await page.goBack();
  await expect(page).toHaveURL(path);
  await expect(page.getByRole('link', { name: 'Open the game' })).toBeVisible();
});

test('a signed-in player goes straight to the game, and Back does not loop', async ({
  page,
  baseURL,
}) => {
  const { id, path } = await share(baseURL!);
  await page.goto('/login');
  await logIn(page, await createUser(baseURL!));
  await expect(page).toHaveURL('/games');

  await page.goto(path);
  await expectGamePage(page, id);

  await page.goBack();
  await expect(page).toHaveURL('/games');
});

test('a token that has expired leaves the visitor on the page', async ({ page, baseURL }) => {
  const { path } = await share(baseURL!);
  await page.goto('/login');
  await page.evaluate(() => localStorage.setItem('deuce.token', 'garbage'));

  await page.goto(path);

  await expect(page.getByRole('link', { name: 'Join this game' })).toBeVisible();
  await expect(page).toHaveURL(path);
});

test('the page reads and leads to sign-up without JavaScript', async ({ browser, baseURL }) => {
  const { path } = await share(baseURL!);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto(path);

  await expect(page.getByText('1 spot open')).toBeVisible();
  await page.getByRole('link', { name: 'Join this game' }).click();
  await expect(page).toHaveURL(`/register?next=${encodeURIComponent(path)}`);
  await context.close();
});

test('a signed-in player is not shown the sign-up buttons while the app loads', async ({
  page,
  baseURL,
}) => {
  const { path } = await share(baseURL!);
  await page.goto('/login');
  await page.evaluate(() => localStorage.setItem('deuce.token', 'stored'));
  // Without the app's scripts the page stays as it is painted first.
  await page.route('**/_next/static/**/*.js', (route) => route.abort());

  await page.goto(path);

  await expect(page.getByRole('button', { name: 'Opening the game' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Join this game' })).toBeHidden();
});

test('the share page and the 404 fit a narrow screen with large text', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize(NARROW);
  const { path } = await share(baseURL!);
  await page.goto(path);
  await expect(page.getByRole('link', { name: 'Join this game' })).toBeVisible();
  await expectNoOverflow(page);

  await page.goto('/g/unknown0000');
  await expect(page.getByRole('heading', { name: 'That one landed long.' })).toBeVisible();
  await expectNoOverflow(page);
});
