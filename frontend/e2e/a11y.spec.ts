import AxeBuilder from '@axe-core/playwright';
import { test, type Browser, type Page } from '@playwright/test';
import { cutOff, moving, namesItself, smallTargets } from './a11y-checks';
import { visit, type Look } from './a11y-visit';
import { buildWorld, screensOf, type World } from './a11y-world';

const LONG = 400_000;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const HEADING_RULES = ['heading-order', 'page-has-heading-one'];

let world: World;

test.beforeAll(async ({ baseURL }) => {
  test.setTimeout(120_000);
  world = await buildWorld(baseURL!);
});

/** Every screen in turn, and all that is wrong with any of them in one failure. */
async function everyScreen(
  browser: Browser,
  baseUrl: string,
  look: Look,
  check: (page: Page) => Promise<string[]>,
) {
  const found: string[] = [];
  for (const screen of screensOf(world)) {
    found.push(...(await visit(browser, baseUrl, screen, look, check)));
  }
  test.expect(found.join('\n')).toBe('');
}

async function axe(page: Page) {
  // A list longer than the window always has a row half under the tab bar, which only says
  // where the page is scrolled to. Keyboard focus under the bar is checked in a11y-keyboard.spec.ts.
  await page.addStyleTag({ content: ':has(> [data-tab-bar]) { position: static !important }' });
  const scan = () => new AxeBuilder({ page });
  const results = [
    await scan().withTags(TAGS).analyze(),
    await scan().withRules(HEADING_RULES).analyze(),
  ];
  return results
    .flatMap((one) => one.violations)
    .flatMap(({ id, help, nodes }) =>
      nodes
        .slice(0, 4)
        .map((node) => `${id} (${help}) ${node.target.join(' ')} :: ${node.failureSummary}`),
    );
}

for (const theme of ['light', 'dark'] as const) {
  test(`every screen and sheet passes WCAG 2.2 AA in ${theme}`, async ({ browser, baseURL }) => {
    test.setTimeout(LONG);
    // Tall, so that the whole of most screens is in view at once.
    const look = { theme, viewport: { width: 390, height: 3000 } };
    await everyScreen(browser, baseURL!, look, axe);
  });
}

test('targets are a finger wide, nothing moves and each screen names itself', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(LONG);
  await everyScreen(browser, baseURL!, {}, async (page) => [
    ...(await smallTargets(page)),
    ...(await moving(page)),
    ...(await namesItself(page, new URL(page.url()).pathname === '/')),
    ...(await cutOff(page)),
  ]);
});

test('nothing is lost at 320px with text twice the size', async ({ browser, baseURL }) => {
  test.setTimeout(LONG);
  const look = { viewport: { width: 320, height: 568 } };
  await everyScreen(browser, baseURL!, look, async (page) => {
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    return cutOff(page);
  });
});
