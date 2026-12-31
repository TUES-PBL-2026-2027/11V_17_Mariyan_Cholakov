/* What an automatic rule set cannot see: the keyboard, focus, errors and forced colours. */
import { expect, test, type Page } from '@playwright/test';
import { visit, type Look } from './a11y-visit';
import { buildWorld, screensOf, type Screen, type World } from './a11y-world';
import { focusProblem, untiedErrors, unmarkedInForcedColors, walk } from './a11y-keys';

const LONG = 300_000;

let world: World;

test.beforeAll(async ({ baseURL }) => {
  test.setTimeout(120_000);
  world = await buildWorld(baseURL!);
});

async function onScreens(
  { browser, baseURL }: { browser: Parameters<typeof visit>[0]; baseURL: string },
  screens: Screen[],
  look: Look,
  check: (page: Page) => Promise<string[]>,
) {
  const found: string[] = [];
  for (const screen of screens) {
    found.push(...(await visit(browser, baseURL, screen, look, check)));
  }
  expect(found.join('\n')).toBe('');
}

const named = (names: string[]) =>
  names.map((name) => {
    const screen = screensOf(world).find((one) => one.name === name);
    if (!screen) throw new Error(`no screen called ${name}`);
    return screen;
  });

const WALKED = [
  'welcome',
  'log in',
  'games',
  'post a game',
  'own game',
  'enter score',
  'dispute form',
  'score to confirm',
  'group leaderboard',
  'group players',
  'knockout draw',
  'tournament match',
  'rankings city',
  'me',
  'settings',
  'notifications',
];

test('Tab reaches the controls in turn, each in view and visibly focused', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(LONG);
  await onScreens({ browser, baseURL: baseURL! }, named(WALKED), {}, walk);
});

const SHEETS: [screen: string, opener: string | RegExp][] = [
  ['games', 'Level'],
  ['games', 'Any time'],
  ['post a game', /^Club/],
  ['post a game', /^Start/],
  ['own game', 'Cancel game'],
  ['group players', /Bobi/],
  ['group players', 'Delete group'],
  ['tournament open', 'Make draw'],
  ['tournament open', 'Delete tournament'],
  ['tournament match', 'Walkover'],
  ['tournament match', 'Reschedule'],
  ['rankings city', /age/i],
  ['me', 'How ratings work'],
  ['settings', /^Level/],
];

test('a sheet takes focus, keeps it, closes on Escape and gives it back', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(LONG);
  const found: string[] = [];
  for (const [name, opener] of SHEETS) {
    const [screen] = named([name]) as [Screen];
    const check = async (page: Page) => {
      const button = page
        .getByRole('button', { name: opener, exact: typeof opener === 'string' })
        .first();
      await button.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      const lines: string[] = [];
      for (let step = 0; step < 14; step += 1) {
        // Past the last control the browser's own bar has the focus, and the page shows none.
        const out = await dialog.evaluate(
          (sheet) =>
            document.activeElement !== document.body && !sheet.contains(document.activeElement),
        );
        if (out) lines.push(`focus left the sheet of ${opener}`);
        await page.keyboard.press('Tab');
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(button).toBeFocused();
      return lines;
    };
    found.push(...(await visit(browser, baseURL!, screen, {}, check)));
  }
  expect(found.join('\n')).toBe('');
});

test('tabs, segments, the score pad, the days and the draw work from the keyboard', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(LONG);
  const on = async (name: string, check: (page: Page) => Promise<void>) => {
    const found = await visit(browser, baseURL!, named([name])[0]!, {}, async (page) => {
      await check(page);
      return [];
    });
    expect(found.join('\n')).toBe('');
  };

  await on('knockout draw', async (page) => {
    const tab = (name: string) => page.getByRole('tab', { name });
    await tab('Draw').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab('Schedule')).toBeFocused();
    await expect(tab('Schedule')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(tab('Players')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tab('Draw')).toBeFocused();

    const draw = page.getByRole('group', { name: 'Draw' });
    await draw.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => draw.evaluate((box) => box.scrollLeft)).toBeGreaterThan(0);
  });

  await on('enter score', async (page) => {
    await page.keyboard.press('6');
    await page.keyboard.press('4');
    await expect(page.getByRole('button', { name: /set 1, 6/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /set 1, 4/i })).toBeVisible();
    await page.getByRole('button', { name: '3', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: /set 2, 3/i })).toBeVisible();
  });

  await on('post a game', async (page) => {
    const days = page.getByRole('group', { name: 'When' }).getByRole('radio', { disabled: false });
    await days.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(days.nth(1)).toBeFocused();
    await expect(days.nth(1)).toBeChecked();
  });
});

test('after a page change the next Tab starts on the new screen', async ({ browser, baseURL }) => {
  const found = await visit(browser, baseURL!, named(['games'])[0]!, {}, async (page) => {
    const link = page.getByRole('link', { name: 'Rankings' });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/rankings/);
    // The tab bar stays, so focus stays on its link, and the new title is announced.
    await expect(link).toBeFocused();
    await expect(page.locator('next-route-announcer')).toHaveText('Rankings');
    // A row that leads away goes with its screen.
    const row = page.getByRole('main').getByRole('link').first();
    await row.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/players\//);
    await expect(page.getByRole('table').or(page.getByRole('heading', { level: 1 }))).toBeVisible();
    await page.keyboard.press('Tab');
    const problem = await focusProblem(page);
    return problem ? [problem] : [];
  });
  expect(found.join('\n')).toBe('');
});

const REFUSED = [
  'log in refused',
  'register refused',
  'onboarding district missing',
  'post a game refused',
  'enter score refused',
  'new group refused',
  'past result refused',
];

test('a refusal is tied to its field and said once', async ({ browser, baseURL }) => {
  test.setTimeout(LONG);
  await onScreens({ browser, baseURL: baseURL! }, named(REFUSED), {}, untiedErrors);
});

test('forced colours keep buttons, choices and focus apart', async ({ browser, baseURL }) => {
  test.setTimeout(LONG);
  const screens = named(['games', 'post a game', 'enter score', 'knockout draw', 'settings']);
  const look: Look = { forcedColors: 'active' };
  await onScreens({ browser, baseURL: baseURL! }, screens, look, async (page) => [
    ...(await unmarkedInForcedColors(page)),
    ...(await walk(page)),
  ]);
});

test('with less motion asked for, a sheet and the welcome stand still', async ({
  browser,
  baseURL,
}) => {
  const still = async (page: Page) =>
    page.evaluate(() => document.getAnimations().map(() => 'something is animated'));
  await onScreens({ browser, baseURL: baseURL! }, named(['welcome', 'log in']), {}, still);
  await onScreens({ browser, baseURL: baseURL! }, named(['games, level filter']), {}, still);
});
