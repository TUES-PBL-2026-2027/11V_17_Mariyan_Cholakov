import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { nearestIndex } from './chart-geometry';

const KEY_STEPS = new Map([
  ['ArrowLeft', -1],
  ['ArrowDown', -1],
  ['ArrowRight', 1],
  ['ArrowUp', 1],
  ['Home', -Infinity],
  ['End', Infinity],
]);

export type Inspection = ReturnType<typeof useInspect>;

function keyTarget(key: string, from: number, count: number): number | null {
  const offset = KEY_STEPS.get(key);
  if (offset === undefined) return null;
  return Math.min(Math.max(from + offset, 0), count - 1);
}

/** Which point the reader is looking at, by pointer or by keyboard; null for none. */
export function useInspect(count: number) {
  const [active, setActive] = useState<number | null>(null);

  const point = ({ clientX, currentTarget }: PointerEvent) => {
    const { left, width } = currentTarget.getBoundingClientRect();
    if (width > 0) setActive(nearestIndex((clientX - left) / width, count));
  };
  const step = (event: KeyboardEvent) => {
    const next = keyTarget(event.key, active ?? count - 1, count);
    if (next === null) return;
    event.preventDefault();
    setActive(next);
  };
  const leave = () => setActive(null);

  return {
    active,
    handlers: {
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: leave,
      // A finger that starts to scroll the page is cancelled, not moved away.
      onPointerCancel: leave,
      onKeyDown: step,
      onBlur: leave,
    },
  };
}
