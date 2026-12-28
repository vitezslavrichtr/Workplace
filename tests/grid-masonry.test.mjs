// The masonry grid on a long page (Design → All with ~270 cards, over 20,000 px tall).
//
// - No card is placed on a grid line browsers may not have: Firefox allows 10,000 lines and
//   puts every card past them onto the last lines, so the bottom of All piled up. Cards keep
//   to the grid's first lines whatever the page height.
// - Cards never overlap, the space between two cards in a column is exactly the column gap,
//   and the grid ends where its last card ends (All, Case studies, Archive; desktop and phone).
// - After a steady scroll to the bottom, the cards there enter within a second or two (each
//   card's entrance delay used to grow with every card scrolled past: 11 s by the bottom).
//   The longest delay is now the same as on the first screen, about 1 s.
//
// The sample content is copied until the page is long enough.
// Run: npm test
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'masonry-'));
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', path.join(ROOT, 'fixtures/sample-content.json'), '--out', path.join(dir, 'fx')], { stdio: 'ignore' });
const built = fs.readFileSync(path.join(dir, 'fx/index.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'fx/long.html'), built.replace(/(id="site-content">)(.*?)(<\/script>)/s, (_, a, json, b) => {
  const c = JSON.parse(json);
  const cs = c.projects.find(p => p.kind === 'caseStudy');
  cs.media[0] = { ...cs.media[0], w: 1500, h: 500 };
  const base = c.projects.filter(p => p.kind !== 'caseStudy');
  for (let k = 1; c.projects.length < 70; k++) base.forEach(p => c.projects.push({ ...structuredClone(p), id: `${p.id}-copy${k}`, slug: `${p.slug}-copy${k}` }));
  c.projects.forEach((p, i) => { p.latest = i; });
  c.archive = [...c.archive, ...c.archive, ...c.archive, ...c.archive];
  c.archive.forEach((it, i) => { it.id = `${it.id}-${i}`; });
  return a + JSON.stringify(c).replace(/</g, '\\u003c') + b;
}));

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

async function open(opts, hash = 'design', motion = 'reduce') {
  const ctx = await browser.newContext({ reducedMotion: motion, ...opts });
  await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort()); // images and fonts: not needed here
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${dir}/fx/long.html#${hash}`);
  await page.waitForTimeout(1000);
  return { ctx, page, errors };
}
const pick = (page, f) => page.evaluate(f => [...document.querySelectorAll('#filter-nav button[data-label]')].find(e => e.dataset.label === f)?.click(), f);
// Card boxes (the shells, which never animate), the highest grid line used, and the gaps in each column.
const measure = (page, id) => page.evaluate(id => {
  const g = document.getElementById(id), gr = g.getBoundingClientRect(), gap = parseFloat(getComputedStyle(g).columnGap);
  const cards = [...g.children].map(s => { const r = s.getBoundingClientRect(); /* the shell: never animated */ return { x: r.left - gr.left, y: r.top - gr.top, w: r.width, h: r.height }; });
  const lines = [...g.children].map(s => { const cs = getComputedStyle(s); return Math.max(parseInt(cs.gridRowStart) || 1, parseInt(cs.gridRowEnd) || 0); });
  const gaps = [];
  for (const a of cards) {
    const below = cards.filter(b => b !== a && b.y > a.y && b.x < a.x + a.w - 1 && a.x < b.x + b.w - 1);
    if (below.length) gaps.push(below.reduce((m, b) => (b.y < m.y ? b : m)).y - (a.y + a.h));
  }
  let overlaps = 0;
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = cards[i], b = cards[j]; if (a.x < b.x + b.w - .5 && b.x < a.x + a.w - .5 && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5) overlaps++; }
  return { n: cards.length, height: gr.height, last: Math.max(...cards.map(c => c.y + c.h)), maxLine: Math.max(...lines), gap, gaps, overlaps };
}, id);

try {
  for (const [label, opts] of [['1440px', { viewport: { width: 1440, height: 900 } }], ['1024px', { viewport: { width: 1024, height: 900 } }], ['phone', { ...devices['iPhone 13'] }]]) {
    console.log(`\n${label}: layout`);
    for (const [view, filter, id] of [['design', null, 'work-grid'], ['design', 'Case studies', 'work-grid'], ['archive', null, 'archive-grid']]) {
      const { ctx, page, errors } = await open(opts, view);
      if (filter) { await pick(page, filter); await page.waitForTimeout(500); }
      const m = await measure(page, id), name = filter || (view === 'design' ? 'All' : 'Archive');
      if (name === 'All') check(m.height > 10000, `All is long enough to test (${m.n} cards, ${Math.round(m.height)} px)`);
      check(m.maxLine < 1000, `${name}: no card is placed past grid line 1000 (highest: ${m.maxLine})`);
      check(m.overlaps === 0, `${name}: no card overlaps another (${m.n} cards)`);
      check(m.gaps.length === 0 || Math.min(...m.gaps) > m.gap - .1, `${name}: cards in a column are never closer than the gap (${m.gaps.length ? Math.min(...m.gaps).toFixed(2) : '-'} ≥ ${m.gap.toFixed(2)} px)`);
      check(Math.abs(m.last - m.height) < 1, `${name}: the grid ends where its last card ends (${Math.round(m.last)} / ${Math.round(m.height)} px)`);
      check(!errors.length, `${name}: no page errors ${errors.join(' | ')}`);
      await ctx.close();
    }
    console.log(`${label}: steady scroll to the bottom of All, with the entrance animation`);
    {
      const { ctx, page, errors } = await open(opts, 'design', 'no-preference');
      for (let i = 0; i < 600; i++) {
        const done = await page.evaluate(() => { scrollBy(0, innerHeight * .8); return innerHeight + scrollY >= document.documentElement.scrollHeight - 2; });
        await page.waitForTimeout(50);
        if (done) break;
      }
      const onScreen = () => page.evaluate(() => [...document.getElementById('work-grid').children].filter(s => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })
        .map(s => ({ delay: parseFloat(s.firstElementChild.style.getPropertyValue('--card-delay')) || 0, shown: +getComputedStyle(s.firstElementChild).opacity > .99 })));
      const now = await onScreen();
      check(now.length > 0 && Math.max(...now.map(c => c.delay)) < 1.2, `cards at the bottom start within 1.2 s (longest delay ${Math.max(...now.map(c => c.delay)).toFixed(2)} s)`);
      await page.waitForTimeout(3500);
      const later = await onScreen();
      check(later.every(c => c.shown), `3.5 s later every card on screen has entered (${later.filter(c => c.shown).length}/${later.length})`);
      const m = await measure(page, 'work-grid');
      check(m.overlaps === 0 && Math.abs(m.last - m.height) < 1, 'the layout is unchanged after scrolling: no overlaps, the grid still ends at its last card');
      check(!errors.length, `no page errors ${errors.join(' | ')}`);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
