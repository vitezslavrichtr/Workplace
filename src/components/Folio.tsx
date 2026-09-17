import type { ReactNode } from 'react'

import styles from './Folio.module.css'

/**
 * The folio rail.
 *
 * This is the site's persistent identifier — no logo, no watermark. It runs
 * down the left edge of every route at every breakpoint, carrying the plate
 * number, the section mark and the folio. Someone who sees two screenshots of
 * this site knows they are the same object because of the rail.
 *
 * It is never removed, never collapsed and never zero-width. On a phone it
 * narrows to 44px and stacks its label; it does not disappear.
 */
export function Folio({
  num,
  kind = 'plate',
  label,
  gloss,
  mark = false,
  note,
}: {
  /** The number, e.g. "03". */
  num?: string
  /**
   * `plate` prints `TAB. 03` and belongs to a project. `section` prints `03`
   * and belongs to a part of the page. They share the rail, so they must never
   * look alike — otherwise plate 04 and section 04 read as the same thing.
   */
  kind?: 'plate' | 'section'
  /** Czech section label, e.g. "VÝBĚR". */
  label?: string
  /** English gloss, printed beneath the label. */
  gloss?: string
  /** A filled spot square — the current item. */
  mark?: boolean
  note?: ReactNode
}) {
  return (
    <div className={`${styles.rail} col-rail`}>
      {num ? (
        <p className={`${styles.num} micro`} data-kind={kind}>
          {kind === 'plate' ? <span className={styles.tab}>Tab.</span> : null}
          <span className={styles.figure}>{num}</span>
        </p>
      ) : null}

      {mark ? <span className={styles.mark} aria-hidden="true" /> : null}

      {label ? (
        <p className={styles.label}>
          <span className="mono mono--ink" lang="cs">
            {label}
          </span>
          {gloss ? <span className={`${styles.gloss} micro`}>{gloss}</span> : null}
        </p>
      ) : null}

      {note ? <div className={styles.note}>{note}</div> : null}
    </div>
  )
}
