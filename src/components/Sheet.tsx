import type { ElementType, ReactNode } from 'react'

/**
 * The grid wrapper: a fixed folio rail followed by the editorial columns.
 *
 * It re-declares nothing — `--folio`, `--cols`, `--gutter` and `--margin` all
 * come from `:root`, which is what lets the grid overlay prove it is drawing
 * the real layout rather than a copy of it.
 */
export function Sheet({
  as: Tag = 'div',
  ground,
  bleed = false,
  className,
  children,
  ...rest
}: {
  as?: ElementType
  ground?: 'paper' | 'alt' | 'white'
  bleed?: boolean
  className?: string
  children: ReactNode
} & Record<string, unknown>) {
  const classes = [
    'sheet',
    ground === 'alt' && 'ground-alt',
    ground === 'white' && 'ground-white',
    bleed && 'bleed-full',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}
