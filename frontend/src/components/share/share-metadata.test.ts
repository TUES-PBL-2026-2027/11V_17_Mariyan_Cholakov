import { describe, expect, it } from 'vitest';
import type { PublicGame } from '@/lib/api';
import { shareMetadata } from './share-metadata';

// 18:00 in Sofia.
const GAME: PublicGame = {
  startsAt: '2026-11-24T16:00:00Z',
  endsAt: '2026-11-24T17:00:00Z',
  clubName: 'СОК УМБАЛ Лозенец',
  format: 'SINGLES',
  levelMin: 3.5,
  levelMax: 4,
  freeSpots: 1,
  status: 'OPEN',
};
const ABOUT = 'СОК УМБАЛ Лозенец · Intermediate to Skilled';

describe('shareMetadata', () => {
  it("names the format and Sofia's day and time", () => {
    expect(shareMetadata('x7Kp', GAME, 'open').title).toBe('Singles, Tue 24 Nov at 18:00');
    const doubles = shareMetadata('x7Kp', { ...GAME, format: 'DOUBLES' }, 'open');
    expect(doubles.title).toBe('Doubles, Tue 24 Nov at 18:00');
  });

  it.each([
    ['open', 1, '1 spot open'],
    ['open', 3, '3 spots open'],
    ['full', 0, 'Full'],
    ['cancelled', 1, 'Cancelled'],
    ['started', 1, 'Already started'],
  ] as const)('describes a game that is %s with %i free', (state, freeSpots, ending) => {
    const metadata = shareMetadata('x7Kp', { ...GAME, freeSpots }, state);

    expect(metadata.description).toBe(`${ABOUT} · ${ending}`);
  });

  it('gives chat apps the same words, the address of the page and its picture', () => {
    const { title, description, openGraph, twitter } = shareMetadata('x7Kp', GAME, 'open');
    const images = [
      {
        url: '/g/x7Kp/card.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'An invitation to a game of tennis on Deuce',
      },
    ];

    expect(openGraph).toEqual({
      title,
      description,
      images,
      url: '/g/x7Kp',
      type: 'website',
      siteName: 'Deuce',
    });
    expect(twitter).toEqual({ card: 'summary_large_image', title, description, images });
  });
});
