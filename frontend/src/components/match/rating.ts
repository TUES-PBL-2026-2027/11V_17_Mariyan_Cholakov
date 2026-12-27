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
