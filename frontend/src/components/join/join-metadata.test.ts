import { describe, expect, it } from 'vitest';
import { SITE_IMAGES } from '@/lib/site-metadata';
import { joinMetadata } from './join-metadata';

describe('joinMetadata', () => {
  it("names the group, the page's address and the site's picture", () => {
    const title = 'Office Friday';
    const description = 'Join the group on Deuce: games, scores and a leaderboard for the group.';

    const metadata = joinMetadata('LT7k2', title);

    expect(metadata).toEqual({
      title,
      description,
      openGraph: {
        title,
        description,
        url: '/j/LT7k2',
        type: 'website',
        siteName: 'Deuce',
        images: SITE_IMAGES,
      },
      twitter: { card: 'summary_large_image', title, description, images: SITE_IMAGES },
    });
  });
});
