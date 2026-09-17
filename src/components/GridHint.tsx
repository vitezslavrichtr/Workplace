'use client'

import { useSyncExternalStore } from 'react'

import { getServerSnapshot, getSnapshot, subscribe, toggleGrid } from '@/lib/grid-store'

/**
 * The discoverable half of the grid overlay.
 *
 * A keyboard shortcut nobody is told about is a secret, not a feature, so the
 * imprint carries a real button that does the same thing as the G key. Both
 * read the same store, so they can never disagree.
 */
export function GridHint() {
  const on = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  return (
    <p>
      <button type="button" className="mono link" aria-pressed={on} onClick={() => toggleGrid()}>
        <span lang="cs">Mřížka</span> — press G for the grid
      </button>
    </p>
  )
}
