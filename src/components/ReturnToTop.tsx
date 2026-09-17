'use client'

import { useEffect, useRef, useState } from 'react'

import { observeOnce } from '@/lib/observer'

import styles from './ReturnToTop.module.css'

/**
 * A way back up, on long pages only.
 *
 * Driven by a sentinel two viewports down, observed once — there is no scroll
 * listener anywhere in this codebase. Once it appears it stays; hiding it again
 * would need the listener this exists to avoid.
 */
export function ReturnToTop() {
  const sentinel = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const node = sentinel.current
    if (!node) return
    return observeOnce(node, () => setShown(true))
  }, [])

  return (
    <>
      <span ref={sentinel} className={styles.sentinel} aria-hidden="true" />
      {shown ? (
        <a href="#main" className={`${styles.link} return-to-top mono mono--ink`}>
          <span lang="cs">Nahoru</span>
          <svg width="11" height="11" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M6.5 12V1M6.5 1L1.5 6M6.5 1L11.5 6" stroke="currentColor" strokeWidth="1.3" />
          </svg>
          <span className="sr-only">Back to top</span>
        </a>
      ) : null}
    </>
  )
}
