/**
 * Self-hosted typefaces.
 *
 * Archivo (Omnibus-Type, OFL) carries a width axis as well as weight, which is
 * what lets the display type be pushed wide without a second display face.
 * IBM Plex Mono (IBM, OFL) does metadata only — never body, never headings.
 *
 * Both are subset to Latin + Latin Extended-A by `scripts/subset-fonts.py`, so
 * Czech diacritics — í ě š č ř ž ý á é ú ů — are drawn in every weight and
 * width, not synthesised. Total webfont payload: 173kB.
 *
 * `next/font/local` fingerprints and self-hosts these, so there is no
 * third-party connection and no render-blocking stylesheet.
 */

import localFont from 'next/font/local'

export const sans = localFont({
  src: [{ path: '../fonts/Archivo-subset.woff2', style: 'normal', weight: '100 900' }],
  variable: '--font-sans',
  display: 'swap',
  preload: true,
  fallback: ['ui-sans-serif', 'system-ui', 'Segoe UI', 'Helvetica Neue', 'Arial', 'sans-serif'],
  adjustFontFallback: false,
})

export const mono = localFont({
  src: [
    { path: '../fonts/IBMPlexMono-Regular-subset.woff2', style: 'normal', weight: '400' },
    { path: '../fonts/IBMPlexMono-Medium-subset.woff2', style: 'normal', weight: '500' },
  ],
  variable: '--font-mono',
  display: 'swap',
  preload: true,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
  adjustFontFallback: false,
})

export const fontClassName = `${sans.variable} ${mono.variable}`
