import { ratingChange, signed } from '@/components/match/rating';
import type { RatingHistoryEntry } from '@/lib/api';
import { t } from '@/lib/messages';
import { dateText, dayOf } from '@/lib/sofia-time';

const YEAR_LENGTH_IN_TEXT = 'YYYY'.length;

/** The history of a player with a rated match, which is the only kind that is drawn. */
export type Entries = [RatingHistoryEntry, ...RatingHistoryEntry[]];

export function hasEntries(entries: RatingHistoryEntry[]): entries is Entries {
  return entries.length > 0;
}

export function latestOf([first, ...rest]: Entries): RatingHistoryEntry {
  return rest.at(-1) ?? first;
}

/** The rating before the first rated match and the one after the last. */
function ends(entries: Entries) {
  return { from: ratingChange(entries[0]).before, to: ratingChange(latestOf(entries)).after };
}

/** The day, with its year only when that isn't the current one. */
export function chartDate(instant: string, now: Date): string {
  const day = dayOf(instant);
  const year = day.slice(0, YEAR_LENGTH_IN_TEXT);
  if (dayOf(now).startsWith(year)) return dateText(day);
  return t('ratingChart.dateWithYear', { date: dateText(day), year });
}

/** The first rating, then what each match left, in the whole numbers the app shows. */
export function chartValues(entries: Entries): number[] {
  return [ends(entries).from, ...entries.map((entry) => ratingChange(entry).after)];
}

export function sinceText(entries: Entries, now: Date): string {
  const { from, to } = ends(entries);
  const change = to - from;
  const date = chartDate(entries[0].ratedAt, now);
  if (change === 0) return t('ratingChart.noChange', { date });
  return t('ratingChart.since', { change: signed(change), date });
}

/** What one point of the line says. Point 0 is the rating before any match. */
export function readoutText(entries: Entries, index: number, now: Date): string {
  const entry = entries[index - 1];
  if (!entry) return t('ratingChart.start', { rating: ends(entries).from });
  const { after, change } = ratingChange(entry);
  const date = chartDate(entry.ratedAt, now);
  return t('ratingChart.readout', { rating: after, date, change: signed(change) });
}

function direction(from: number, to: number) {
  if (to > from) return 'rose';
  return to < from ? 'fell' : 'stayed';
}

export function summaryText(entries: Entries): string {
  const { from, to } = ends(entries);
  const count = entries.length;
  const key = `${direction(from, to)}${count === 1 ? 'One' : ''}` as const;
  return t(`ratingChart.summary.${key}`, { from, to, count });
}
