// Regression test: the invert toggle must never show a half-switched frame.
//
// The toggle crossfades two view-transition snapshots of the page. Some browsers (Firefox)
// leave the root element's own `filter` out of that snapshot, so if the invert sits on <html>
// while a snapshot is taken, the frame shows the light page with the artwork already flipped
// back (a negative). The rule this test holds: at every snapshot the root has no filter of its
// own (the invert is on <body>), and afterwards everything is back to the normal setup.
//
// Run: npm test   (uses the Playwright Chromium that `npm install` provides)
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// site/index.html is an artifact body: wrap it like the build does (a doctype, standards mode).
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'invert-'));
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8')}</body></html>`);

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  for (const view of ['about', 'design', 'archive']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    // Record the page's own state at the two moments a snapshot is taken: when the transition
    // starts (old state) and right after its update runs (new state).
    await ctx.addInitScript(() => {
      window.__snaps = [];
      const start = Document.prototype.startViewTransition;
      if (!start) return;
      const look = () => {
        const html = document.documentElement;
        return { inverted: html.hasAttribute('data-invert'), root: getComputedStyle(html).filter, body: getComputedStyle(document.body).filter };
      };
      Document.prototype.startViewTransition = function (update) {
        const rec = { old: look() };
        window.__snaps.push(rec);
        return start.call(this, () => { const r = update(); rec.new = look(); return r; });
      };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`file://${dir}/index.html#${view}`);
    await page.waitForTimeout(2500);
    // On, off, on, off, plus one quick double click.
    for (const wait of [600, 600, 600, 80, 600, 600]) { await page.click('#invert-toggle'); await page.waitForTimeout(wait); }
    const snaps = await page.evaluate(() => window.__snaps);
    const states = snaps.flatMap(s => [s.old, s.new]).filter(Boolean);
    check(snaps.length >= 5, `${view}: the toggle crossfades (${snaps.length} transitions)`);
    check(states.every(s => s.root === 'none'), `${view}: the root has no filter of its own at any snapshot`);
    check(states.filter(s => s.inverted).every(s => s.body === 'invert(1)'), `${view}: inverted snapshots carry the invert on <body>`);
    const end = await page.evaluate(() => ({ inverted: document.documentElement.hasAttribute('data-invert'), root: getComputedStyle(document.documentElement).filter, body: getComputedStyle(document.body).filter, crossfading: document.documentElement.classList.contains('is-inverting') }));
    check(!end.crossfading && end.body === 'none' && end.root === (end.inverted ? 'invert(1)' : 'none'), `${view}: afterwards the invert is back on the root`);
    check(!errors.length, `${view}: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
