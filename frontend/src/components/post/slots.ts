import { addDays, dayOf, instantAt } from '@/lib/sofia-time';

/* A start time is kept as minutes after midnight on Sofia's clocks. */

// Courts are booked on the hour or the half hour.
const START_STEP = 30;
const FIRST_START = 6 * 60;
const LAST_START = 23 * 60;
const MAX_DAYS_AHEAD = 30;
const DAY_MS = 86_400_000;

export const GAME_LENGTHS = [30, 60] as const;

const START_TIMES = Array.from(
  { length: (LAST_START - FIRST_START) / START_STEP + 1 },
  (_, index) => FIRST_START + index * START_STEP,
);

const latestStart = (now: Date) => new Date(now.getTime() + MAX_DAYS_AHEAD * DAY_MS);

export function startTimes(day: string, now: Date): number[] {
  const latest = latestStart(now);
  return START_TIMES.filter((minutes) => {
    const start = instantAt(day, minutes);
    return start > now && start <= latest;
  });
}

/** The days that still have a time to start at. */
export function offeredDays(now: Date): string[] {
  const today = dayOf(now);
  const latest = latestStart(now);
  return Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, index) => addDays(today, index)).filter(
    (day) => instantAt(day, LAST_START) > now && instantAt(day, FIRST_START) <= latest,
  );
}

/** The same time of day on another day, or that day's first time when it is not offered. */
export function timeOn(day: string, minutes: number, now: Date): number {
  const offered = startTimes(day, now);
  return offered.includes(minutes) ? minutes : (offered[0] ?? minutes);
}
