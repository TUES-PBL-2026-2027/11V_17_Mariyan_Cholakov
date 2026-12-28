import { describe, expect, it } from 'vitest';
import { agoText } from './ago';

// Noon in Sofia, on a Monday.
const NOW = new Date('2026-12-28T10:00:00Z');

describe('agoText', () => {
  it.each([
    ['2026-12-28T09:59:30Z', 'Just now'],
    // The device's clock is behind the server's.
    ['2026-12-28T10:05:00Z', 'Just now'],
    ['2026-12-28T09:50:00Z', '10 min ago'],
    ['2026-12-28T07:00:00Z', '3 h ago'],
    // 23:00 on Sunday in Sofia.
    ['2026-12-27T21:00:00Z', 'Yesterday'],
    ['2026-12-26T10:00:00Z', 'Sat'],
    ['2026-12-22T10:00:00Z', 'Tue'],
    ['2026-12-21T10:00:00Z', '21 Dec'],
    ['2025-11-24T10:00:00Z', '24 Nov 2025'],
  ])('writes %s as %s', (instant, expected) => {
    expect(agoText(instant, NOW)).toBe(expected);
  });

  it('counts minutes across midnight, not days', () => {
    // 23:50 seen at 00:05 in Sofia.
    const text = agoText('2026-12-27T21:50:00Z', new Date('2026-12-27T22:05:00Z'));

    expect(text).toBe('15 min ago');
  });
});
