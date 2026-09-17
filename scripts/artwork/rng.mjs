/**
 * Deterministic PRNG. Artwork must be byte-stable across runs so regenerating
 * placeholders never churns the repository.
 */

export function hash(str) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

export function rng(seed) {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.range = (min, max) => min + next() * (max - min)
  next.int = (min, max) => Math.floor(next.range(min, max + 1))
  next.pick = (arr) => arr[next.int(0, arr.length - 1)]
  next.bool = (p = 0.5) => next() < p
  next.shuffle = (arr) => {
    const out = arr.slice()
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = next.int(0, i)
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return next
}
