import { NTRP_MAX, NTRP_MIN, NTRP_STEP } from '@/lib/limits';

export interface Levels {
  levelMin: number;
  levelMax: number;
}

export type Handle = keyof Levels;

/** How far along the track a level stands, from 0 to 1. */
export function positionOf(level: number): number {
  return (level - NTRP_MIN) / (NTRP_MAX - NTRP_MIN);
}

export function levelAt(position: number): number {
  const onTrack = Math.min(Math.max(position, 0), 1);
  const steps = Math.round((onTrack * (NTRP_MAX - NTRP_MIN)) / NTRP_STEP);
  return NTRP_MIN + steps * NTRP_STEP;
}

/**
 * The handle a pointer at that level takes. Null while both stand right there, because only
 * the way the pointer goes next says which one is meant.
 */
export function handleFor({ levelMin, levelMax }: Levels, level: number): Handle | null {
  if (levelMin === levelMax) {
    if (level === levelMin) return null;
    return level < levelMin ? 'levelMin' : 'levelMax';
  }
  return Math.abs(level - levelMin) <= Math.abs(level - levelMax) ? 'levelMin' : 'levelMax';
}

/** A handle stops at the other one, so the two never cross. */
export function moveHandle(levels: Levels, handle: Handle, level: number): Levels {
  const { levelMin, levelMax } = levels;
  if (handle === 'levelMin') return { levelMin: Math.min(level, levelMax), levelMax };
  return { levelMin, levelMax: Math.max(level, levelMin) };
}
