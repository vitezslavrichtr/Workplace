'use client'

import { useEffect, useRef } from 'react'

import { observeOnce } from '@/lib/observer'

/**
 * A hairline.
 *
 * A 1px block element, never a border, so it can be drawn with scaleX — the
 * only reveal motion on the site. Type never animates and neither do images;
 * only the press marks arrive.
 *
 * The drawn state is the CSS default. The hidden start is gated behind the
 * `.js` class, so with JavaScript off — or under reduced motion — the rule is
 * simply already there.
 */
export function Rule({
  weight = 'hair',
  span = 'page',
  draw = false,
  index = 0,
  className,
}: {
  weight?: 'hair' | 'strong' | 'spot'
  span?: 'page' | 'bleed' | 'measure'
  draw?: boolean
  /** Stagger position. Capped at 6 so a long list never crawls. */
  index?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node || !draw) return
    return observeOnce(node, (element) => {
      ;(element as HTMLElement).dataset.draw = 'drawn'
    })
  }, [draw])

  const classes = [
    'rule',
    weight === 'strong' && 'rule--strong',
    weight === 'spot' && 'rule--spot',
    span === 'bleed' && 'bleed-full',
    span === 'measure' && 'measure',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={classes}
      data-draw={draw ? '' : undefined}
      style={draw ? ({ '--draw-delay': `${Math.min(index, 6) * 60}ms` } as React.CSSProperties) : undefined}
    />
  )
}
