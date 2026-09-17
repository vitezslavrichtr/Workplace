import NextLink from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

/**
 * An internal link.
 *
 * On a served build this is `next/link`: client-side navigation, with the
 * route prefetched.
 *
 * In a static export it is a plain anchor. The client router fetches
 * per-segment payload files whose names begin with an underscore, which some
 * static hosts reserve; and for eleven prerendered pages a full document load
 * is fast and gets the cross-document view transition anyway. Nothing about
 * the page changes — only how the browser gets to the next one.
 */
const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1'

type Props = { href: string; children: ReactNode } & Omit<
  ComponentProps<'a'>,
  'href' | 'children'
>

export function Nav({ href, children, ...rest }: Props) {
  if (STATIC_EXPORT) {
    // Exported pages live at `<route>/index.html`, so links keep a trailing slash.
    const target = href.startsWith('/') && !href.includes('#') && !href.endsWith('/')
      ? `${href}/`
      : href
    return (
      <a href={target} {...rest}>
        {children}
      </a>
    )
  }

  return (
    <NextLink {...(rest as Omit<ComponentProps<typeof NextLink>, 'href' | 'children'>)} href={href}>
      {children}
    </NextLink>
  )
}
