import Image from 'next/image'

import styles from './NotchFigure.module.css'

/**
 * The notch: the piece of work that sits inside the title page.
 *
 * The title page carries work rather than only type, so the first viewport
 * shows who he is *and* what he makes — on a phone, in under 420px of height.
 *
 * Desktop: the box is seated from the cap of line one to the baseline of line
 * two of the name, so its edges align optically with the letterforms rather
 * than with their line boxes. The height derives from --cap and --asc; there
 * is no magic number here.
 *
 * Mobile: it releases to a plate directly beneath the name.
 *
 * Because it is cropped anywhere from 16:9 to 4:1, the artwork behind it is
 * composed to survive a centre crop at every one of those ratios.
 */
export function NotchFigure({ src, alt }: { src: string; alt: string }) {
  return (
    <div className={styles.notch}>
      <Image
        src={src}
        alt={alt}
        width={2560}
        height={1440}
        sizes="(min-width: 1200px) 38vw, (min-width: 768px) 42vw, 100vw"
        priority
        loading="eager"
        fetchPriority="high"
        decoding="sync"
        quality={82}
        className={styles.image}
      />
    </div>
  )
}
