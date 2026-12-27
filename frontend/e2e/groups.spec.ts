import { expect, test, type Page } from '@playwright/test';
import { createGroup } from '../src/lib/api';
import { expectNoOverflow, logIn } from './feed';
import { actAs, createUser } from './users';
import {
  fillRegistration,
  finishOnboarding,
  headOf,
  PREVIEW_TAGS,
  submitLogin,
  tag,
  tags,
} from './visitor';

const NARROW = { width: 320, height: 568 };
// The longest name the backend takes, as one word, which is the hardest to wrap.
const LONG_NAME = 'Lozenets'.repeat(10);
const DESCRIPTION = 'Join the group on Deuce: games, scores and a leaderboard for the group.';
const GROUP_PAGE = /\/groups\/\d+$/;

/** A group of another player, as its invite link knows it. */
async function makeGroup(baseUrl: string, name = 'E2E group') {
  const admin = await createUser(baseUrl);
  await actAs(baseUrl, admin);
  const group = await createGroup({ name });
  return { id: group.id, name, path: `/j/${group.inviteCode}`, admin };
}

const heading = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
const joinLink = (page: Page) => page.getByRole('link', { name: 'Join the group' });
const joinButton = (page: Page) => page.getByRole('button', { name: 'Join the group' });

async function expectJoined(page: Page, group: { id: number; name: string }) {
  await expect(page).toHaveURL(`/groups/${group.id}`);
  await expect(heading(page, group.name)).toBeVisible();
  await expect(page.getByText('2 players')).toBeVisible();
}

test('a new group is shown with its invite, and is in the list', async ({ page, baseURL }) => {
  await logIn(page, await createUser(baseURL!));
  await page.getByRole('link', { name: 'Groups', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No groups yet' })).toBeVisible();
  await page.getByRole('link', { name: 'New group' }).click();
  await page.getByLabel('Name').fill('Office Friday');
  await page.getByLabel('Description').fill('Fridays after work.');

  await page.getByRole('button', { name: 'Create group' }).click();

  await expect(page).toHaveURL(/\/groups\/\d+\/invite$/);
  await expect(page.getByText('Group created. You are the admin.')).toBeVisible();
  await expect(page.getByText(/localhost:\d+\/j\/[A-Za-z0-9]+/)).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 player', { exact: true })).toBeVisible();
  await expect(page.getByText(/Group created/)).toBeHidden();
  await page.getByRole('link', { name: 'Open the group' }).click();
  await expect(page).toHaveURL(GROUP_PAGE);
  await expect(page.getByText('Fridays after work.')).toBeVisible();
  await page.goto('/groups');
  await expect(page.getByRole('listitem')).toContainText('Office Friday1 player · admin');
});

test('Back from a new group leads to the groups, not to the form', async ({ page, baseURL }) => {
  await logIn(page, await createUser(baseURL!));
  await page.getByRole('link', { name: 'Groups', exact: true }).click();
  await page.getByRole('link', { name: 'New group' }).click();
  await page.getByLabel('Name').fill('Office Friday');
  await page.getByRole('button', { name: 'Create group' }).click();
  await expect(page.getByRole('heading', { name: 'Invite your chat' })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page).toHaveURL('/groups');
});

test('a visitor joins by creating an account and lands in the group', async ({ page, baseURL }) => {
  const group = await makeGroup(baseURL!);
  await page.goto(group.path);
  await joinLink(page).click();
  await fillRegistration(page);
  // Back on the invite, where the player says once more that they want to join.
  await expect(page).toHaveURL(group.path);
  await joinButton(page).click();

  await finishOnboarding(page);

  await expectJoined(page, group);
});

test('a player with an account logs in and joins', async ({ page, baseURL }) => {
  const group = await makeGroup(baseURL!);
  const user = await createUser(baseURL!);
  await page.goto(group.path);
  await page.getByRole('link', { name: 'Log in' }).click();
  await submitLogin(page, user);

  await joinButton(page).click();

  await expectJoined(page, group);
});

test('a member who opens the link is told so', async ({ page, baseURL }) => {
  const group = await makeGroup(baseURL!);
  await logIn(page, group.admin);
  await page.goto(group.path);

  await joinButton(page).click();

  await expect(page.getByText("You're already in this group.")).toBeFocused();
  await page.getByRole('link', { name: 'Go to groups' }).click();
  await expect(page.getByRole('listitem')).toContainText(group.name);
});

test('a group of others and an unknown code are not found', async ({ page, baseURL }) => {
  const group = await makeGroup(baseURL!);
  await logIn(page, await createUser(baseURL!));
  await page.goto(`/groups/${group.id}`);
  await expect(page.getByRole('heading', { name: "This group isn't available" })).toBeVisible();

  const response = await page.goto('/j/unknown0000');

  expect(response?.status()).toBe(404);
  await expect(heading(page, 'That one landed long.')).toBeVisible();
});

test('without JavaScript the invite has its tags and leads to sign-up', async ({
  browser,
  request,
  baseURL,
}) => {
  const group = await makeGroup(baseURL!, 'Sunday Mornings');

  const head = await headOf(request, group.path);

  expect(head).toContain('<title>Sunday Mornings</title>');
  expect(tag(head, 'og:title')).toBe('Sunday Mornings');
  expect(tag(head, 'og:description')).toBe(DESCRIPTION);
  expect(tag(head, 'robots')).toBe('noindex');
  const image = tag(head, 'og:image')!;
  expect(image.startsWith(`${baseURL}/_next/static/`)).toBe(true);
  expect(tag(head, 'twitter:image')).toBe(image);
  for (const name of PREVIEW_TAGS) expect(tags(head, name)).toHaveLength(1);
  expect((await request.get(image)).headers()['content-type']).toBe('image/jpeg');

  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(group.path);
  await expect(page.getByText('1 player', { exact: true })).toBeVisible();
  await joinLink(page).click();
  await expect(page).toHaveURL(`/register?next=${encodeURIComponent(group.path)}`);
  await context.close();
});

test('the group screens fit a narrow screen with a long name', async ({ page, baseURL }) => {
  await page.setViewportSize(NARROW);
  const group = await makeGroup(baseURL!, LONG_NAME);
  await page.goto(group.path);
  await expect(joinLink(page)).toBeVisible();
  await expectNoOverflow(page);

  await logIn(page, group.admin);
  for (const path of ['/groups', '/groups/new', `/groups/${group.id}`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(0);
    await expectNoOverflow(page);
  }
  await page.goto(`/groups/${group.id}/invite`);
  await expect(page.getByRole('heading', { name: 'Invite your chat' })).toBeVisible();
  await expectNoOverflow(page);
});
