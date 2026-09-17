import Image from 'next/image'

import type { Project } from '@/lib/types'
import { SIZES } from '@/lib/sizes'
import { toKey } from '@/lib/disciplines'

import styles from './IndexRow.module.css'
import { Nav } from './Nav'

/**
 * One row of the index.
 *
 * A single <a> inside a single <li> — one tab stop per row, and the link's
 * accessible name already carries everything the visible column heads say, so
 * those are aria-hidden.
 *
 * The rail preview is pure CSS on :hover and :focus-within: keyboard and mouse
 * produce identical states, and there is no JavaScript behind it. Below 1200px
 * it does not render at all, and nothing is lost — the index is meant to be
 * read, not previewed.
 */
export function IndexRow({ project, number }: { project: Project; number: number }) {
  const plate = String(number).padStart(2, '0')

  return (
    <li
      className={styles.item}
      data-scale={project.scale}
      data-disciplines={project.categories.map(toKey).join(' ')}
    >
      <Nav href={`/work/${project.slug}`} className={styles.row}>
        <span className={`${styles.num} mono`}>{plate}</span>

        <span className={`${styles.title} d-3`} data-scale={project.scale}>
          {project.title}
        </span>

        <span className={`${styles.client} mono`}>{project.client}</span>

        <span className={`${styles.discipline} mono`}>{project.categories[0]}</span>

        {/* Omitted entirely when unconfirmed — the cell renders empty. */}
        <span className={`${styles.year} mono`}>{project.year ?? ''}</span>

        <span className={styles.preview} aria-hidden="true">
          <Image
            src={project.cover.src}
            alt=""
            width={360}
            height={240}
            sizes={SIZES.preview}
            quality={70}
            loading="lazy"
            className={styles.previewImage}
          />
        </span>
      </Nav>
    </li>
  )
}
