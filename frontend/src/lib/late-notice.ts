/*
 * The server takes the points. These are only for warning the player before they act.
 */
export const LATE_NOTICE_HOURS = 24;
export const LATE_NOTICE_COST = 10;

const HOUR = 3_600_000;

export function isLateNotice(startsAt: string, now: Date): boolean {
  return new Date(startsAt).getTime() - now.getTime() < LATE_NOTICE_HOURS * HOUR;
}
