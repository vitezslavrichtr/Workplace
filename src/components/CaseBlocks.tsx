import { Figure } from './Figure'
import { SpecList } from './SpecList'
import type { Block, Project } from '@/lib/types'
import { SIZES } from '@/lib/sizes'

import styles from './CaseBlocks.module.css'

/**
 * A case study is a sequence of typed blocks, rendered from the project's data
 * file. A project with two images uses three blocks and stops — thinness is
 * shown honestly rather than padded out with filler.
 *
 * Every image block is a <figure> with a <figcaption> where it has one.
 */
export function CaseBlocks({ project }: { project: Project }) {
  let plate = 0

  return (
    <>
      {project.blocks.map((block, i) => (
        <BlockView key={i} block={block} nextPlate={() => String(++plate).padStart(2, '0')} />
      ))}
    </>
  )
}

function BlockView({ block, nextPlate }: { block: Block; nextPlate: () => string }) {
  switch (block.kind) {
    case 'heading':
      return (
        <div className={styles.headingBlock}>
          <h2 className={`${styles.heading} d-2`}>{block.text}</h2>
        </div>
      )

    case 'text': {
      // The dropline: the first three words set in mono uppercase, baseline
      // aligned with the first line. A print habit, not an effect.
      const words = block.body.split(' ')
      const dropline = words.slice(0, 3).join(' ')
      const rest = words.slice(3).join(' ')

      return (
        <div className={styles.textBlock}>
          <p className={`${styles.text} body`} lang="en">
            <span className={`${styles.dropline} mono mono--ink`}>{dropline}</span>{' '}
            {rest}
          </p>
        </div>
      )
    }

    case 'note':
      return (
        <div className={styles.noteBlock}>
          <p className={`${styles.note} mono`}>{block.body}</p>
        </div>
      )

    case 'list':
      return (
        <div className={styles.listBlock}>
          {block.title ? <p className={`${styles.listTitle} mono`}>{block.title}</p> : null}
          <ul className={styles.list}>
            {block.items.map((item) => (
              <li key={item} className={`${styles.listItem} body`}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )

    case 'specs':
      return (
        <div className={styles.specsBlock}>
          <SpecList
            columns={2}
            items={block.entries.map((e) => ({ label: e.term, value: e.value }))}
          />
        </div>
      )

    case 'image': {
      const full = block.image.fullBleed
      return (
        <div className={full ? styles.bleedBlock : styles.imageBlock}>
          <Figure
            image={block.image}
            plate={nextPlate()}
            sizes={full ? SIZES.bleed : SIZES.wide}
          />
        </div>
      )
    }

    case 'imagePair':
      return (
        <div className={styles.pairBlock} data-align={block.align ?? 'top'}>
          {block.images.map((image) => (
            <Figure key={image.src} image={image} plate={nextPlate()} sizes={SIZES.pair} />
          ))}
        </div>
      )

    case 'imageGrid':
      return (
        <div className={styles.gridBlock} data-columns={block.columns}>
          {block.images.map((image) => (
            <Figure key={image.src} image={image} plate={nextPlate()} sizes={SIZES.third} />
          ))}
        </div>
      )

    default:
      return null
  }
}
