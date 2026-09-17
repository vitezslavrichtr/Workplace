import Link from 'next/link'

import { Folio } from '@/components/Folio'
import { IndexRow } from '@/components/IndexRow'
import { PlatesGrid } from '@/components/PlatesGrid'
import { Sheet } from '@/components/Sheet'
import { orderedProjects } from '@/content/projects'
import { site } from '@/content/site'
import { disciplines, filterProjects } from '@/lib/disciplines'
import { pageMetadata } from '@/lib/seo'

import styles from './work.module.css'

export const metadata = pageMetadata({
  title: 'Index',
  description: `Selected work by ${site.name} — esports and sports graphic design, brand systems, tournament graphics, apparel and thumbnails.`,
  path: '/work',
})

type SearchParams = Promise<{ v?: string; d?: string }>

/**
 * The index.
 *
 * Two views of one dataset. State lives in the URL only — server-rendered,
 * shareable and crawlable, with no client JavaScript and no localStorage.
 *
 * Plate numbers never renumber when a filter is applied. Plate 04 is plate 04
 * forever; that is what makes this a catalogue rather than a list.
 */
export default async function WorkPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const view = params.v === 'plates' ? 'plates' : 'index'
  const active = params.d ?? 'all'

  const projects = filterProjects(active)
  const all = disciplines()

  /** Stable plate numbers, assigned from the unfiltered order. */
  const plateNumber = new Map(orderedProjects.map((p, i) => [p.slug, i + 1]))

  const href = (next: { v?: string; d?: string }) => {
    const query = new URLSearchParams()
    const v = next.v ?? (view === 'plates' ? 'plates' : undefined)
    const d = next.d ?? (active !== 'all' ? active : undefined)
    if (v === 'plates') query.set('v', 'plates')
    if (d && d !== 'all') query.set('d', d)
    const q = query.toString()
    return q ? `/work?${q}` : '/work'
  }

  return (
    <>
      <Sheet as="section" className={styles.head}>
        <Folio
          num="06"
          kind="section"
          label="Rejstřík"
          gloss={`${projects.length} of ${orderedProjects.length}`}
        />

        <div className={styles.headBody}>
          <h1 className={`${styles.title} d-1`} data-scale={3}>
            Index
          </h1>
          <p className={`${styles.count} mono`} aria-live="polite">
            {projects.length} {projects.length === 1 ? 'plate' : 'plates'} — 2022 / 2026
          </p>
        </div>

        <div className={styles.controls}>
          <nav className={styles.views} aria-label="View">
            <Link
              href={href({ v: undefined })}
              className={`${styles.view} mono ${view === 'index' ? 'mono--active' : ''}`}
              aria-current={view === 'index' ? 'true' : undefined}
            >
              Index
            </Link>
            <Link
              href={href({ v: 'plates' })}
              className={`${styles.view} mono ${view === 'plates' ? 'mono--active' : ''}`}
              aria-current={view === 'plates' ? 'true' : undefined}
            >
              Plates
            </Link>
          </nav>

          <nav className={styles.filters} aria-label="Filter by discipline">
            <Link
              href={href({ d: 'all' })}
              className={`${styles.chip} mono ${active === 'all' ? 'mono--active' : ''}`}
              aria-current={active === 'all' ? 'true' : undefined}
            >
              All
            </Link>
            {all.map((d) => (
              <Link
                key={d.key}
                href={href({ d: d.key })}
                className={`${styles.chip} mono ${active === d.key ? 'mono--active' : ''}`}
                aria-current={active === d.key ? 'true' : undefined}
              >
                {d.label}
              </Link>
            ))}
          </nav>
        </div>
      </Sheet>

      {projects.length === 0 ? (
        <Sheet className={styles.empty}>
          <p className={`${styles.emptyText} mono`} lang="cs">
            Žádné tabule — 00
          </p>
        </Sheet>
      ) : view === 'plates' ? (
        <PlatesGrid projects={projects} numbers={plateNumber} />
      ) : (
        <Sheet as="div" className={styles.list}>
          {/*
            The one break on this route: the column-head row hangs one gutter
            left into the folio rail, with a spot hairline beneath it.
          */}
          <div className={`${styles.columnHead} break--left`} aria-hidden="true">
            <span className="mono">No.</span>
            <span className="mono">Project</span>
            <span className="mono">Client</span>
            <span className="mono">Discipline</span>
            <span className={`${styles.yearHead} mono`}>Year</span>
          </div>
          <span className={`${styles.headRule} rule rule--spot break--left`} aria-hidden="true" />

          <ol className={styles.rows}>
            {projects.map((project) => (
              <IndexRow
                key={project.slug}
                project={project}
                number={plateNumber.get(project.slug) ?? 0}
              />
            ))}
          </ol>
        </Sheet>
      )}
    </>
  )
}
