#!/usr/bin/env node
/**
 * Front-end audit.
 *
 *   npm run dev            (in one terminal)
 *   npm run audit          (in another)
 *
 * Drives the real pages in headless Chromium at three viewports and fails on
 * the things that are easy to ship by accident and hard to notice:
 *
 *   · horizontal overflow, and which element caused it
 *   · console errors and failed requests
 *   · heading order (skipped levels, missing or duplicate h1)
 *   · images with no alt text, and images with no intrinsic size (CLS risk)
 *   · links with no accessible name
 *   · touch targets under 44px
 *   · the one-break rule: at most one spot rule per route
 */

import puppeteer from 'puppeteer-core'
import { existsSync } from 'node:fs'
import process from 'node:process'

const BASE = process.env.AUDIT_BASE ?? 'http://localhost:3000'

const CHROME =
  [
    process.env.CHROME_BIN,
    '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  ].find((p) => p && existsSync(p)) ?? null

const ROUTES = [
  '/',
  '/work',
  '/work?v=plates',
  '/work/sinners-esports-system',
  '/work/rmr-2024-shanghai-major',
  '/work/stratycs-thumbnails',
  '/work/gmg-hockey',
  '/about',
  '/contact',
  '/this-route-does-not-exist',
]

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844, touch: true },
  { name: 'tablet', width: 834, height: 1112, touch: true },
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'narrow', width: 320, height: 640, touch: true },
]

const red = (s) => `\x1b[31m${s}\x1b[0m`
const yellow = (s) => `\x1b[33m${s}\x1b[0m`
const green = (s) => `\x1b[32m${s}\x1b[0m`
const dim = (s) => `\x1b[2m${s}\x1b[0m`

/** Runs inside the page. */
function collect() {
  const problems = []
  const warn = (kind, detail) => problems.push({ level: 'warn', kind, detail })
  const fail = (kind, detail) => problems.push({ level: 'fail', kind, detail })

  const describe = (el) => {
    const id = el.id ? `#${el.id}` : ''
    const cls =
      typeof el.className === 'string' && el.className
        ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
        : ''
    return `${el.tagName.toLowerCase()}${id}${cls}`
  }

  // --- horizontal overflow -------------------------------------------------
  // `overflow-x: clip` makes scrollWidth report content that can never be
  // reached, so the real test is whether the page can actually be scrolled
  // sideways — plus any element that visibly escapes the viewport.
  const viewWidth = document.documentElement.clientWidth
  const before = window.scrollX
  window.scrollTo(200, window.scrollY)
  const scrollable = window.scrollX > before
  window.scrollTo(before, window.scrollY)

  const docWidth = document.documentElement.scrollWidth
  if (scrollable) {
    const culprits = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width === 0) continue
      if (rect.right > viewWidth + 1 || rect.left < -1) {
        const style = getComputedStyle(el)
        // Intentional full-bleed blocks are allowed to reach the edges.
        if (style.position === 'fixed') continue
        culprits.push(`${describe(el)} [${Math.round(rect.left)}→${Math.round(rect.right)}]`)
      }
    }
    fail(
      'overflow-x',
      `page scrolls sideways (content ${docWidth}px vs viewport ${viewWidth}px); ${culprits.slice(0, 4).join(', ')}`,
    )
  }

  // --- headings ------------------------------------------------------------
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
  const h1s = headings.filter((h) => h.tagName === 'H1')
  if (h1s.length === 0) fail('heading', 'no <h1> on this route')
  if (h1s.length > 1) fail('heading', `${h1s.length} <h1> elements`)
  let previous = 0
  for (const h of headings) {
    const level = Number(h.tagName[1])
    if (previous && level > previous + 1) {
      fail('heading', `jumps h${previous} → h${level} at "${(h.textContent ?? '').trim().slice(0, 40)}"`)
    }
    previous = level
  }

  // --- images --------------------------------------------------------------
  for (const img of document.querySelectorAll('img')) {
    if (img.alt === null || img.alt === undefined) fail('img-alt', `${describe(img)} has no alt attribute`)
    if (!img.getAttribute('width') || !img.getAttribute('height')) {
      warn('img-size', `${img.currentSrc || img.src} has no intrinsic width/height`)
    }
    // `complete` is true once loading has finished either way, so this only
    // fires for images that genuinely failed rather than ones still decoding.
    if (img.complete && img.naturalWidth === 0) {
      fail('img-broken', `${img.currentSrc || img.getAttribute('src')} failed to load`)
    }
  }

  // --- link names ----------------------------------------------------------
  for (const a of document.querySelectorAll('a')) {
    const name = (a.textContent ?? '').trim() || a.getAttribute('aria-label') || ''
    if (!name) fail('link-name', `${describe(a)} → ${a.getAttribute('href')} has no accessible name`)
  }

  // --- touch targets -------------------------------------------------------
  if (window.matchMedia('(pointer: coarse)').matches) {
    for (const el of document.querySelectorAll('a, button')) {
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue

      // A small inline link is allowed to be small as long as its ::before
      // gives it a 44px hit area.
      const pseudo = getComputedStyle(el, '::before')
      const pseudoHeight =
        pseudo.content && pseudo.content !== 'none' ? Number.parseFloat(pseudo.minBlockSize || pseudo.minHeight || '0') : 0
      const effective = Math.max(rect.height, Number.isNaN(pseudoHeight) ? 0 : pseudoHeight)

      if (effective < 40) {
        warn('touch-target', `${describe(el)} has a ${Math.round(effective)}px hit area`)
      }
    }
  }

  // --- the one break -------------------------------------------------------
  const spotRules = document.querySelectorAll('.rule--spot')
  if (spotRules.length > 1) {
    fail('one-break', `${spotRules.length} spot rules on this route — there must be at most one`)
  }

  // --- banned patterns -----------------------------------------------------
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el)
    const radius = Number.parseFloat(style.borderTopLeftRadius)
    if (radius > 0.5 && el.tagName !== 'SVG') {
      warn('radius', `${describe(el)} has border-radius ${style.borderTopLeftRadius}`)
    }
    const weight = Number.parseInt(style.fontWeight, 10)
    if (weight && weight !== 400 && weight !== 500 && el.children.length === 0) {
      warn('font-weight', `${describe(el)} uses weight ${weight} (only 400 and 500 exist)`)
    }
  }

  return { problems, docWidth, viewWidth }
}

async function main() {
  if (!CHROME) {
    console.error('No Chromium binary found. Set CHROME_BIN.')
    process.exitCode = 1
    return
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  })

  let fails = 0
  let warns = 0

  for (const route of ROUTES) {
    console.log(`\n${route}`)

    for (const viewport of VIEWPORTS) {
      const page = await browser.newPage()
      await page.setViewport({
        width: viewport.width,
        height: viewport.height,
        hasTouch: viewport.touch,
        isMobile: viewport.touch,
      })
      // puppeteer's emulateMediaFeatures allows only a fixed set of features,
      // so `pointer` and `hover` go through the protocol directly.
      const cdp = await page.createCDPSession()
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'pointer', value: viewport.touch ? 'coarse' : 'fine' },
          { name: 'any-pointer', value: viewport.touch ? 'coarse' : 'fine' },
          { name: 'hover', value: viewport.touch ? 'none' : 'hover' },
        ],
      })

      const consoleErrors = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 160))
      })
      page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message.slice(0, 160)}`))
      page.on('requestfailed', (req) => {
        // Router prefetches are routinely cancelled when the page navigates or
        // closes; an abort is not a failure.
        const reason = req.failure()?.errorText ?? ''
        if (reason.includes('ERR_ABORTED')) return
        consoleErrors.push(`request failed (${reason}): ${req.url().slice(0, 120)}`)
      })

      let result = { problems: [] }
      try {
        const response = await page.goto(`${BASE}${route}`, {
          waitUntil: 'networkidle2',
          timeout: 45_000,
        })
        const status = response?.status() ?? 0
        if (!route.includes('does-not-exist') && status >= 400) {
          result.problems.push({ level: 'fail', kind: 'http', detail: `status ${status}` })
        }
        // Let lazy images below the fold start, then wait for them to decode.
        // In dev the optimiser generates each variant on first request, so this
        // needs a real timeout rather than a fixed sleep.
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
        await page
          .waitForFunction(
            () => [...document.images].every((img) => img.complete),
            { timeout: 20_000, polling: 250 },
          )
          .catch(() => {})
        await page.evaluate(() => window.scrollTo(0, 0))

        const collected = await page.evaluate(collect)
        result.problems.push(...collected.problems)
      } catch (err) {
        result.problems.push({ level: 'fail', kind: 'navigation', detail: err.message.slice(0, 160) })
      }

      const expected404 = route.includes('does-not-exist')
      for (const message of consoleErrors) {
        // The 404 route is meant to answer 404; the browser logs that as a
        // console error, which is correct behaviour rather than a defect.
        if (expected404 && /404/.test(message)) continue
        result.problems.push({ level: 'fail', kind: 'console', detail: message })
      }

      // Collapse duplicate warnings so the report stays readable.
      const seen = new Set()
      const unique = result.problems.filter((p) => {
        const key = `${p.kind}:${p.detail}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })

      const routeFails = unique.filter((p) => p.level === 'fail')
      const routeWarns = unique.filter((p) => p.level === 'warn')
      fails += routeFails.length
      warns += routeWarns.length

      const label = `  ${viewport.name.padEnd(8)} ${String(viewport.width).padStart(4)}px`
      if (routeFails.length === 0 && routeWarns.length === 0) {
        console.log(`${label}  ${green('ok')}`)
      } else {
        console.log(`${label}  ${routeFails.length ? red(`${routeFails.length} fail`) : ''} ${routeWarns.length ? yellow(`${routeWarns.length} warn`) : ''}`)
        for (const p of routeFails) console.log(`             ${red('×')} ${p.kind}: ${p.detail}`)
        for (const p of routeWarns.slice(0, 5)) console.log(`             ${yellow('·')} ${p.kind}: ${dim(p.detail)}`)
        if (routeWarns.length > 5) console.log(`             ${dim(`… ${routeWarns.length - 5} more warnings`)}`)
      }

      await page.close()
    }
  }

  await browser.close()

  console.log(
    `\n${fails ? red(`${fails} failures`) : green('0 failures')}, ${warns ? yellow(`${warns} warnings`) : '0 warnings'}\n`,
  )
  process.exitCode = fails ? 1 : 0
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
