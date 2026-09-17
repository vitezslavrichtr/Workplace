/**
 * Responsive `sizes` per image role and placement.
 *
 * Declared once, here, and never `100vw` as a lazy default — an over-broad
 * `sizes` is the most common way a well-built site quietly ships a 2500px
 * image to a phone.
 *
 * Breakpoints match tokens.css: 480px, 768px, 1200px, 1600px.
 */

const MAXW = 1680

/** Editorial columns at each breakpoint, ignoring the folio rail. */
export const SIZES = {
  /** Full-bleed plate — the whole viewport, capped by the sheet. */
  bleed: `(min-width: ${MAXW}px) ${MAXW}px, 100vw`,

  /** Homepage plate, recto placement: 7 of 12 editorial columns. */
  recto: '(min-width: 1200px) 52vw, (min-width: 768px) 68vw, 100vw',

  /** Homepage plate, verso placement: 8 of 12. */
  verso: '(min-width: 1200px) 60vw, (min-width: 768px) 72vw, 100vw',

  /** Homepage plate, wide placement: the full editorial measure. */
  wide: '(min-width: 1200px) 90vw, 100vw',

  /** A pair of images side by side. */
  pair: '(min-width: 1200px) 42vw, (min-width: 768px) 44vw, 100vw',

  /** Three across. */
  third: '(min-width: 1200px) 28vw, (min-width: 768px) 30vw, 46vw',

  /** Case-study cover / portrait column. */
  portrait: '(min-width: 1200px) 34vw, (min-width: 768px) 42vw, 100vw',

  /** Index rail preview — always small. */
  preview: '180px',
} as const

export type SizeKey = keyof typeof SIZES
