import type { NextConfig } from 'next';

const API_ORIGIN = process.env.API_ORIGIN ?? 'http://localhost:8080';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Without this, `next dev` writes instruction files that are not part of the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The API is served from the app's own origin, so the backend needs no CORS setup.
  rewrites: async () => [{ source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` }],
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
