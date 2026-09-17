/**
 * Renders plate documents to WebP.
 *
 * Headless Chromium rasterises the HTML (real variable-font typography, blend
 * modes, masks, filters), then sharp compresses to WebP. Chromium is already
 * present in this environment; if it is not, set CHROME_BIN.
 */

import { execFile } from 'node:child_process'
import { mkdir, writeFile, rm, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { promisify } from 'node:util'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'

const run = promisify(execFile)

const CANDIDATES = [
  process.env.CHROME_BIN,
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter(Boolean)

export function findChrome() {
  const found = CANDIDATES.find((c) => existsSync(c))
  if (!found) {
    throw new Error(
      `No Chromium binary found. Set CHROME_BIN to a Chrome/Chromium executable.\nLooked in:\n  ${CANDIDATES.join('\n  ')}`,
    )
  }
  return found
}

/**
 * @param {string} html      full document
 * @param {string} outPath   destination .webp
 * @param {number} width     device pixels
 * @param {number} height    device pixels
 * @param {number} quality   webp quality 1-100
 */
export async function renderToWebp(html, outPath, width, height, quality = 80) {
  const chrome = findChrome()
  const tmp = await mkdtemp()
  const htmlPath = path.join(tmp, 'plate.html')
  const pngPath = path.join(tmp, 'plate.png')

  try {
    await writeFile(htmlPath, html, 'utf8')
    await run(
      chrome,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--hide-scrollbars',
        '--allow-file-access-from-files',
        '--force-device-scale-factor=1',
        '--force-color-profile=srgb',
        '--disable-lcd-text',
        `--window-size=${width},${height}`,
        `--screenshot=${pngPath}`,
        '--virtual-time-budget=4000',
        `file://${htmlPath}`,
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    ).catch((err) => {
      // Chromium chatters on stderr (dbus, gpu) even on success.
      if (!existsSync(pngPath)) throw err
    })

    if (!existsSync(pngPath)) throw new Error(`Chromium produced no screenshot for ${outPath}`)

    await mkdir(path.dirname(outPath), { recursive: true })
    await sharp(await readFile(pngPath))
      .webp({ quality, effort: 6, smartSubsample: true })
      .toFile(outPath)
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}

let counter = 0
async function mkdtemp() {
  const dir = path.join(os.tmpdir(), `plate-${process.pid}-${counter++}`)
  await mkdir(dir, { recursive: true })
  return dir
}

/** Run jobs with bounded concurrency — this box has few cores. */
export async function pool(items, limit, worker) {
  const results = new Array(items.length)
  let cursor = 0
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = cursor++
      if (i >= items.length) return
      results[i] = await worker(items[i], i)
    }
  })
  await Promise.all(lanes)
  return results
}
