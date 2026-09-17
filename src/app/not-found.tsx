
import { Folio } from '@/components/Folio'
import { Rule } from '@/components/Rule'
import { Sheet } from '@/components/Sheet'

import styles from './not-found.module.css'
import { Nav } from '@/components/Nav'

export const metadata = {
  title: 'Not found',
  robots: { index: false, follow: true },
}

/**
 * 404. No illustration, no apology copy, no search box.
 */
export default function NotFound() {
  return (
    <Sheet as="section" className={styles.notFound}>
      {/* The one break on this route: the plate number hangs one gutter left. */}
      <div className={`${styles.folio} break--left`}>
        <Folio num="——" kind="section" />
        <Rule weight="spot" />
      </div>

      <div className={styles.body}>
        <h1 className={`${styles.title} d-1`} data-scale={2} lang="cs">
          Tato tabule v ročence není.
        </h1>
        <p className={`${styles.gloss} mono`}>This plate is not in the annual — 404</p>
        <Nav href="/work" className={`${styles.link} d-2`}>
          Index →
        </Nav>
      </div>
    </Sheet>
  )
}
