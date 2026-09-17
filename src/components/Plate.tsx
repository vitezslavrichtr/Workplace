import Link from 'next/link'

import type { Project } from '@/lib/types'
import { SIZES } from '@/lib/sizes'
import { Figure } from './Figure'
import { Folio } from './Folio'
import { SpecList } from './SpecList'

import styles from './Plate.module.css'

/**
 * Placement. Consecutive plates alternate recto/verso the way facing pages do
 * in a book. `wide` is reserved for 16:9 covers and used once per run — full
 * width only reads as emphasis if it is rare.
 */
export type PlatePlacement = 'recto' | 'verso' | 'wide'

const PLACEMENT_SIZES: Record<PlatePlacement, string> = {
  recto: SIZES.recto,
  verso: SIZES.verso,
  wide: SIZES.wide,
}

/**
 * A plate: one project, placed on the sheet.
 *
 * The whole block is a single link wrapping an article — one tab stop, one
 * target, and the caption is part of the link rather than a separate
 * "read more" that a screen reader has to hunt for.
 */
export function Plate({
  project,
  number,
  placement,
  priority = false,
  bleed,
}: {
  project: Project
  /** Stable. A plate keeps its number; filters never renumber it. */
  number: number
  placement: PlatePlacement
  priority?: boolean
  bleed?: 'right'
}) {
  const plate = String(number).padStart(2, '0')

  return (
    <article
      className={`${styles.plate} sheet`}
      data-placement={placement}
      data-bleed={bleed}
    >
      <Folio num={plate} />

      <Link href={`/work/${project.slug}`} className={`${styles.link} plate-link`}>
        <div className={styles.media}>
          <Figure
            image={project.cover}
            sizes={PLACEMENT_SIZES[placement]}
            priority={priority}
            rule={false}
            bare
          />
          <span className="rule" aria-hidden="true" />
        </div>

        <div className={styles.caption}>
          <h3 className={`${styles.title} d-1`} data-scale={project.scale}>
            {project.title}
          </h3>

          <SpecList
            className={styles.specs}
            columns={placement === 'wide' ? 4 : 2}
            items={[
              { label: 'Client', value: project.client },
              { label: 'Year', value: project.year },
              { label: 'Role', value: project.role.join(', ') },
              { label: 'Discipline', value: project.categories.join(', ') },
            ]}
          />

          <p className={`${styles.summary} body`}>{project.summary}</p>
        </div>
      </Link>
    </article>
  )
}
