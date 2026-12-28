/*
 * The shape of the rating line. Places are fractions of the plot, 0 to 1 from the left and from
 * the top, so nothing here depends on how large the chart is drawn.
 */

/** Less than this looks like a cliff when a few points are all that changed. */
export const MIN_SPAN = 100;
/** Room above the highest and below the lowest rating, as a share of the span. */
const PADDING = 0.1;
// No step is more than twice the one before, which keeps the gridlines at three or four.
const COARSEST_STEP = 2000;
const TICK_STEPS = [10, 20, 25, 50, 100, 200, 250, 500, 1000];
const MAX_INTERVALS = 3;

export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}

/** A range with round ends, which are also its lowest and highest gridline. */
export function scaleFor(values: number[]): Scale {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const middle = (lowest + highest) / 2;
  const span = Math.max((highest - lowest) * (1 + 2 * PADDING), MIN_SPAN);
  const from = middle - span / 2;
  const to = middle + span / 2;
  const intervals = (step: number) => Math.ceil(to / step) - Math.floor(from / step);
  const step = TICK_STEPS.find((one) => intervals(one) <= MAX_INTERVALS) ?? COARSEST_STEP;
  const min = Math.floor(from / step) * step;
  const ticks = Array.from({ length: intervals(step) + 1 }, (_, index) => min + index * step);
  return { min, max: min + intervals(step) * step, ticks };
}

export function yOf(value: number, { min, max }: Scale): number {
  return (max - value) / (max - min);
}

/** Matches are evenly spaced, however many were played on a day. */
export function xOf(index: number, count: number): number {
  return count > 1 ? index / (count - 1) : 1;
}

/** The point closest to that place across the plot. Halfway goes to the later one. */
export function nearestIndex(fraction: number, count: number): number {
  const index = Math.round(fraction * (count - 1));
  return Math.min(Math.max(index, 0), count - 1);
}
