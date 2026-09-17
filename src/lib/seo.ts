import type { Metadata } from 'next'
import { site } from '@/content/site'

const base = site.url.replace(/\/$/, '')

/** Absolute URL for a site-relative path — Open Graph requires absolute. */
export function absolute(pathname: string): string {
  return `${base}${pathname.startsWith('/') ? pathname : `/${pathname}`}`
}

interface PageMetaInput {
  title: string
  description: string
  /** Site-relative, e.g. `/work/gmg-hockey`. */
  path: string
  /** Site-relative image path. Falls back to the generated share card. */
  image?: string
  imageAlt?: string
  type?: 'website' | 'article'
}

/**
 * One place that builds title, canonical, Open Graph and Twitter metadata so
 * no page can quietly ship without them.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = '/images/og.webp',
  imageAlt,
  type = 'website',
}: PageMetaInput): Metadata {
  const url = absolute(path)
  const ogImage = {
    url: absolute(image),
    width: 1500,
    height: 844,
    alt: imageAlt ?? `${title} — ${site.name}`,
  }

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} — ${site.name}`,
      description,
      url,
      siteName: site.name,
      locale: 'en_GB',
      type,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} — ${site.name}`,
      description,
      images: [ogImage.url],
    },
  }
}

/** Person + website structured data, emitted once in the root layout. */
export function personJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.name,
    url: base,
    email: `mailto:${site.email}`,
    jobTitle: 'Graphic Designer',
    description: site.description,
    address: { '@type': 'PostalAddress', addressCountry: 'CZ' },
    worksFor: { '@type': 'Organization', name: 'SINNERS Esports' },
    knowsAbout: [
      'Graphic design',
      'Esports design',
      'Brand identity',
      'Tournament graphics',
      'Apparel design',
      '3D design',
    ],
  }
}
