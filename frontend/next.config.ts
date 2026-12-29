import type { NextConfig } from 'next';
import { API_ORIGIN } from './src/lib/origins';

// No policy for scripts or openers: the theme script and Google's sign-in popup would break.
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // No other site can frame the app and have a tap land on something unseen.
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Without this, `next dev` writes instruction files that are not part of the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Chat apps read a link's tags from the first HTML, and not all of them are on Next's list of
  // bots. So metadata is never streamed into the body later.
  htmlLimitedBots: /.*/,
  headers: async () => [{ source: '/:path*', headers: SECURITY_HEADERS }],
  // The API is served from the app's own origin, so the backend needs no CORS setup.
  rewrites: async () => [{ source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` }],
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
