import { PAST_RESULT_DAYS_BACK } from '@/lib/limits';
import { t } from '@/lib/messages';
import { addDays, dayOf, dayStart, instantAt } from '@/lib/sofia-time';

/* A past result has a day and no time, and the backend wants a moment. */
const NOON = 12 * 60;

export function dayRange(now: Date) {
  const today = dayOf(now);
  return { min: addDays(today, -PAST_RESULT_DAYS_BACK), max: today };
}

/** What is wrong with the chosen day, or null. A half-typed date arrives empty. */
export function dayProblem(day: string, now: Date): string | null {
  if (day === '') return t('pastResult.needDay');
  const { min, max } = dayRange(now);
  if (day < min) return t('pastResult.dayTooOld');
  return day > max ? t('pastResult.dayAhead') : null;
}

/*
 * Noon of that day in Sofia. Today before noon, that is still ahead, so the day's start is sent:
 * unlike this moment, it is past by the server's clock too, however the device's is set.
 */
export function playedAt(day: string, now: Date): string {
  const noon = instantAt(day, NOON);
  return (noon <= now ? noon : dayStart(day)).toISOString();
}
