'use client'

import { useEffect } from 'react'

/**
 * Applies the index's URL state.
 *
 * The catalogue itself is rendered on the server, complete, in both views.
 * This reads `?v=` and `?d=` and decides what is shown — so with JavaScript
 * disabled the page is the full, correct index rather than an empty shell,
 * and with JavaScript the filter is instant.
 *
 * It reads `location.search` rather than `useSearchParams`, for two reasons:
 * the controls are plain anchors, so every change is a fresh document and
 * there is nothing to stay reactive to; and `useSearchParams` would force this
 * component's Suspense boundary to bail out of prerendering, which is exactly
 * what this design avoids.
 *
 * Renders nothing.
 */
export function IndexState() {
  useEffect(() => {
    console.log('[IndexState] mounted')
    const root = document.getElementById('index')
    if (!root) return

    const params = new URLSearchParams(window.location.search)
    const view = params.get('v') === 'plates' ? 'plates' : 'index'
    const discipline = params.get('d') ?? 'all'

    root.dataset.view = view
    root.dataset.discipline = discipline

    let shown = 0
    for (const item of root.querySelectorAll<HTMLElement>('[data-disciplines]')) {
      const matches =
        discipline === 'all' || (item.dataset.disciplines ?? '').split(' ').includes(discipline)
      item.hidden = !matches
      // Both panes carry every plate, so count one pane only.
      if (matches && item.closest('[data-pane="index"]')) shown += 1
    }

    const count = root.querySelector<HTMLElement>('[data-count]')
    if (count) count.textContent = String(shown)
    root.dataset.empty = shown === 0 ? 'true' : 'false'

    // Compose the two parameters, so switching view keeps the discipline and
    // switching discipline keeps the view.
    const address = (v: string, d: string) => {
      const query = new URLSearchParams()
      if (v === 'plates') query.set('v', 'plates')
      if (d !== 'all') query.set('d', d)
      const q = query.toString()
      return q ? `?${q}` : './'
    }

    for (const link of root.querySelectorAll<HTMLAnchorElement>('[data-view-link]')) {
      const key = link.dataset.viewLink ?? 'index'
      link.setAttribute('href', address(key, discipline))
      if (key === view) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    }

    for (const chip of root.querySelectorAll<HTMLAnchorElement>('[data-chip]')) {
      const key = chip.dataset.chip ?? 'all'
      chip.setAttribute('href', address(view, key))
      if (key === discipline) chip.setAttribute('aria-current', 'true')
      else chip.removeAttribute('aria-current')
    }
  }, [])

  return null
}
