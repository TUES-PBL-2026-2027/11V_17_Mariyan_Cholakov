// @vitest-environment node
import { unstable_getResponseFromNextConfig as answerOf } from 'next/experimental/testing/server';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

const ORIGIN = 'https://deuce.example';

describe('the security headers', () => {
  it.each(['/', '/games', '/g/abc', '/matches/9', '/sw.js', '/api/games'])(
    'are sent with %s',
    async (path) => {
      const { headers } = await answerOf({ url: `${ORIGIN}${path}`, nextConfig });

      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(headers.get('content-security-policy')).toBe("frame-ancestors 'none'");
      // It would cut Google's sign-in popup off from the page that opened it.
      expect(headers.has('cross-origin-opener-policy')).toBe(false);
    },
  );
});
