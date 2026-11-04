// Case study entrance: the Archive cards' animation, block by block.
//
// The page uses the Archive's own card-slide-in (same curve, timing and 60 ms stagger). On
// opening, the cover comes first (or grows out of the card that was clicked), then the title,
// tags, intro and each fact as one group; every other block (text, headings, images, GIFs,
// videos, gallery tiles, captions, the end links) animates once, as it comes into view, and a
// block that comes in at the top while scrolling back up slides down instead. Blocks wait in
// place, so nothing in the layout moves; reduced motion shows everything at once; the admin
// preview's live updates don't replay it; the Archive itself is unchanged.
//
// Run: npm test   (uses the Playwright Chromium that `npm install` provides)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reveal-'));
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', path.join(ROOT, 'fixtures/sample-content.json'), '--out', path.join(dir, 'fx')], { stdio: 'ignore' });
const built = fs.readFileSync(path.join(dir, 'fx/index.html'), 'utf8');
const CONTENT = JSON.parse(built.match(/id="site-content">(.*?)<\/script>/s)[1]);
const GMG = CONTENT.projects.find(p => p.kind === 'caseStudy');
// A second case study, so "Next case study" has somewhere to go.
fs.writeFileSync(path.join(dir, 'fx/two.html'), built.replace(/(id="site-content">)(.*?)(<\/script>)/s, (_, a, json, b) => {
  const c = JSON.parse(json);
  c.projects.push({ ...structuredClone(GMG), id: `${GMG.id}-2`, slug: 'second-case', title: 'Second Case', date: '2024-01-01' });
  c.projects.sort((x, y) => y.date.localeCompare(x.date)).forEach((p, i) => { p.latest = i; });
  return a + JSON.stringify(c).replace(/</g, '\\u003c') + b;
}));

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const MP4 = fs.readFileSync(path.join(ROOT, 'tests/media/sample.mp4'));
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function load(hash, opts = {}, file = 'fx/two.html') {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, ...opts });
  // Videos get a tiny sample file (so they can play); other media isn't needed.
  await ctx.route(/^https?:\/\/(?!localhost)/, r => (/\.mp4$/.test(new URL(r.request().url()).pathname) ? r.fulfill({ status: 200, contentType: 'video/mp4', body: MP4 }) : r.abort()));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${dir}/${file}${hash}`);
  return { ctx, page, errors };
}
// Every block that takes part, with its state: waiting (hidden in place), in (animating) or done.
const blocks = page => page.evaluate(() => [...document.querySelectorAll('#cs-page .cs-rv, #cs-page .cs-rv--in, #cs-page [data-rv]')].map(el => {
  const cs = getComputedStyle(el);
  return {
    name: el.classList.contains('ab-tags') ? 'tags' : [...el.classList].find(c => c.startsWith('cs-') && !c.startsWith('cs-rv')) || el.className,
    state: el.classList.contains('cs-rv') ? 'waiting' : el.classList.contains('cs-rv--in') ? 'in' : 'done',
    delay: parseFloat(el.style.getPropertyValue('--card-delay')) || 0, y: parseFloat(el.style.getPropertyValue('--card-y')) || 0,
    x: parseFloat(el.style.getPropertyValue('--card-x')) || 0, anim: cs.animationName, ease: cs.animationTimingFunction, opacity: +cs.opacity,
  };
}));
// Mark the blocks once, so they can still be found after their entrance has finished.
const tag = page => page.evaluate(() => document.querySelectorAll('#cs-page .cs-rv, #cs-page .cs-rv--in').forEach(el => el.setAttribute('data-rv', '')));
// Where everything sits in the layout (offsets ignore the animation's transform).
const layout = page => page.evaluate(() => ({ h: document.getElementById('cs-page').scrollHeight, at: [...document.querySelectorAll('#cs-page [data-rv]')].map(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join(',')) }));
const scrollBy = (page, y) => page.evaluate(d => { document.getElementById('case-view').scrollTop += d; }, y);

try {
  /* ---------- Opening: cover first, then the header in reading order ---------- */
  {
    const { ctx, page, errors } = await load(`#case/${GMG.slug}`);
    await page.waitForTimeout(250);
    await tag(page);
    const b = await blocks(page);
    const order = b.filter(x => x.state === 'in').map(x => x.name);
    check(JSON.stringify(order.slice(0, 4)) === JSON.stringify(['cs-media', 'cs-title', 'tags', 'cs-intro']) && order.slice(4).length >= 4 && order.slice(4).every(n => n === 'cs-fact'), `on opening: cover, title, tags, intro, then each fact (${order.join(', ')})`);
    const delays = b.filter(x => x.state === 'in').map(x => x.delay);
    check(delays.every((d, i) => i === 0 || Math.abs(d - delays[i - 1] - .06) < .001) && Math.abs(delays[0] - .15) < .001, `the Archive's stagger: .15s, then 60 ms apart (${delays.map(d => d.toFixed(2)).join(', ')})`);
    const inn = b.filter(x => x.state === 'in');
    check(inn.every(x => x.anim === 'card-slide-in' && x.ease === 'cubic-bezier(0.16, 1, 0.3, 1)'), "the Archive's card-slide-in with its ease-out-expo curve");
    const below = b.filter(x => x.state === 'waiting');
    check(below.length > 10 && below.every(x => x.opacity === 0 && x.anim === 'none'), `blocks below the screen wait, hidden in place (${below.length})`);
    const before = await layout(page);
    await page.waitForTimeout(2600);
    const after = (await blocks(page)).filter(x => order.length && x.state === 'done');
    check(after.length >= order.length && after.every(x => x.opacity === 1), 'after the entrance the header is fully shown and settled');

    // Scrolling down: each block comes in once, as it reaches the screen; gallery tiles fan out
    // by column like Archive cards.
    await page.evaluate(() => { const v = document.getElementById('case-view'); v.scrollTop += document.querySelector('#cs-page .cs-gallery').getBoundingClientRect().top - 500; });
    await page.waitForTimeout(150);
    const g = await page.evaluate(() => [...document.querySelector('#cs-page .cs-gallery .cs-row').children].map(el => ({ in: el.classList.contains('cs-rv--in'), x: parseFloat(el.style.getPropertyValue('--card-x')), d: parseFloat(el.style.getPropertyValue('--card-delay')), s: parseFloat(el.style.getPropertyValue('--card-s')) })));
    check(g.length === 3 && g.every(t => t.in) && g[0].x < 0 && g[1].x === 0 && g[2].x > 0 && g[0].d < g[1].d && g[1].d < g[2].d, `a gallery's tiles come in fanned by column, left to right (x ${g.map(t => t.x).join(' / ')})`);
    check(g.every(t => t.s > 1 && t.s <= 1.5), `tiles start larger, like Archive cards (${g.map(t => t.s).join(' / ')})`);
    await page.waitForTimeout(2600);
    const done = await blocks(page);
    check(done.filter(x => x.state === 'done').length > order.length, 'what has been scrolled past has come in and settled');
    // Back up and down again: nothing replays.
    await page.evaluate(() => { document.getElementById('case-view').scrollTop = 0; });
    await page.waitForTimeout(300);
    await page.evaluate(() => { const v = document.getElementById('case-view'); v.scrollTop += document.querySelector('#cs-page .cs-gallery').getBoundingClientRect().top - 500; });
    await page.waitForTimeout(300);
    const again = await blocks(page);
    check(again.filter(x => x.state === 'in').length === 0, 'each block animates only once (scrolling back over it replays nothing)');

    // A fast jump to the end skips blocks; scrolling back up, they come in from above.
    await page.evaluate(() => { const v = document.getElementById('case-view'); v.scrollTop = v.scrollHeight; });
    await page.waitForTimeout(2600);
    const skipped = (await blocks(page)).filter(x => x.state === 'waiting').length;
    await scrollBy(page, -900);
    await page.waitForTimeout(150);
    const up = (await blocks(page)).filter(x => x.state === 'in');
    check(skipped > 0 && up.length > 0 && up.every(x => x.y < 0), `scrolling back up, skipped blocks come in from above (${up.map(x => `${x.name} ${Math.round(x.y)}px`).join(', ')})`);
    await page.waitForTimeout(2600);

    // No layout shift: everything sits where it sat before it came in.
    await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
    const end = await layout(page);
    check(end.h === before.h && JSON.stringify(end.at) === JSON.stringify(before.at), `nothing in the layout moved (${before.at.length} blocks, page ${before.h}px)`);
    check(!errors.length, `opening and scrolling: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Opened from its card: the card grows into the cover, the header follows ---------- */
  {
    const { ctx, page, errors } = await load('#design');
    await page.waitForTimeout(1500);
    await page.evaluate(n => document.querySelector(`#work-grid .work-grid-card[aria-label="${n}"]`).scrollIntoView({ block: 'center' }), GMG.title);
    await page.waitForTimeout(2200);
    await page.click(`#work-grid .work-grid-card[aria-label="${GMG.title}"]`);
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => ({ cover: document.querySelector('#cs-page .cs-cover-media').className, first: document.querySelector('#cs-page .cs-title').style.getPropertyValue('--card-delay') }));
    check(!/cs-rv/.test(r.cover) && parseFloat(r.first) > .15, `from a card: the cover grows out of it (no second entrance); the title follows (${r.first})`);
    // Videos keep playing as before while things come in.
    await page.evaluate(() => { const v = document.getElementById('case-view'); v.scrollTop += document.querySelectorAll('#cs-page .cs-gallery')[1].getBoundingClientRect().top - 300; });
    await page.waitForTimeout(1500);
    check(await page.evaluate(() => [...document.querySelectorAll('#cs-page .cs-gvideo video')].some(v => !v.paused)), 'gallery videos play as they come in');
    // Next case study: a new page, a new entrance (cover first).
    await page.evaluate(() => { const v = document.getElementById('case-view'); v.scrollTop = v.scrollHeight; });
    await page.waitForTimeout(1200);
    await page.click('#cs-page .cs-next');
    await page.waitForTimeout(250);
    const nx = await page.evaluate(() => { const c = document.querySelector('#cs-page .cs-cover-media'); return { in: c.classList.contains('cs-rv--in'), y: parseFloat(c.style.getPropertyValue('--card-y')) }; });
    check(nx.in && nx.y > 0, `Next case study: its cover comes in first, rising from below (${Math.round(nx.y)}px)`);
    check(!errors.length, `from a card: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Phone ---------- */
  {
    const { ctx, page, errors } = await load(`#case/${GMG.slug}`, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    await page.waitForTimeout(300);
    const b = await blocks(page);
    check(b.some(x => x.state === 'in') && b.some(x => x.state === 'waiting'), 'phone: what is on screen comes in, the rest waits');
    await page.evaluate(() => { const v = document.getElementById('case-view'); v.scrollTop += document.querySelector('#cs-page .cs-gallery').getBoundingClientRect().top - 300; });
    await page.waitForTimeout(150);
    const xs = await page.evaluate(() => [...document.querySelector('#cs-page .cs-gallery .cs-row').children].filter(el => el.classList.contains('cs-rv--in')).map(el => parseFloat(el.style.getPropertyValue('--card-x'))));
    check(xs.length > 0 && xs.every(x => x === 0), 'phone: stacked gallery tiles rise straight up (no sideways fan)');
    await page.waitForTimeout(2000);
    check(await page.evaluate(() => { const v = document.getElementById('case-view'); return v.scrollWidth <= v.clientWidth; }), 'phone: no sideways scrolling during or after the entrance');
    check(!errors.length, `phone: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Reduced motion: everything at once, still ---------- */
  {
    const { ctx, page, errors } = await load(`#case/${GMG.slug}`, { reducedMotion: 'reduce' });
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ marked: document.querySelectorAll('#cs-page .cs-rv, #cs-page .cs-rv--in').length, hidden: [...document.querySelectorAll('#cs-page *')].filter(el => getComputedStyle(el).opacity === '0').length }));
    check(r.marked === 0 && r.hidden === 0, 'reduced motion: no entrance, everything shown');
    check(!errors.length, `reduced motion: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Admin preview: live updates don't replay the entrance ---------- */
  {
    const { ctx, page, errors } = await load('', {}, 'fx/index.html?preview');
    await page.waitForTimeout(800);
    const send = p => page.evaluate(project => dispatchEvent(new MessageEvent('message', { origin: 'http://localhost:3333', data: { type: 'chill-preview', project } })), p);
    await send(GMG);
    await page.waitForTimeout(400);
    await send({ ...GMG, title: 'Edited title' });
    await page.waitForTimeout(200);
    check(await page.evaluate(() => document.querySelectorAll('#cs-page .cs-rv, #cs-page .cs-rv--in').length === 0 && document.querySelector('#cs-page .cs-title').textContent === 'Edited title'), 'preview: edits show straight away, without replaying the entrance');
    check(!errors.length, `preview: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- The Archive is unchanged ---------- */
  {
    const { ctx, page, errors } = await load('#archive', { viewport: { width: 1440, height: 900 } }, 'fx/index.html');
    await page.waitForTimeout(400);
    const a = await page.evaluate(() => { const c = document.querySelector('#archive-grid .work-grid-card--in'); return c && { anim: getComputedStyle(c).animationName, s: c.style.getPropertyValue('--card-s'), y: c.style.getPropertyValue('--card-y') }; });
    check(!!a && a.anim === 'card-slide-in' && a.s === '' && a.y === '300px', 'Archive cards: the same card-slide-in, scale left at its 1.5 default, 300px rise');
    check(!errors.length, `archive: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
