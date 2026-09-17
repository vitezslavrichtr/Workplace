'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { nav, site } from '@/content/site'

import styles from './Masthead.module.css'

/**
 * The running head.
 *
 * Static, not sticky — it scrolls away like a running head in a book. There is
 * no logo: the name is the mark, and the folio rail is what identifies the site
 * on every screen after this one.
 *
 * Navigation is in English because the prose is; the Czech runs through the
 * rail labels, the colophon and the 404, where it reads as authorship rather
 * than as an obstacle.
 */
export function Masthead() {
  const pathname = usePathname()

  const isCurrent = (href: string) => {
    if (!href.startsWith('/')) return false
    if (href === '/work') return pathname === '/work' || pathname.startsWith('/work/')
    return pathname === href
  }

  return (
    <header className={styles.masthead}>
      <div className={`${styles.inner} sheet`}>
        <Link href="/" className={`${styles.name} mono mono--ink`}>
          {site.name}
        </Link>

        <p className={`${styles.discipline} mono`} lang="cs">
          Grafický designér — Česká republika
        </p>

        <nav aria-label="Primary" className={styles.navZone}>
          <ul className={styles.nav}>
            {nav.map((item) => {
              const current = isCurrent(item.href)
              const className = `${styles.link} mono ${current ? 'mono--active' : ''}`

              return (
                <li key={item.href} className={styles.item}>
                  {current ? <span className={styles.mark} aria-hidden="true" /> : null}
                  {item.href.startsWith('/') ? (
                    <Link
                      href={item.href}
                      className={className}
                      aria-current={current ? 'page' : undefined}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a href={item.href} className={className}>
                      {item.label}
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      <span className={`${styles.underline} rule rule--strong`} aria-hidden="true" />
    </header>
  )
}
