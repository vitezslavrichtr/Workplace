#!/usr/bin/env node
/**
 * Content audit.
 *
 *   npm run content:check
 *
 * Two jobs:
 *   1. Print every outstanding `todo` — the facts the designer still has to
 *      supply. Nothing on the live site is invented, so these are real gaps,
 *      not decoration.
 *   2. Fail if any image the content references is missing from disk, so a
 *      broken <img> can never reach production.
 */

import { existsSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

import orderedProjects, { projectImages } from '../src/content/projects.ts'
import { about, pendingContent, site } from '../src/content/site.ts'

const PUBLIC = path.join(process.cwd(), 'public')

const dim = (s) => `\x1b[2m${s}\x1b[0m`
const bold = (s) => `\x1b[1m${s}\x1b[0m`
const red = (s) => `\x1b[31m${s}\x1b[0m`
const yellow = (s) => `\x1b[33m${s}\x1b[0m`
const green = (s) => `\x1b[32m${s}\x1b[0m`

let missing = 0
let todos = 0

console.log(bold('\nMissing images'))
const allImages = [
  ...orderedProjects.flatMap((p) => projectImages(p).map((i) => ({ ...i, owner: p.slug }))),
  { ...about.portrait, owner: 'about' },
  { src: '/images/og.webp', owner: 'metadata' },
]
for (const image of allImages) {
  if (!existsSync(path.join(PUBLIC, image.src))) {
    console.log(`  ${red('×')} ${image.src} ${dim(`(${image.owner})`)}`)
    missing += 1
  }
}
if (!missing) console.log(`  ${green('✓')} all ${allImages.length} referenced images exist`)

console.log(bold('\nContent still to confirm'))
for (const project of orderedProjects) {
  if (!project.todo?.length) continue
  console.log(`\n  ${project.title} ${dim(`— src/content/projects.ts · ${project.slug}`)}`)
  for (const item of project.todo) {
    console.log(`    ${yellow('·')} ${item}`)
    todos += 1
  }
}
if (pendingContent.length) {
  console.log(`\n  Site ${dim('— src/content/site.ts')}`)
  for (const item of pendingContent) {
    console.log(`    ${yellow('·')} ${item}`)
    todos += 1
  }
}

console.log(bold('\nProjects without a confirmed year'))
const undated = orderedProjects.filter((p) => !p.year)
if (undated.length) {
  for (const p of undated) console.log(`    ${yellow('·')} ${p.slug}`)
} else {
  console.log(`  ${green('✓')} every project is dated`)
}

console.log(
  `\n${bold('Summary')}  ${orderedProjects.length} projects · ${allImages.length} images · ` +
    `${todos} open item${todos === 1 ? '' : 's'} · ${missing} missing image${missing === 1 ? '' : 's'}`,
)
if (site.url.includes('vitezslavrichtr.com')) {
  console.log(dim('Note: site.url is still the default. Set NEXT_PUBLIC_SITE_URL before deploying.'))
}
console.log()

// Open todos are expected; missing images are not.
process.exitCode = missing ? 1 : 0
