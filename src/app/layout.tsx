import type { Metadata, Viewport } from 'next'

import { GridOverlay } from '@/components/GridOverlay'
import { Imprint } from '@/components/Imprint'
import { Masthead } from '@/components/Masthead'
import { ReturnToTop } from '@/components/ReturnToTop'
import { site } from '@/content/site'
import { fontClassName } from '@/lib/fonts'
import { absolute, personJsonLd } from '@/lib/seo'

import '@/styles/global.css'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Graphic Designer`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  keywords: [
    'graphic designer',
    'esports design',
    'sports design',
    'brand identity',
    'tournament graphics',
    'apparel design',
    'Blender',
    'Czech Republic',
  ],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    siteName: site.name,
    title: `${site.name} — Graphic Designer`,
    description: site.description,
    url: site.url,
    images: [
      {
        url: absolute('/images/og.webp'),
        width: 1500,
        height: 844,
        alt: `${site.name} — graphic designer, esports and sports`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${site.name} — Graphic Designer`,
    description: site.description,
    images: [absolute('/images/og.webp')],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  formatDetection: { telephone: false, address: false, email: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#EFECE3' },
    { media: '(prefers-color-scheme: dark)', color: '#14140F' },
  ],
}

/**
 * Adds `.js` before first paint.
 *
 * Every reveal defaults to its final state in CSS; the hidden starting state is
 * scoped to `.js`, so with JavaScript disabled the site is a complete, fully
 * legible document rather than a blank page waiting for an observer.
 */
const JS_FLAG = `document.documentElement.classList.add('js')`


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontClassName} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: JS_FLAG }} />
      </head>
      <body>
        <a className="skip-link mono mono--ink" href="#main">
          Skip to content
        </a>

        <Masthead />

        <main id="main">{children}</main>

        <Imprint />
        <ReturnToTop />
        <GridOverlay />

        <script
          type="application/ld+json"
          // A static object built in our own code — no external input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()) }}
        />
      </body>
    </html>
  )
}
