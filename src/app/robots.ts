import type { MetadataRoute } from 'next'

/** Derived entirely from local content, so it is generated at build time. */
export const dynamic = 'force-static'
import { site } from '@/content/site'

export default function robots(): MetadataRoute.Robots {
  const base = site.url.replace(/\/$/, '')
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
