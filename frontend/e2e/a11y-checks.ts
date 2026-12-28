/* The things on a screen that an automatic rule set does not ask about. */
import { type Page } from '@playwright/test';
import { t } from '../src/lib/messages';

/** The least a finger needs, both ways. */
const TARGET = 44;

/** Controls smaller than a finger. A link inside a sentence is as tall as its line. */
export function smallTargets(page: Page) {
  return page.evaluate((least) => {
    const controls =
      'a[href], button, input, select, textarea, summary, [role="tab"], [role="button"], ' +
      '[role="slider"], [role="radio"], [role="switch"]';
    const root: ParentNode = document.querySelector('dialog[open]') ?? document;
    const isInSentence = (element: Element) =>
      element.matches('a') &&
      element.parentElement!.matches('p') &&
      element.parentElement!.textContent!.trim() !== element.textContent!.trim();
    // A radio or a checkbox is pressed by its label, and a link covering a row by the row.
    const pressed = (element: Element) =>
      element.matches('input[type="radio"], input[type="checkbox"]')
        ? element.closest('label')!
        : element;
    return [...root.querySelectorAll(controls)].flatMap((element) => {
      const target = pressed(element);
      const style = getComputedStyle(target);
      if (style.visibility === 'hidden' || !target.getClientRects().length) return [];
      if (isInSentence(target)) return [];
      let box = target.getBoundingClientRect();
      const cover = getComputedStyle(target, '::after');
      if (cover.position === 'absolute' && cover.top === '0px' && cover.bottom === '0px') {
        let parent = target.parentElement!;
        while (getComputedStyle(parent).position === 'static') parent = parent.parentElement!;
        box = parent.getBoundingClientRect();
      }
      // Rounded, as the browser lays out in fractions of a pixel.
      if (Math.round(box.width) >= least && Math.round(box.height) >= least) return [];
      const name = target.getAttribute('aria-label') ?? target.textContent!.trim();
      const size = `${Math.round(box.width)}x${Math.round(box.height)}`;
      return [`small target ${size}: ${target.tagName.toLowerCase()} "${name.slice(0, 40)}"`];
    });
  }, TARGET);
}

/**
 * Text that a box cuts off, to the side or below, and a page that sticks out sideways. Text in a
 * box that scrolls is not lost, and neither is what is there for a screen reader only.
 */
export function cutOff(page: Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector<HTMLElement>('dialog[open]');
    const root = dialog ?? document.documentElement;
    const found = new Set<string>();
    const out = root.scrollWidth - root.clientWidth;
    if (out > 0) found.add(`${out}px wider than the screen`);
    const clips = (value: string) => value === 'hidden' || value === 'clip';
    const scrolls = (value: string) => value === 'auto' || value === 'scroll';
    const isLost = (text: Node) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      const lines = [...range.getClientRects()];
      for (let box = text.parentElement; box && box !== root; box = box.parentElement) {
        const style = getComputedStyle(box);
        if (style.visibility === 'hidden' || box.clientWidth === 1) return false;
        if (scrolls(style.overflowX) || scrolls(style.overflowY)) return false;
        const edge = box.getBoundingClientRect();
        const beyond = lines.some(
          (line) =>
            (clips(style.overflowX) && line.right > edge.right + 1) ||
            (clips(style.overflowY) && line.bottom > edge.bottom + 4),
        );
        if (beyond) return true;
      }
      return false;
    };
    const walker = document.createTreeWalker(dialog ?? document.body, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const value = text.textContent!.trim();
      if (value && isLost(text)) found.add(`cut off: "${value.slice(0, 50)}"`);
    }
    return [...found];
  });
}

export function moving(page: Page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === 'running')
      .map((animation) => `still moving: ${(animation as CSSAnimation).animationName}`),
  );
}

/** One first-level heading, and a title of its own to tell the tab by. */
export async function namesItself(page: Page, isHome: boolean) {
  const headings = await page.getByRole('heading', { level: 1 }).count();
  // A modal sheet leaves only itself to be read.
  const isModal = (await page.locator('dialog:modal').count()) > 0;
  const found = isModal || headings === 1 ? [] : [`${headings} first-level headings`];
  const title = await page.title();
  return title && (isHome || title !== t('app.name')) ? found : [...found, `title "${title}"`];
}
