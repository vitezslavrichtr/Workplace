#!/usr/bin/env node
/**
 * Makes `out/` portable.
 *
 * `next build` with `output: 'export'` writes root-absolute URLs — `/_next/…`,
 * `/images/…`, `/work/…`. Those only work when the site is served from the root
 * of a domain. Rewriting them to paths relative to each page lets the same
 * folder be opened from a subdirectory, from a file:// URL, or from any static
 * host, which is what makes a shareable preview possible.
 *
 * Runs as part of `npm run export`.
 */

import { readdir, readFile, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const OUT = path.join(process.cwd(), 'out')

/** Every file under a directory, recursively. */
async function walk(dir) {
  const files = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(full)))
    else files.push(full)
  }
  return files
}

/**
 * How far a file sits below `out/`, as a prefix of `../` segments.
 * `out/index.html` → `./`; `out/work/index.html` → `../`.
 */
function prefixFor(file) {
  const depth = path.relative(OUT, path.dirname(file)).split(path.sep).filter(Boolean).length
  return depth === 0 ? './' : '../'.repeat(depth)
}

/**
 * Rewrites root-absolute references. Deliberately conservative: it only touches
 * the path roots the export actually emits, so it cannot mangle unrelated text
 * such as a `mailto:` or a date written as 2022/2026.
 */
const ROOTS = ['_next/', 'images/', 'work/', 'about/', 'contact/', 'favicon.ico', 'icon.svg', 'apple-icon.png']

function relativise(source, prefix) {
  let out = source

  // In attributes and in the JSON-LD / flight payloads: "/_next/…" → "../_next/…"
  for (const root of ROOTS) {
    out = out.split(`"/${root}`).join(`"${prefix}${root}`)
    out = out.split(`'/${root}`).join(`'${prefix}${root}`)
    out = out.split(`(/${root}`).join(`(${prefix}${root}`)
    // srcset entries are comma-separated and space-delimited
    out = out.split(` /${root}`).join(` ${prefix}${root}`)
    out = out.split(`,/${root}`).join(`,${prefix}${root}`)
    // Escaped form inside the RSC payload
    out = out.split(`\\"/${root}`).join(`\\"${prefix}${root}`)
  }

  // The home link, which is just "/"
  out = out.split('href="/"').join(`href="${prefix}"`)
  out = out.split('\\"href\\":\\"/\\"').join(`\\"href\\":\\"${prefix}\\"`)

  return out
}

async function main() {
  try {
    await stat(OUT)
  } catch {
    console.error('No out/ directory. Run `PREVIEW_EXPORT=1 next build` first.')
    process.exitCode = 1
    return
  }

  const files = await walk(OUT)
  // HTML only. A .js or .css file resolves its own references against the
  // document, not against itself, so rewriting them by their own depth
  // corrupts Next's runtime and silently breaks hydration.
  const rewritable = files.filter((f) => f.endsWith('.html'))

  let changed = 0
  for (const file of rewritable) {
    const prefix = prefixFor(file)
    const source = await readFile(file, 'utf8')
    // Assets under _next/ reference each other from a fixed depth already;
    // only rewrite files that actually contain a root-absolute reference.
    const next = relativise(source, prefix)
    if (next !== source) {
      await writeFile(file, next, 'utf8')
      changed += 1
    }
  }

  const bytes = (
    await Promise.all(files.map(async (f) => (await stat(f)).size))
  ).reduce((a, b) => a + b, 0)

  console.log(
    `Rewrote ${changed} of ${rewritable.length} text files to relative paths.\n` +
      `out/ holds ${files.length} files, ${(bytes / 1024 / 1024).toFixed(1)}MB.`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
