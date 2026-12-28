/* Checks of focus, errors and forced colours, for a page that is open. */
import { type Page } from '@playwright/test';

/** What is wrong with where the focus is: not to be seen, or not shown. Null when all is well. */
export function focusProblem(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return 'nothing has the focus';
    const name = element.getAttribute('aria-label') ?? element.textContent!.trim().slice(0, 30);
    const what = `${element.tagName.toLowerCase()} "${name}"`;
    // A hidden radio or slider shows its focus on its label or on the handle beside it.
    const candidates = [
      element,
      element.closest('label'),
      element.nextElementSibling,
      element.parentElement,
    ].filter((one): one is HTMLElement => one instanceof HTMLElement);
    const isMarked = (one: HTMLElement) => {
      const { outlineStyle, outlineWidth, outlineColor, boxShadow, opacity } =
        getComputedStyle(one);
      // An outline on a control that is itself unseen marks nothing.
      if (opacity === '0' || one.offsetWidth <= 1) return false;
      const hasOutline =
        outlineStyle !== 'none' &&
        parseFloat(outlineWidth) >= 2 &&
        !/^rgba\(.*, 0\)$/.test(outlineColor);
      // A field, or a button that looks like one, shows its focus as a ring twice the hairline.
      const isField = one.matches('input, select, textarea, .focus-visible\\:ring-2');
      const hasRing = isField && boxShadow.includes('0px 0px 0px 2px');
      return hasOutline || hasRing;
    };
    const shown = candidates.find(isMarked);
    if (!shown) return `${what} shows no focus`;
    const box = shown.getBoundingClientRect();
    // The draw is one box taller than the window, so it is enough that some of it shows.
    const x = Math.min(Math.max(box.left + box.width / 2, 1), innerWidth - 1);
    const y = box.height > innerHeight / 2 ? innerHeight / 2 : box.top + box.height / 2;
    const top = document.elementFromPoint(x, y);
    const isSeen = top && (shown.contains(top) || top.contains(element) || element.contains(top));
    return isSeen ? null : `${what} is out of view or covered`;
  });
}

const MOST_STOPS = 300;

/** Tabs from the top until the focus leaves the page or comes round. */
export async function walk(page: Page) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const found = new Set<string>();
  const seen: string[] = [];
  for (let stop = 0; stop < MOST_STOPS; stop += 1) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      return String([...document.querySelectorAll('*')].indexOf(element));
    });
    // The framework's own overlay is not part of the app.
    if (at === null || seen.includes(at)) break;
    seen.push(at);
    const problem = await focusProblem(page);
    if (problem) found.add(problem);
  }
  if (seen.length === 0) found.add('Tab reaches nothing');
  if (seen.length === MOST_STOPS) found.add('Tab never comes to the end');
  return [...found];
}

/** Every invalid field points to words about it, and no refusal of the whole form is said twice. */
export function untiedErrors(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    const textOf = (id: string) => document.getElementById(id)?.textContent?.trim() ?? '';
    for (const field of document.querySelectorAll('[aria-invalid="true"]')) {
      const ids = field.getAttribute('aria-describedby')?.split(' ') ?? [];
      if (!ids.some(textOf)) found.push(`invalid ${field.tagName} points to no words`);
    }
    const alerts = [...document.querySelectorAll('[role="alert"]')].filter((alert) =>
      alert.textContent!.trim(),
    );
    if (alerts.length === 0) found.push('nothing is announced');
    // Two empty fields are told the same thing, each about itself.
    const ofFields = new Set(
      [...document.querySelectorAll('[aria-invalid="true"]')].flatMap(
        (field) => field.getAttribute('aria-describedby')?.split(' ') ?? [],
      ),
    );
    const loose = alerts
      .filter((alert) => !ofFields.has(alert.id))
      .map((alert) => alert.textContent!.trim());
    if (new Set(loose).size < loose.length) found.push(`said twice: ${loose.join(' | ')}`);
    return found;
  });
}

/** Buttons need an edge, and a choice needs to differ from what was not chosen. */
export function unmarkedInForcedColors(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    const ground = getComputedStyle(document.body).backgroundColor;
    for (const button of document.querySelectorAll('button, a[data-button]')) {
      const { outlineStyle, borderBottomWidth, visibility } = getComputedStyle(button);
      if (visibility === 'hidden' || !button.getClientRects().length) continue;
      if (outlineStyle === 'none' && parseFloat(borderBottomWidth) === 0) {
        found.push(`no edge: ${button.textContent!.trim().slice(0, 30)}`);
      }
    }
    const chosen =
      '[aria-pressed="true"], [aria-selected="true"], [aria-current="page"], label:has(input:checked)';
    for (const element of document.querySelectorAll(chosen)) {
      const { backgroundColor } = getComputedStyle(element);
      if (backgroundColor === ground || backgroundColor === 'rgba(0, 0, 0, 0)') {
        found.push(`choice not marked: ${element.textContent!.trim().slice(0, 30)}`);
      }
    }
    return found;
  });
}
