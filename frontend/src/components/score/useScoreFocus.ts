import { useEffect } from 'react';
import { MAX_GAMES_IN_SET } from '@/lib/limits';
import { cellPlace } from './check';
import { isKeypadCell, typeGames } from './draft';
import type { ScoreEntry } from './useScoreDraft';

const DIGIT = /^\d$/;
const CONTROLS = 'input, select, button';

const find = (place: string) => document.querySelector<HTMLElement>(`[data-place="${place}"]`);

/** A group takes the focus on to its first control. */
function focusPlace(place: string) {
  const element = find(place);
  const control = element?.matches(CONTROLS) ? element : element?.querySelector(CONTROLS);
  (control as HTMLElement | null)?.focus();
}

function isTypingText(target: EventTarget | null) {
  return target instanceof Element && target.matches('input:not([type="radio"]), textarea, select');
}

/** The keyboard's digits fill the chosen cell, as the keys on the screen do. */
function useDigitKeys({ draft, edit }: ScoreEntry) {
  const canType = isKeypadCell(draft);
  useEffect(() => {
    const type = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (!canType || isTypingText(event.target) || !DIGIT.test(event.key)) return;
      const digit = Number(event.key);
      if (digit <= MAX_GAMES_IN_SET) edit((old) => typeGames(old, digit));
    };
    window.addEventListener('keydown', type);
    return () => window.removeEventListener('keydown', type);
  });
}

/** Focus follows the chosen cell when it was on a cell, and goes to what was found missing. */
export function useScoreFocus(form: ScoreEntry) {
  const { draft, failure } = form;
  const { set, side } = draft.selected;
  useDigitKeys(form);
  useEffect(() => {
    if (document.activeElement?.hasAttribute('data-cell')) find(cellPlace(set, side))?.focus();
  }, [set, side]);
  useEffect(() => {
    if (failure?.place) focusPlace(failure.place);
  }, [failure]);
}
