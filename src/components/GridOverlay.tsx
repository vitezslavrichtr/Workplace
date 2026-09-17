'use client'

import { useCallback, useEffect, useState } from 'react'

import styles from './GridOverlay.module.css'

const STORAGE_KEY = 'rocenka.grid'

/**
 * Press G to see the grid the site is set on.
 *
 * A grid-driven portfolio that hides its grid is being coy. This is provably
 * the real grid: it renders the same `.sheet` class and reads the same
 * `--folio / --cols / --gutter / --margin / --baseline` custom properties the
 * layout does. If the overlay ever needed a hard-coded value, the overlay would
 * not be wrong — the layout would be.
 */
export function GridOverlay() {
  const [on, setOn] = useState(false)
  const [legend, setLegend] = useState({ cols: 12, gutter: 24, baseline: 9 })

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '1') setOn(true)
    } catch {
      /* storage unavailable — the toggle still works for this session */
    }
  }, [])

  const read = useCallback(() => {
    const css = getComputedStyle(document.documentElement)
    const n = (name: string, fallback: number) => {
      const parsed = Number.parseFloat(css.getPropertyValue(name))
      return Number.isNaN(parsed) ? fallback : parsed
    }
    setLegend({
      cols: n('--cols', 12),
      gutter: n('--gutter', 24),
      baseline: n('--baseline', 9),
    })
  }, [])

  useEffect(() => {
    if (!on) return
    read()
    window.addEventListener('resize', read, { passive: true })
    return () => window.removeEventListener('resize', read)
  }, [on, read])

  const toggle = useCallback(() => {
    setOn((previous) => {
      const next = !previous
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        /* not persisted */
      }
      return next
    })
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'g' && event.key !== 'G') return
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (event.isComposing) return

      const active = document.activeElement as HTMLElement | null
      if (active?.isContentEditable) return
      if (active && /^(input|textarea|select)$/i.test(active.tagName)) return

      event.preventDefault()
      toggle()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle])

  return (
    <>
      <div aria-live="polite" className="sr-only">
        {on ? 'Grid overlay on' : ''}
      </div>

      {on ? (
        <div className={`${styles.overlay} grid-overlay`} aria-hidden="true" inert>
          <div className={`${styles.columns} sheet`}>
            <i className={styles.rail} />
            {Array.from({ length: legend.cols }, (_, i) => (
              <i key={i} className={styles.column} />
            ))}
          </div>
          <div className={styles.baselines} />
          <p className={`${styles.legend} mono`}>
            {legend.cols} col / {legend.gutter} gu / {legend.baseline} px base — g to hide
          </p>
        </div>
      ) : null}
    </>
  )
}
