import type { NextConfig } from 'next'
import { execSync } from 'node:child_process'

/** The impression date, taken from the commit. Real, unfakeable, zero runtime cost. */
function buildDate(): string {
  try {
    return execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim()
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

/**
 * `PREVIEW_EXPORT=1` builds the site as plain static files (`npm run export`),
 * for hosting anywhere without a Node server. Every route is statically
 * renderable, so nothing is lost — only the image optimiser, which needs a
 * server, so the export ships the source files as they are.
 */
const isExport = process.env.PREVIEW_EXPORT === '1'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  env: {
    NEXT_PUBLIC_BUILD_DATE: buildDate(),
    // <Nav> reads this to decide between client-side and full-page navigation.
    NEXT_PUBLIC_STATIC_EXPORT: isExport ? '1' : '0',
  },

  ...(isExport ? { output: 'export' as const, trailingSlash: true } : {}),

  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [420, 640, 828, 1080, 1280, 1600, 1920, 2560],
    imageSizes: [180, 256, 384, 512],
    // Next 16 rejects any quality not declared here. 82 for plates, 70 for the
    // index rail preview, 75 for anything that falls back to the default.
    qualities: [70, 75, 82],
    // A static export has no optimiser; the .webp sources are served directly.
    unoptimized: isExport,
  },

  // Headers need a server, so they are omitted from the static export.
  ...(isExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: '/:path*',
              headers: [
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
              ],
            },
            {
              // Fingerprinted by next/font — safe to cache forever.
              source: '/_next/static/:path*',
              headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
            },
          ]
        },
      }),
}

export default nextConfig
