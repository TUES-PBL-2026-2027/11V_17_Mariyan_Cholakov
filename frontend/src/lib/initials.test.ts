import { describe, expect, it } from 'vitest';
import { initials } from './initials';

describe('initials', () => {
  it.each([
    ['Stefan K.', 'SK'],
    ['Mariyan', 'M'],
    ['ана мария иванова', 'АИ'],
    ['  Georgi    Petrov  ', 'GP'],
    ['🎾 Ivan', '🎾I'],
    ['E\u0301mile Zola', 'E\u0301Z'],
    ['   ', ''],
  ])('takes %j to %j', (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
