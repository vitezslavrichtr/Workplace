import { Folio } from '@/components/Folio'
import { IndexRow } from '@/components/IndexRow'
import { PlatesGrid } from '@/components/PlatesGrid'
import { Sheet } from '@/components/Sheet'
import { orderedProjects } from '@/content/projects'
import { disciplines } from '@/lib/disciplines'

import styles from '@/app/work/work.module.css'

/**
 * The index.
 *
 * Two views of one dataset, plus the discipline filter. State lives in the URL
 * only — no component state and no localStorage — so every view is a real,
 * shareable, bookmarkable address.
 *
 * Every plate is rendered here, on the server, in both views. The URL state is
 * applied by <IndexState> setting two attributes on the wrapper, and the
 * hiding is done in CSS. That means a crawler and a visitor with JavaScript
 * disabled both get the complete catalogue rather than an empty page, the
 * filter is instant, and the whole site exports as static files.
 *
 * Plate numbers never renumber when a filter is applied. Plate 04 is plate 04
 * forever; that is what makes this a catalogue rather than a list.
 */
export function WorkIndex() {
  // The server renders the unfiltered catalogue. <IndexState> decides what is
  // shown from the URL; these are the defaults the HTML ships with.
  const projects = orderedProjects
  const all = disciplines()

  /** Stable plate numbers, assigned from the unfiltered order. */
  const plateNumber = new Map(orderedProjects.map((p, i) => [p.slug, i + 1]))

  /**
   * Real, shareable addresses. The HTML ships the unfiltered state, so each
   * link carries only its own parameter; <IndexState> keeps the other one in
   * place as the visitor moves between them.
   */
  const href = (next: { v?: 'plates'; d?: string }) => {
    const query = new URLSearchParams()
    if (next.v === 'plates') query.set('v', 'plates')
    if (next.d && next.d !== 'all') query.set('d', next.d)
    const q = query.toString()
    return q ? `/work?${q}` : '/work'
  }

  return (
    <div id="index" data-view="index" data-discipline="all">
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
            <span data-count>{projects.length}</span>{' '}
            {projects.length === 1 ? 'plate' : 'plates'} — 2022 / 2026
          </p>
        </div>

        <div className={styles.controls}>
          <nav className={styles.views} aria-label="View">
            {/*
              Plain anchors, not <Link>: the static HTML is the same file for
              every query string, so these are navigations to the same document
              with a different address. <IndexState> composes the two
              parameters, which it can only do on a real href attribute.
            */}
            <a href={href({ v: undefined })} className={`${styles.view} mono`} data-view-link="index">
              Index
            </a>
            <a href={href({ v: 'plates' })} className={`${styles.view} mono`} data-view-link="plates">
              Plates
            </a>
          </nav>

          <nav className={styles.filters} aria-label="Filter by discipline">
            <a href={href({ d: 'all' })} className={`${styles.chip} mono`} data-chip="all">
              All
            </a>
            {all.map((d) => (
              <a
                key={d.key}
                href={href({ d: d.key })}
                className={`${styles.chip} mono`}
                data-chip={d.key}
              >
                {d.label}
              </a>
            ))}
          </nav>
        </div>
      </Sheet>

      <Sheet className={styles.empty} data-empty>
        <p className={`${styles.emptyText} mono`} lang="cs">
          Žádné tabule — 00
        </p>
      </Sheet>

      <div data-pane="plates">
        <PlatesGrid projects={projects} numbers={plateNumber} />
      </div>

      <div data-pane="index">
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
      </div>
    </div>
  )
}
