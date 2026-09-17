#!/usr/bin/env node
/**
 * Draws placeholder artwork for every image the content references.
 *
 *   npm run assets           draw only what is missing
 *   npm run assets -- --force  redraw everything
 *
 * The project data in `src/content/` is the single source of truth: this script
 * reads it, finds every `ProjectImage`, and renders the plate named in that
 * image's `placeholder` key at its declared aspect ratio.
 *
 * It never overwrites a file that already exists unless --force is passed, so
 * dropping a real export over a placeholder is the whole handover — the next
 * `npm run assets` leaves it alone.
 */

import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

import { RATIO } from '../src/lib/types.ts'
import orderedProjects, { projectImages } from '../src/content/projects.ts'
import { about, site } from '../src/content/site.ts'
import { document_ } from './artwork/plates.mjs'
import { palette } from './artwork/palettes.mjs'
import { rng } from './artwork/rng.mjs'
import { renderToWebp, pool } from './artwork/render.mjs'

const ROOT = process.cwd()
const PUBLIC = path.join(ROOT, 'public')
const FORCE = process.argv.includes('--force')
const CONCURRENCY = Number(process.env.ASSET_CONCURRENCY ?? 3)

/** Render width by role. Bleeds and covers carry the page, so they get more. */
function widthFor(image, context) {
  if (context === 'notch') return 2560
  if (image.fullBleed) return 2200
  if (image.role === 'cover') return 1800
  if (context === 'grid') return 1000
  return 1500
}

/** Walks the content and returns every image with the context it appears in. */
function collectJobs() {
  const jobs = []

  for (const project of orderedProjects) {
    const seen = new Set()
    const push = (image, context) => {
      if (!image?.src || seen.has(image.src)) return
      seen.add(image.src)
      jobs.push({ image, context, project })
    }

    push(project.cover, 'cover')
    for (const block of project.blocks) {
      if (block.kind === 'image') push(block.image, 'single')
      else if (block.kind === 'imagePair') block.images.forEach((i) => push(i, 'pair'))
      else if (block.kind === 'imageGrid') block.images.forEach((i) => push(i, 'grid'))
    }

    // Safety net: anything the helper sees that the walk above missed.
    for (const image of projectImages(project)) push(image, 'single')
  }

  jobs.push({
    image: {
      ...about.portrait,
      ratio: '4:5',
      role: 'detail',
      placeholder: { plate: 'portrait', palette: 'steel', title: site.name, tag: 'VR', kicker: 'PORTRAIT' },
    },
    context: 'single',
    project: null,
  })

  // The title-page notch: displayed under a centre crop from 16:9 to 4:1, so
  // the composition has to survive it. Eager and preloaded.
  jobs.push({
    image: {
      src: '/images/notch/title.webp',
      alt: '',
      ratio: '16:9',
      role: 'keyart',
      placeholder: {
        plate: 'dimensional',
        palette: 'acid',
        title: 'Vítězslav Richtr',
        tag: 'VR',
        kicker: 'ROČENKA',
      },
    },
    context: 'notch',
    project: null,
  })

  jobs.push({
    image: {
      src: '/images/og.webp',
      alt: '',
      ratio: '16:9',
      role: 'keyart',
      placeholder: {
        plate: 'keyart',
        palette: 'acid',
        title: 'Vítězslav Richtr',
        tag: 'PORTFOLIO',
        kicker: 'GRAPHIC DESIGNER',
      },
    },
    context: 'og',
    project: null,
  })

  return jobs
}

async function main() {
  const jobs = collectJobs()
  const todo = jobs.filter((j) => FORCE || !existsSync(path.join(PUBLIC, j.image.src)))
  const skipped = jobs.length - todo.length

  if (!todo.length) {
    console.log(`Nothing to draw — all ${jobs.length} images already exist. Use --force to redraw.`)
    return
  }

  console.log(
    `Drawing ${todo.length} placeholder${todo.length === 1 ? '' : 's'}` +
      (skipped ? ` (${skipped} already on disk, left alone)` : '') +
      ` at concurrency ${CONCURRENCY}…\n`,
  )

  let done = 0
  await pool(todo, CONCURRENCY, async (job) => {
    const { image, context, project } = job
    const ph = image.placeholder
    if (!ph) {
      console.warn(`  !  ${image.src} has no \`placeholder\` key — skipped.`)
      return
    }

    const width = widthFor(image, context)
    const ratio = RATIO[image.ratio]
    if (!ratio) throw new Error(`${image.src}: unknown ratio "${image.ratio}"`)
    const height = Math.round(width / ratio)

    const p = palette(ph.palette)
    const r = rng(image.src)
    const text = {
      title: ph.title ?? project?.title ?? site.name,
      client: ph.client ?? project?.client ?? site.name.toUpperCase(),
      year: ph.year ?? project?.year ?? '',
      kicker: ph.kicker ?? (project?.categories?.[0] ?? '').toUpperCase(),
      tag: ph.tag ?? (project?.client ?? site.asciiName).toUpperCase(),
      tag2: ph.tag2,
      caption: image.caption,
    }

    const html = document_({ plate: ph.plate, p, r, t: text, width, height })
    const out = path.join(PUBLIC, image.src)
    await mkdir(path.dirname(out), { recursive: true })
    await renderToWebp(html, out, width, height, 80)

    done += 1
    console.log(
      `  ${String(done).padStart(3)}/${todo.length}  ${image.src}  ${width}×${height}  ${ph.plate}/${ph.palette}`,
    )
  })

  console.log(`\nDone. ${done} image${done === 1 ? '' : 's'} written under public/images/.`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
