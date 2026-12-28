import { t } from './messages';
import { addDays, dayOf, pastDateText, shortWeekday } from './sofia-time';

const MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
/** How far back a day is still told apart by its weekday alone. */
const WEEKDAY_DAYS = 6;

function dayText(instant: string, now: Date): string {
  const day = dayOf(instant);
  const today = dayOf(now);
  if (day === addDays(today, -1)) return t('ago.yesterday');
  if (day >= addDays(today, -WEEKDAY_DAYS)) return shortWeekday(day);
  return pastDateText(instant, now);
}

/** How long ago something happened, by Sofia's days. A moment still ahead counts as now. */
export function agoText(instant: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(instant).getTime()) / MINUTE);
  if (minutes < 1) return t('ago.justNow');
  if (minutes < MINUTES_PER_HOUR) return t('ago.minutes', { count: minutes });
  if (dayOf(instant) !== dayOf(now)) return dayText(instant, now);
  return t('ago.hours', { count: Math.floor(minutes / MINUTES_PER_HOUR) });
}
