
import type { AspectRatio, Project } from '@/lib/types'
import { Figure } from './Figure'
import { Sheet } from './Sheet'
import { toKey } from '@/lib/disciplines'

import styles from './PlatesGrid.module.css'
import { Nav } from './Nav'

/**
 * The plates view.
 *
 * Span is derived from each plate's real aspect ratio — that is the whole
 * placement algorithm. No Math.random(), no nth-child trickery. The ragged
 * right edge is a true report on the shape of the work: a poster-heavy year
 * looks different from a key-art-heavy one, automatically, forever.
 *
 * Dense packing is deliberately off. Reordering would lie about sequence.
 */
const SPAN: Record<AspectRatio, string> = {
  '16:9': 'wide',
  '3:2': 'half',
  '5:4': 'half',
  '1:1': 'quarter',
  '4:5': 'quarter',
  '2:3': 'quarter',
  '9:16': 'quarter',
}

const SIZES_BY_SPAN: Record<string, string> = {
  wide: '(min-width: 1200px) 62vw, (min-width: 768px) 72vw, 100vw',
  half: '(min-width: 1200px) 46vw, (min-width: 768px) 48vw, 100vw',
  quarter: '(min-width: 1200px) 30vw, (min-width: 768px) 36vw, 50vw',
}

/** Column spans at the 12-column breakpoint, used to find the first row. */
const COLS_12: Record<string, number> = { wide: 8, half: 6, quarter: 4 }

/**
 * Which plate closes the first row at 12 columns. Derived from the declared
 * spans, so it stays correct when a project's format changes.
 */
function lastOfFirstRow(projects: Project[]): number {
  let used = 0
  for (let i = 0; i < projects.length; i += 1) {
    const cover = projects[i]?.cover
    if (!cover) break
    const span = COLS_12[SPAN[cover.ratio]] ?? 6
    if (used + span > 12) return i - 1
    used += span
    if (used === 12) return i
  }
  return projects.length - 1
}

export function PlatesGrid({
  projects,
  numbers,
}: {
  projects: Project[]
  numbers: Map<string, number>
}) {
  const breakIndex = lastOfFirstRow(projects)

  return (
    <Sheet as="div" className={styles.sheet}>
      <ul className={styles.grid}>
        {projects.map((project, i) => {
          const span = SPAN[project.cover.ratio]
          const plate = String(numbers.get(project.slug) ?? i + 1).padStart(2, '0')

          return (
            <li
              key={project.slug}
              className={styles.cell}
              data-span={span}
              /* The one break on this view: the first row's last plate
                 overhangs the right page margin by one gutter. */
              data-break={i === breakIndex ? 'right' : undefined}
              data-disciplines={project.categories.map(toKey).join(' ')}
            >
              <Nav href={`/work/${project.slug}`} className={`${styles.link} plate-link`}>
                <Figure
                  image={project.cover}
                  sizes={SIZES_BY_SPAN[span] ?? SIZES_BY_SPAN.half!}
                  rule={false}
                  bare
                />
                <span className="rule" aria-hidden="true" />
                <p className={styles.caption}>
                  <span className={`${styles.num} mono`}>{plate}</span>
                  <span className={`${styles.title} d-3`}>{project.title}</span>
                  <span className={`${styles.meta} mono`}>
                    {project.client}
                    {project.year ? ` — ${project.year}` : ''}
                  </span>
                </p>
              </Nav>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
