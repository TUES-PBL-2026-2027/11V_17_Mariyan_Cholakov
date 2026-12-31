import { describe, expect, it } from 'vitest';
import { handleFor, levelAt, moveHandle } from './range';

const EQUAL = { levelMin: 3.5, levelMax: 3.5 };
const WIDE = { levelMin: 3, levelMax: 4.5 };

describe('the level range', () => {
  it.each([
    [-0.2, 2.5],
    [0, 2.5],
    [0.45, 3.5],
    [1.3, 5],
  ])('reads position %f as level %f', (position, level) => {
    expect(levelAt(position)).toBe(level);
  });

  it('takes the handle that lies nearer', () => {
    expect(handleFor(WIDE, 3.5)).toBe('levelMin');
    expect(handleFor(WIDE, 4)).toBe('levelMax');
  });

  it('waits for the direction when both stand under the pointer', () => {
    expect(handleFor(EQUAL, 3.5)).toBeNull();
    expect(handleFor(EQUAL, 3)).toBe('levelMin');
    expect(handleFor(EQUAL, 4)).toBe('levelMax');
  });

  it('stops each handle at the other', () => {
    expect(moveHandle(WIDE, 'levelMin', 5)).toEqual({ levelMin: 4.5, levelMax: 4.5 });
    expect(moveHandle(WIDE, 'levelMax', 2.5)).toEqual({ levelMin: 3, levelMax: 3 });
  });
});
