/**
 * One shared IntersectionObserver for the whole site.
 *
 * There is no scroll listener anywhere in this codebase. Elements register
 * here, fire once, and are unobserved immediately — nothing keeps watching
 * anything after it has been seen.
 */

type Fire = (element: Element) => void

let observer: IntersectionObserver | null = null
const callbacks = new WeakMap<Element, Fire>()

function get(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return null

  observer ??= new IntersectionObserver(
    (entries, self) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        callbacks.get(entry.target)?.(entry.target)
        callbacks.delete(entry.target)
        self.unobserve(entry.target)
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
  )

  return observer
}

/** Returns a cleanup function. Fires `onEnter` at most once. */
export function observeOnce(element: Element, onEnter: Fire): () => void {
  const io = get()

  // No observer available: confirm the final state immediately, never withhold.
  if (!io) {
    onEnter(element)
    return () => {}
  }

  callbacks.set(element, onEnter)
  io.observe(element)

  return () => {
    callbacks.delete(element)
    io.unobserve(element)
  }
}
