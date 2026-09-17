import Image from 'next/image'

import { RATIO, type ProjectImage } from '@/lib/types'

import styles from './Figure.module.css'

/** Master widths the generator emits, by role. */
const MASTER_WIDTH: Record<string, number> = {
  cover: 1800,
  keyart: 2200,
  render: 2200,
  thumbnail: 2200,
  social: 1000,
  poster: 1500,
  apparel: 1500,
  detail: 1500,
  process: 1500,
}

interface FigureProps {
  image: ProjectImage
  /** Plate number printed with the caption, e.g. "04". */
  plate?: string
  /** Declared per role — never `100vw` as a lazy default. */
  sizes: string
  /** The title-page plate is eager and high priority; everything else is lazy. */
  priority?: boolean
  className?: string
  /** A hairline under the image, inset to the image width. */
  rule?: boolean
  /** Renders without a <figure> wrapper, for use inside a parent figure. */
  bare?: boolean
}

/**
 * A plate.
 *
 * The well carries the image's true aspect ratio and the <img> carries explicit
 * width and height, so cumulative layout shift is structurally impossible. The
 * well sits on the second paper stock so nothing flashes white before decode.
 *
 * Images never animate — no fade, no zoom, no parallax, no blur-up. The plate
 * is already tipped in.
 */
export function Figure({
  image,
  plate,
  sizes,
  priority = false,
  className,
  rule = true,
  bare = false,
}: FigureProps) {
  const ratio = RATIO[image.ratio]
  const width = MASTER_WIDTH[image.role] ?? 1500
  const height = Math.round(width / ratio)

  const media = (
    <div className={styles.well} style={{ aspectRatio: String(ratio) }}>
      <Image
        src={image.src}
        alt={image.alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        quality={82}
        className={styles.image}
      />
    </div>
  )

  if (bare) return media

  const hasCaption = Boolean(plate || image.caption)

  return (
    <figure className={[styles.figure, className].filter(Boolean).join(' ')}>
      {media}
      {rule ? <span className="rule" aria-hidden="true" /> : null}
      {hasCaption ? (
        <figcaption className={styles.caption}>
          {plate ? <span className={`${styles.plate} mono`}>{plate}</span> : null}
          {image.caption ? <span className="mono">{image.caption}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  )
}
