import { Fillable } from './Fillable'
import { Folio } from './Folio'
import { GridHint } from './GridHint'
import { Sheet } from './Sheet'
import { contact, site } from '@/content/site'

import styles from './Imprint.module.css'

const SOCIAL_SLOTS = ['Instagram', 'X', 'Behance', 'LinkedIn'] as const

/** Build date from the commit, injected at compile time. Real, unfakeable. */
const IMPRESSION = process.env.NEXT_PUBLIC_BUILD_DATE ?? ''

/**
 * The imprint — the last plane of every route, and the contact section.
 *
 * Where no handle has been supplied the slot is still printed as a ruled blank,
 * exactly like a blank on a form, so an empty field reads as a slot rather than
 * as a bug — and the designer can see where to type.
 */
export function Imprint() {
  const year = new Date().getFullYear()
  const supplied = new Map(contact.socials.map((s) => [s.label.toLowerCase(), s.href]))

  return (
    <footer className={styles.imprint} id="contact">
      <Sheet className={styles.inner}>
        <Folio num="—" />

        <div className={styles.contact}>
          <a className={`${styles.email} d-2`} href={`mailto:${site.email}`}>
            {site.email}
          </a>

          <ul className={styles.socials}>
            {SOCIAL_SLOTS.map((label) => {
              const href = supplied.get(label.toLowerCase())
              return (
                <li key={label}>
                  {href ? (
                    <a className="mono mono--ink link" href={href} rel="me noreferrer" target="_blank">
                      {label}
                    </a>
                  ) : (
                    <Fillable label={label} />
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        <div className={styles.colophon}>
          <p className="mono" lang="cs">
            Sazba: Archivo &amp; IBM Plex Mono
          </p>
          <p className="mono">Next.js — no tracking, no cookies</p>
          <p className="mono">Colours: #EFECE3 / #111110 / #B82613</p>
          <GridHint />
          <p className="mono">© {year} {site.name}</p>
        </div>

        <p className={`${styles.folio} micro`}>
          Fol. 01{IMPRESSION ? ` — impression ${IMPRESSION}` : ''}
        </p>
      </Sheet>
    </footer>
  )
}
