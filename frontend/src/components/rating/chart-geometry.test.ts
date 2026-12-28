import { describe, expect, it } from 'vitest';
import { MIN_SPAN, nearestIndex, scaleFor, xOf, yOf } from './chart-geometry';

const climb = Array.from({ length: 130 }, (_, index) => 1200 + index * 9);

const SERIES = {
  'a single match': [1500, 1540],
  'a flat rating': [1500, 1500, 1500],
  'a big climb': [900, 2400],
  'over a hundred matches': climb,
  'ties between matches': [1520, 1535, 1520, 1535],
  'a value just under a tick': [1499, 1601],
  'values on the ticks': [1500, 1600],
};

describe('scaleFor', () => {
  it.each(Object.entries(SERIES))('holds %s with three or four gridlines', (_, values) => {
    const scale = scaleFor(values);

    expect([3, 4]).toContain(scale.ticks.length);
    expect(scale.max - scale.min).toBeGreaterThanOrEqual(MIN_SPAN);
    expect(scale.min).toBeLessThan(Math.min(...values));
    expect(scale.max).toBeGreaterThan(Math.max(...values));
  });

  it('keeps those promises for any range', () => {
    for (let lowest = 995; lowest < 1105; lowest += 3) {
      for (let range = 0; range <= 3000; range += 7) {
        const { min, max, ticks } = scaleFor([lowest, lowest + range]);
        const [first = 0, second = 0] = ticks;
        const step = second - first;

        expect([3, 4]).toContain(ticks.length);
        expect(ticks.every((tick) => tick % step === 0)).toBe(true);
        expect(min).toBeLessThan(lowest);
        expect(max).toBeGreaterThan(lowest + range);
      }
    }
  });

  it('does not turn five points into a cliff', () => {
    const scale = scaleFor([1500, 1505]);

    const drop = yOf(1500, scale) - yOf(1505, scale);

    expect(drop).toBeLessThanOrEqual(0.05);
  });

  it('does not start at zero', () => {
    expect(scaleFor([1540, 1642]).min).toBeGreaterThan(1000);
  });
});

describe('places', () => {
  it('measures from the top left', () => {
    const scale = { min: 1500, max: 1700, ticks: [] };

    expect([yOf(1700, scale), yOf(1600, scale), yOf(1500, scale)]).toEqual([0, 0.5, 1]);
    expect([xOf(0, 5), xOf(2, 5), xOf(4, 5)]).toEqual([0, 0.5, 1]);
    expect(xOf(0, 1)).toBe(1);
  });

  it('snaps to the nearest point and stays inside the line', () => {
    expect(nearestIndex(0.24, 3)).toBe(0);
    expect(nearestIndex(0.25, 3)).toBe(1);
    expect(nearestIndex(-0.4, 3)).toBe(0);
    expect(nearestIndex(1.4, 3)).toBe(2);
    expect(nearestIndex(0.5, 131)).toBe(65);
  });
});
