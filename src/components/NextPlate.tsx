import Link from 'next/link'

import type { ProjectNeighbour } from '@/content/projects'
import { Sheet } from './Sheet'

import styles from './NextPlate.module.css'

/**
 * Previous and next.
 *
 * Numbering wraps at both ends: a portfolio of seven should never dead-end on
 * the last plate.
 */
export function NextPlate({
  prev,
  next,
}: {
  prev: ProjectNeighbour | null
  next: ProjectNeighbour | null
}) {
  if (!prev && !next) return null

  return (
    <nav className={styles.next} aria-label="More work">
      <Sheet className={styles.inner}>
        {prev ? (
          <Link href={`/work/${prev.slug}`} className={styles.link} data-dir="prev">
            <span className="mono">Previous</span>
            <span className={`${styles.title} d-2`}>{prev.title}</span>
            <span className={`${styles.meta} mono`}>
              {prev.client}
              {prev.year ? ` — ${prev.year}` : ''}
            </span>
          </Link>
        ) : null}

        {next ? (
          <Link href={`/work/${next.slug}`} className={styles.link} data-dir="next">
            <span className="mono">Next</span>
            <span className={`${styles.title} d-2`}>{next.title}</span>
            <span className={`${styles.meta} mono`}>
              {next.client}
              {next.year ? ` — ${next.year}` : ''}
            </span>
          </Link>
        ) : null}
      </Sheet>
    </nav>
  )
}
