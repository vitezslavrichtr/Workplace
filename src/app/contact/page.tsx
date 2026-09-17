import { Fillable } from '@/components/Fillable'
import { Folio } from '@/components/Folio'
import { Rule } from '@/components/Rule'
import { Sheet } from '@/components/Sheet'
import { contact, site } from '@/content/site'
import { pageMetadata } from '@/lib/seo'

import styles from './contact.module.css'

export const metadata = pageMetadata({
  title: 'Contact',
  description: `Get in touch with ${site.name} — freelance graphic design for teams, tournaments and sports brands. ${site.email}`,
  path: '/contact',
})

const SOCIAL_SLOTS = ['Instagram', 'X', 'Behance', 'LinkedIn'] as const

/**
 * Contact.
 *
 * No form. A form is a worse mailto that loses your draft and tells you
 * nothing about who read it. The address is the largest thing on the page
 * after the name, set lowercase exactly as written.
 */
export default function ContactPage() {
  const supplied = new Map(contact.socials.map((s) => [s.label.toLowerCase(), s.href]))

  return (
    <>
      <Sheet as="section" className={styles.contact} aria-labelledby="contact-heading">
        <Folio num="00" kind="section" label="Kontakt" gloss="Contact" />

        <div className={styles.body}>
          <h1 id="contact-heading" className={`${styles.heading} d-2`}>
            {contact.heading}
          </h1>

          {/*
            The one break on this route: the address overhangs one gutter left
            into the folio rail, with a spot hairline beneath it.
          */}
          <div className={`${styles.emailWrap} break--left`}>
            <a className={`${styles.email} d-display`} href={`mailto:${site.email}`}>
              {site.email}
            </a>
            <Rule weight="spot" />
          </div>

          <div className={styles.lines}>
            {contact.lines.map((line) => (
              <p key={line} className={`${styles.line} body`} lang="en">
                {line}
              </p>
            ))}
            <p className={`${styles.meta} mono`}>{contact.meta}</p>
          </div>
        </div>

        <div className={styles.elsewhere}>
          <h2 className={`${styles.elsewhereTitle} mono mono--ink`}>Elsewhere</h2>
          <ul className={styles.socials}>
            {SOCIAL_SLOTS.map((label) => {
              const href = supplied.get(label.toLowerCase())
              return (
                <li key={label} className={styles.social}>
                  {href ? (
                    <a className="mono mono--ink link" href={href} rel="me noreferrer" target="_blank">
                      {label}
                    </a>
                  ) : (
                    <Fillable label={label} width="10ch" />
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </Sheet>
    </>
  )
}
