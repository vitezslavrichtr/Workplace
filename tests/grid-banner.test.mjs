// Wide banners in the Design grid (case-study covers are 1500 × 500).
//
// - Phone (2 columns): a card wider than 2:1 takes the whole width of the grid, at its own
//   shape, so a case-study banner isn't shrunk to half the screen. In Case studies they stack
//   one under the other; in All they sit between the two columns without overlapping any card,
//   and the cards before them even out the columns so no big hole is left beside the banner.
// - Tapping a banner still opens its case study.
// - Desktop and tablet (4 columns) are unchanged: a banner stays in one column.
//
// The fixture's case study (plus two copies) gets a 1500 × 500 first image, like the live ones.
// Run: npm test
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banner-'));
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', path.join(ROOT, 'fixtures/sample-content.json'), '--out', path.join(dir, 'fx')], { stdio: 'ignore' });
const built = fs.readFileSync(path.join(dir, 'fx/index.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'fx/wide.html'), built.replace(/(id="site-content">)(.*?)(<\/script>)/s, (_, a, json, b) => {
  const c = JSON.parse(json);
  const cs = c.projects.find(p => p.kind === 'caseStudy');
  cs.media[0] = { ...cs.media[0], w: 1500, h: 500 };
  const copy = (slug, date) => ({ ...structuredClone(cs), id: `${cs.id}-${slug}`, slug, title: slug, date, year: +date.slice(0, 4) });
  c.projects.push(copy('atlanta', '2026-07-01'), copy('cologne', '2026-06-02'));
  c.projects.sort((x, y) => y.date.localeCompare(x.date)).forEach((p, i) => { p.latest = i; });
  return a + JSON.stringify(c).replace(/</g, '\\u003c') + b;
}));

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

async function open(opts, filter) {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', ...opts });
  await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort()); // images and fonts: not needed here
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${dir}/fx/wide.html#design`);
  await page.waitForTimeout(1000);
  if (filter) {
    await page.evaluate(f => [...document.querySelectorAll('#filter-nav a, #filter-nav button')].find(e => e.textContent.trim().endsWith(f))?.click(), filter);
    await page.waitForTimeout(1200);
  }
  return { ctx, page, errors };
}
// Card boxes (the shells, which never animate) with page coordinates.
const boxes = page => page.evaluate(() => {
  const g = document.getElementById('work-grid'), gr = g.getBoundingClientRect();
  return { grid: gr.width, cards: [...g.children].map(s => { const r = s.firstElementChild.getBoundingClientRect(); return { wide: s._media.aspect > 2, kind: s._media.project.kind, x: r.left - gr.left, y: r.top + scrollY, w: r.width, h: r.height }; }) };
});
const overlaps = cards => { let n = 0; for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = cards[i], b = cards[j]; if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) n++; } return n; };

try {
  console.log('\nphone: Case studies');
  {
    const { ctx, page, errors } = await open({ ...devices['iPhone 13'] }, 'Case studies');
    const { grid, cards } = await boxes(page);
    const wide = cards.filter(c => c.wide);
    check(wide.length === 3, `the three banners are shown (${wide.length})`);
    check(wide.every(c => Math.abs(c.w - grid) < 1.5 && Math.abs(c.x) < 1), `each takes the whole width (${wide.map(c => Math.round(c.w)).join(', ')} of ${Math.round(grid)} px)`);
    check(wide.every(c => Math.abs(c.w / c.h - 3) < .05), 'each keeps its 3:1 shape');
    const ys = wide.map(c => c.y).sort((a, b) => a - b);
    check(ys.every((y, i) => !i || y >= ys[i - 1] + wide[0].h - 1), 'they stack one under the other');
    // Tapping a banner opens its case study.
    await page.locator('#work-grid .work-grid-card').first().click();
    await page.waitForTimeout(1200);
    check(await page.evaluate(() => !document.getElementById('case-view').hidden && location.hash.startsWith('#case/')), 'tapping a banner opens its case study');
    check(!errors.length, `no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  console.log('\nphone: All');
  for (const run of [1, 2, 3]) {
    const { ctx, page, errors } = await open({ ...devices['iPhone 13'] });
    if (run > 1) { await page.evaluate(() => [...document.querySelectorAll('#filter-nav a, #filter-nav button')].find(e => e.textContent.trim().endsWith('Case studies'))?.click()); await page.waitForTimeout(400); await page.evaluate(() => [...document.querySelectorAll('#filter-nav a, #filter-nav button')].find(e => e.textContent.trim() === 'All')?.click()); await page.waitForTimeout(800); }
    const { grid, cards } = await boxes(page);
    const wide = cards.filter(c => c.wide), narrow = cards.filter(c => !c.wide);
    const colW = narrow[0].w;
    check(wide.length === 3 && wide.every(c => Math.abs(c.w - grid) < 1.5), `run ${run}: banners span the grid, ${narrow.length} other cards stay in their column`);
    check(narrow.every(c => Math.abs(c.w - colW) < 1.5) && colW < grid / 2, `run ${run}: the other cards keep the two-column width (${Math.round(colW)} px)`);
    check(overlaps(cards) === 0, `run ${run}: no card overlaps another`);
    // Beside a banner, the shorter column ends close to the longer one.
    const holes = wide.map(b => { const above = narrow.filter(c => c.y + c.h <= b.y + 1); const bottom = side => Math.max(0, ...above.filter(c => (c.x < grid / 2) === side).map(c => c.y + c.h)); return Math.round(Math.abs(bottom(true) - bottom(false))); });
    check(holes.every(h => h < colW * .8), `run ${run}: no big hole above a banner (${holes.join(', ')} px; a card is ~${Math.round(colW)}+ px)`);
    check(!errors.length, `run ${run}: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  console.log('\ndesktop and tablet: unchanged');
  for (const w of [1440, 1024]) {
    const { ctx, page } = await open({ viewport: { width: w, height: 900 } });
    const { grid, cards } = await boxes(page);
    const wide = cards.filter(c => c.wide), colW = cards.find(c => !c.wide).w;
    check(wide.length === 3 && wide.every(c => Math.abs(c.w - colW) < 1.5) && colW < grid / 3, `${w}px: banners stay in one of the four columns (${Math.round(colW)} px)`);
    check(overlaps(cards) === 0, `${w}px: no card overlaps another`);
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
