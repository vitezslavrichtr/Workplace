'use client'

import { useEffect, useState } from 'react'

/**
 * The discoverable half of the grid overlay.
 *
 * A keyboard shortcut nobody is told about is a secret, not a feature, so the
 * imprint carries a real button that does the same thing as the G key.
 */
export function GridHint() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    const sync = () => {
      try {
        setOn(window.localStorage.getItem('rocenka.grid') === '1')
      } catch {
        /* storage unavailable */
      }
    }
    sync()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const toggle = () => {
    // The overlay owns the state; dispatching the key keeps one source of truth.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'g' }))
    setOn((previous) => !previous)
  }

  return (
    <p>
      <button type="button" className="mono link" aria-pressed={on} onClick={toggle}>
        <span lang="cs">Mřížka</span> — press G for the grid
      </button>
    </p>
  )
}
