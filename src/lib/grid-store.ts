/**
 * The grid overlay toggle.
 *
 * A tiny external store rather than component state, because two components
 * need the same value — the overlay itself and the button in the imprint — and
 * because the source of truth lives outside React, in localStorage.
 *
 * This is the only localStorage key on the site. Every read and write is
 * wrapped, and the page renders correctly when storage throws (private mode,
 * blocked site data).
 */

const KEY = 'rocenka.grid'

let value = false
let hydrated = false
const listeners = new Set<() => void>()

function readStorage(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

function hydrate() {
  if (hydrated || typeof window === 'undefined') return
  hydrated = true
  value = readStorage()
}

export function subscribe(listener: () => void): () => void {
  hydrate()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot(): boolean {
  hydrate()
  return value
}

/** The server has no storage, so it always renders the overlay off. */
export function getServerSnapshot(): boolean {
  return false
}

export function setGrid(next: boolean) {
  hydrated = true
  value = next
  try {
    window.localStorage.setItem(KEY, next ? '1' : '0')
  } catch {
    /* not persisted — the toggle still works for this session */
  }
  for (const listener of listeners) listener()
}

export function toggleGrid() {
  setGrid(!getSnapshot())
}
