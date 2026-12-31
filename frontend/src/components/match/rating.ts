import type { RatingHistoryEntry } from '@/lib/api';

/** Whole numbers whose difference is the change shown beside them. */
export function ratingChange({ ratingBefore, ratingAfter }: RatingHistoryEntry) {
  const before = Math.round(ratingBefore);
  const after = Math.round(ratingAfter);
  return { before, after, change: after - before };
}

/** A minus sign of its own, which is as wide as the plus. */
export function signed(change: number): string {
  return change < 0 ? `−${-change}` : `+${change}`;
}

/** The accent a change is shown on: filled for a gain, outlined for a loss. */
export function plateTone(change: number): string {
  if (change > 0) return 'bg-accent text-on-accent';
  if (change < 0) return 'ring-1 ring-inset ring-accent';
  return 'ring-1 ring-inset ring-line-strong';
}
