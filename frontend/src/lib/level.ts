import { NTRP_MAX, NTRP_MIN, NTRP_STEP } from './limits';
import { t } from './messages';

// Players see these words, never the numbers of the scale behind them.
const KEYS = ['newcomer', 'consistent', 'club', 'solid', 'strong', 'advanced'] as const;

export function levelName(ntrp: number): string {
  const step = Math.round((ntrp - NTRP_MIN) / NTRP_STEP);
  const key = KEYS[Math.min(Math.max(step, 0), KEYS.length - 1)] ?? 'newcomer';
  return t(`levels.${key}.title`);
}

export function levelRange(min: number, max: number): string {
  if (min === max) return levelName(min);
  if (min <= NTRP_MIN && max >= NTRP_MAX) return t('levels.any');
  return t('levels.range', { min: levelName(min), max: levelName(max) });
}

/** Compact level range for cards: "Intermediate – Advanced" or "Skilled+". */
export function shortLevelRange(min: number, max: number): string {
  if (min === max) return levelName(min);
  if (min <= NTRP_MIN && max >= NTRP_MAX) return t('levels.any');
  if (max >= NTRP_MAX) return `${levelName(min)}+`;
  return `${levelName(min)} – ${levelName(max)}`;
}
