// Every time in the demo is meant as Sofia wall-clock time, wherever the script runs.
const ZONE = 'Europe/Sofia';
const DAY_MS = 24 * 60 * 60 * 1000;

const wallClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function sofiaParts(instant) {
  const parts = Object.fromEntries(wallClock.formatToParts(instant).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/** The date in Sofia so many days from today, as YYYY-MM-DD; negative is in the past. */
export function dayFromToday(days) {
  const today = Date.parse(sofiaParts(new Date()).date);
  return new Date(today + days * DAY_MS).toISOString().slice(0, 10);
}

/** The instant at which Sofia clocks show this hour, so many days from today. */
export function sofiaTime(days, hour) {
  const asUtc = Date.parse(`${dayFromToday(days)}T${String(hour).padStart(2, '0')}:00Z`);
  const shown = sofiaParts(new Date(asUtc));
  const offset = Date.parse(`${shown.date}T${shown.time}Z`) - asUtc;
  return new Date(asUtc - offset).toISOString();
}
