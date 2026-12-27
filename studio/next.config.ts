/**
 * Next.js settings. `standalone` output is what the container runs. Security headers go on every
 * response (pages also get a nonce-based CSP from src/proxy.ts); HSTS only in production, where
 * the app is served over https. staleTimes keeps visited pages in the client router cache, and
 * devIndicators hides the Next.js badge in development.
 */
import path from 'node:path';
import type {NextConfig} from 'next';

const production = process.env.NODE_ENV === 'production';

const securityHeaders = [
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'X-Frame-Options', value: 'DENY'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'Cross-Origin-Opener-Policy', value: 'same-origin'},
  {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()'},
  ...(production
    ? [{key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains'}]
    : []),
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // No Next.js badge in the corner during development; build and runtime errors still show.
  devIndicators: false,
  // Channel pictures and video thumbnails come from YouTube's image hosts.
  images: {
    remotePatterns: [
      {protocol: 'https', hostname: 'yt3.ggpht.com'},
      {protocol: 'https', hostname: '*.ytimg.com'},
    ],
  },
  turbopack: {root: path.resolve(import.meta.dirname)},
  outputFileTracingRoot: path.resolve(import.meta.dirname),
  experimental: {
    staleTimes: {dynamic: 30, static: 300},
  },
  async headers() {
    return [{source: '/:path*', headers: securityHeaders}];
  },
};

export default nextConfig;
