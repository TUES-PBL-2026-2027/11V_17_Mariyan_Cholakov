import { useRef, type PointerEvent } from 'react';
import { handleFor, levelAt, moveHandle, type Handle, type Levels } from './range';

function levelUnder({ clientX, currentTarget }: PointerEvent): number {
  const { left, width } = currentTarget.getBoundingClientRect();
  return levelAt((clientX - left) / width);
}

/** The handle the pointer holds, moved as the pointer moves. */
function useHeldHandle(levels: Levels, onChange: (levels: Levels) => void) {
  const held = useRef<{ handle: Handle | null } | null>(null);
  return {
    hold: (level: number) => {
      held.current = { handle: handleFor(levels, level) };
    },
    move: (level: number) => {
      if (!held.current) return;
      held.current.handle ??= handleFor(levels, level);
      if (held.current.handle) onChange(moveHandle(levels, held.current.handle, level));
    },
    release: () => {
      held.current = null;
    },
  };
}

/**
 * Pointer handling for both handles together. Two native sliders would each only know their own
 * handle, and the one on top of an equal pair could be dragged one way only.
 * Nothing moves on the press itself, so a finger that goes on to scroll the page changes nothing.
 */
export function useRangeDrag(levels: Levels, onChange: (levels: Levels) => void) {
  const { hold, move, release } = useHeldHandle(levels, onChange);
  return {
    onPointerDown: (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      hold(levelUnder(event));
    },
    onPointerMove: (event: PointerEvent) => move(levelUnder(event)),
    onPointerUp: (event: PointerEvent) => {
      move(levelUnder(event));
      release();
    },
    onPointerCancel: release,
  };
}
