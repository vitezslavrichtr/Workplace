import type { ReactNode } from 'react'

import { Rule } from './Rule'

import styles from './Break.module.css'

/**
 * The one break.
 *
 * Exactly one element per route steps off the grid, by exactly one gutter, in
 * a stated direction — and the hairline directly beneath it is that route's
 * only spot rule. The rule is what a reader notices the second time; that is
 * the point of it.
 *
 * There is never a second one on a route. Search for "the one break".
 */
export function Break({
  dir,
  children,
  rule = true,
  className,
}: {
  dir: 'left' | 'right'
  children: ReactNode
  /** The spot hairline beneath. Off only where the parent draws it full-bleed. */
  rule?: boolean
  className?: string
}) {
  return (
    <div
      className={[styles.break, dir === 'left' ? 'break--left' : 'break--right', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
      {rule ? <Rule weight="spot" /> : null}
    </div>
  )
}
