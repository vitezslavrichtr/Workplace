// Case study page. A project marked "Case study" that has page content opens on its own page
// (#case/<slug>) instead of the viewer: the cover, title, chips and facts, then the admin's
// blocks in the admin's order, and the previous / next case study. Its category tags and tools
// are About's tags. Every other project keeps the viewer, and the viewer never steps onto a case
// study page.
//
// It checks the fixture build with three case studies (the fixture's one plus two copies with
// other categories and tools, so previous / next have somewhere to go), on desktop and phone, and the placeholder demo, whose
// case studies have no page content and so keep the viewer.
//
// Run: npm test   (uses the Playwright Chromium that `npm install` provides)
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'case-'));
fs.writeFileSync(path.join(dir, 'demo.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8')}</body></html>`);
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', path.join(ROOT, 'fixtures/sample-content.json'), '--out', path.join(dir, 'fx')], { stdio: 'ignore' });
const built = fs.readFileSync(path.join(dir, 'fx/index.html'), 'utf8');
const CONTENT = JSON.parse(built.match(/id="site-content">(.*?)<\/script>/s)[1]);
const GMG = CONTENT.projects.find(p => p.kind === 'caseStudy');
fs.writeFileSync(path.join(dir, 'fx/three.html'), built.replace(/(id="site-content">)(.*?)(<\/script>)/s, (_, a, json, b) => {
  const c = JSON.parse(json);
  // Copies with their own categories and tools: one category, and two with several subcategories.
  const copy = (title, slug, date, cats, subs, tools) => {
    const p = { ...structuredClone(GMG), id: `${GMG.id}-${slug}`, slug, title, date, year: +date.slice(0, 4), cats, subs };
    p.cs.tools = tools;
    return p;
  };
  c.projects.push(
    copy('SINNERS — CS2 Major Campaign', 'sinners-cs2-major', '2025-03-01', ['Case studies', 'Esports'], ['Esports/Counter Strike 2'], ['Photoshop', 'Illustrator', 'After Effects', 'Premiere Pro', 'Figma', 'Blender', 'AI Tools']),
    copy('Prague Lions — Club Rebrand', 'prague-lions-rebrand', '2024-08-01', ['Case studies', 'Sports', 'Posters'], ['Sports/Hockey', 'Sports/Football'], []),
  );
  c.projects.sort((x, y) => y.date.localeCompare(x.date)).forEach((p, i) => { p.latest = i; });
  return a + JSON.stringify(c).replace(/</g, '\\u003c') + b;
}));

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function load(file, hash = '#design', opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort()); // images and fonts: not needed, and offline-safe
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${dir}/${file}${hash}`);
  await page.waitForTimeout(1200);
  return { ctx, page, errors };
}
const state = page => page.evaluate(() => ({
  open: !document.getElementById('case-view').hidden,
  viewer: !document.getElementById('work-modal').hidden,
  design: !document.getElementById('design-view').hidden,
  hash: location.hash,
  title: document.title,
  h1: document.querySelector('#cs-page .cs-title')?.textContent || '',
  locked: document.body.classList.contains('is-locked'),
}));
const openCard = async (page, name) => {
  await page.evaluate(n => document.querySelector(`#work-grid .work-grid-card[aria-label="${n}"]`).scrollIntoView({ block: 'center' }), name);
  await page.waitForTimeout(300);
  await page.click(`#work-grid .work-grid-card[aria-label="${name}"]`);
  await page.waitForTimeout(1100);
};
const noOverflow = page => page.evaluate(() => { const v = document.getElementById('case-view'); return v.scrollWidth <= v.clientWidth && document.documentElement.scrollWidth <= innerWidth; });

try {
  /* ---------- Desktop: opening, content, order ---------- */
  {
    const { ctx, page, errors } = await load('fx/three.html');
    const before = await page.evaluate(() => history.length);
    await openCard(page, GMG.title);
    let s = await state(page);
    check(s.open && !s.viewer, 'a case study card opens the case study page, not the viewer');
    check(s.hash === `#case/${GMG.slug}` && s.title.startsWith(GMG.title) && s.h1 === GMG.title, `it has its own address and title (${s.hash})`);
    check(s.locked && await page.evaluate(() => document.activeElement?.id === 'cs-close'), 'the site behind stays still; focus is on ×');

    const d = await page.evaluate(() => {
      const pg = document.getElementById('cs-page');
      const kind = el => el.matches('.cs-cover') ? 'cover' : el.matches('.cs-head') ? 'head' : el.matches('.cs-end') ? 'end'
        : el.matches('.cs-heading') ? 'heading' : el.matches('.cs-text') ? 'text' : el.matches('.cs-quote') ? 'quote' : el.matches('.cs-rule') ? 'divider'
        : el.querySelector('.cs-gallery') ? 'gallery' : el.querySelector('.cs-video') ? 'video' : el.querySelector('.cs-loop') ? 'animation' : el.matches('.cs-figure') ? 'image' : el.className;
      const box = el => el.getBoundingClientRect();
      const inner = box(pg).width - parseFloat(getComputedStyle(pg).paddingLeft) - parseFloat(getComputedStyle(pg).paddingRight);
      const imgs = [...pg.querySelectorAll('img.media-file:not([aria-hidden])')];
      return {
        order: [...pg.children].map(kind),
        chips: [...pg.querySelectorAll('.cs-chips.ab-tags > .ab-tag')].map(c => c.textContent),
        tools: [...pg.querySelectorAll('.cs-fact--tools .ab-tags > .ab-tag')].map(c => c.textContent),
        facts: [...pg.querySelectorAll('.cs-facts dt')].map(x => x.textContent),
        lead: pg.querySelector('.cs-lead')?.textContent || '',
        caps: [...pg.querySelectorAll('.cs-figure > .cs-cap')].map(c => c.textContent),
        full: Math.round(box(pg.querySelector('.cs-cover')).width) === Math.round(inner),
        inset: [...pg.querySelectorAll('.cs-figure.is-inset')].map(f => Math.round(box(f).width / inner * 100)),
        rows: [...pg.querySelectorAll('.cs-row')].map(r => [...r.querySelectorAll('.cs-media')].map(m => Math.round(box(m).height))),
        cover: (() => { const i = pg.querySelector('.cs-cover img.media-file:not([aria-hidden])'); return !!i && i.getAttribute('fetchpriority') === 'high' && i.loading !== 'lazy' && /\b1920w\b/.test(i.srcset); })(),
        lazy: imgs.slice(1).every(i => i.loading === 'lazy' && (i.srcset || /\.gif$/.test(i.getAttribute('src'))) && i.getAttribute('width') && i.getAttribute('height')), // a gallery GIF is its original file
        shape: [...pg.querySelectorAll('.cs-media')].every(m => { const r = box(m); const a = parseFloat(m.style.getPropertyValue('--a')); return Math.abs(r.width / r.height - a) < .02; }),
        h2: [...pg.querySelectorAll('h2.cs-heading')].length,
      };
    });
    const want = ['cover', 'head', ...GMG.cs.blocks.map(b => b.t), 'end'];
    check(JSON.stringify(d.order) === JSON.stringify(want), `blocks appear in the admin's order (${d.order.join(', ')})`);
    check(JSON.stringify(d.chips) === JSON.stringify(['Case studies', 'Sports', 'Hockey']), `category tags from its categories: ${d.chips.join(' → ')}`);
    check(JSON.stringify(GMG.cs.tools) === JSON.stringify(['Photoshop', 'Illustrator', 'After Effects']) && JSON.stringify(d.tools) === JSON.stringify(GMG.cs.tools), `tools typed with commas become one tag each (${d.tools.join(', ')})`);
    check(JSON.stringify(d.facts) === JSON.stringify(['Year', 'Client', 'Role', 'Type', 'Tools']), `facts: ${d.facts.join(', ')}`);
    check(d.lead === GMG.cs.intro, 'the intro under the title');
    const caps = GMG.cs.blocks.filter(b => b.caption).map(b => b.caption);
    check(JSON.stringify(d.caps) === JSON.stringify(caps), `captions under their visuals (${d.caps.length})`);
    check(d.full && d.inset.length && d.inset.every(w => w === 50), `full-width visuals span the page, inset ones half of it (${d.inset.join(', ')}%)`);
    check(d.rows.length && d.rows.every(r => r.every(h => Math.abs(h - r[0]) <= 1)), `gallery images in a row share one height (${d.rows.map(r => r.join('/')).join(', ')})`);
    check(d.shape, 'every visual keeps its own shape (nothing cropped)');
    check(d.cover && d.lazy, 'the cover loads first at full size; the rest load lazily with their sizes set');
    check(await noOverflow(page), '1440px: no sideways scrolling');

    // Video with sound: the round button starts it, with controls.
    await page.evaluate(() => document.querySelector('#cs-page .cs-video').scrollIntoView({ block: 'center' }));
    await page.click('#cs-page .cs-video .cs-play');
    const v = await page.evaluate(() => { const b = document.querySelector('#cs-page .cs-video'); return { started: b.classList.contains('is-started'), controls: b.querySelector('video').controls }; });
    check(v.started && v.controls, 'the video plays with its controls from the round button');

    // Previous / next: newest first, wrapping round; it replaces the address.
    const end = await page.evaluate(() => [...document.querySelectorAll('#cs-page .cs-end a')].map(a => a.className + ':' + (a.querySelector('.cs-end-title')?.textContent || a.textContent)));
    check(JSON.stringify(end) === JSON.stringify(['cs-prev:Prague Lions — Club Rebrand', 'cs-back:Back to Design', 'cs-next:SINNERS — CS2 Major Campaign']), `end: ${end.join(' | ')}`);
    await page.click('#cs-page .cs-next');
    await page.waitForTimeout(400);
    s = await state(page);
    const top = await page.evaluate(() => document.getElementById('case-view').scrollTop);
    check(s.open && s.h1 === 'SINNERS — CS2 Major Campaign' && s.hash === '#case/sinners-cs2-major' && top === 0, 'Next opens the next case study at its top');
    check(await page.evaluate(() => !document.querySelector('#cs-page .cs-video.is-started')), 'the next page starts fresh');
    const sin = await page.evaluate(() => ({
      chips: [...document.querySelectorAll('#cs-page .cs-chips .ab-tag')].map(t => t.textContent),
      tools: [...document.querySelectorAll('#cs-page .cs-fact--tools .ab-tag')].map(t => t.textContent),
      span: (() => { const f = document.querySelector('#cs-page .cs-facts'), t = document.querySelector('#cs-page .cs-fact--tools'); return Math.round(t.getBoundingClientRect().width) === Math.round(f.getBoundingClientRect().width); })(),
    }));
    check(JSON.stringify(sin.chips) === JSON.stringify(['Case studies', 'Esports', 'Counter Strike 2']), `another case study, its own tags: ${sin.chips.join(' → ')}`);
    check(sin.tools.length === 7 && sin.span, `seven tools, across the facts' full width (${sin.tools.join(', ')})`);
    // Hover: About's dark fill and white text.
    await page.evaluate(() => document.querySelector('#cs-page .cs-fact--tools .ab-tag').scrollIntoView({ block: 'center' }));
    for (const sel of ['.cs-fact--tools .ab-tag', '.cs-chips .ab-tag']) {
      await page.hover(`#cs-page ${sel} >> nth=1`);
      await page.waitForTimeout(300);
      const h = await page.evaluate(q => { const c = getComputedStyle(document.querySelectorAll(`#cs-page ${q}`)[1]); return [c.backgroundColor, c.color]; }, sel);
      check(h[0] === 'rgb(51, 51, 51)' && h[1] === 'rgb(255, 255, 255)', `${sel.startsWith('.cs-chips') ? 'category tags' : 'tools'}: About's hover (${h.join(', ')})`);
    }
    await page.mouse.move(2, 400);

    // Back (browser) leaves the page where it was opened, in one step.
    await page.goBack();
    await page.waitForTimeout(600);
    s = await state(page);
    check(!s.open && !s.viewer && s.design && s.hash === '#design' && !s.locked, `Back returns to Design (${s.hash})`);
    check(await page.evaluate(() => history.length) === before + 1, 'previous / next do not pile up history');
    check(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) === GMG.title, 'focus returns to the card');
    // Forward reopens it.
    await page.goForward();
    await page.waitForTimeout(600);
    s = await state(page);
    check(s.open && s.h1 === 'SINNERS — CS2 Major Campaign', 'Forward opens it again');

    // × and Escape close it; "Back to Design" too.
    await page.click('#cs-close');
    await page.waitForTimeout(600);
    s = await state(page);
    check(!s.open && s.hash === '#design', '× closes it');
    await openCard(page, GMG.title);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    s = await state(page);
    check(!s.open && s.hash === '#design', 'Escape closes it');
    await openCard(page, GMG.title);
    await page.evaluate(() => document.querySelector('#cs-page .cs-back').scrollIntoView({ block: 'center' }));
    await page.click('#cs-page .cs-back');
    await page.waitForTimeout(600);
    s = await state(page);
    check(!s.open && s.design && s.hash === '#design', '"Back to Design" closes it');

    // A normal project still opens the viewer, and the viewer never steps onto a case study.
    const normal = CONTENT.projects.find(p => p.kind !== 'caseStudy' && p.media.some(f => f.g !== 0));
    await openCard(page, normal.title);
    s = await state(page);
    check(s.viewer && !s.open, `a normal project ("${normal.title}") opens the viewer`);
    const vchips = await page.evaluate(() => ({ chips: document.querySelectorAll('#work-modal .wm-info-categories .wm-info-category').length, tags: document.querySelectorAll('#work-modal .ab-tag').length }));
    check(vchips.chips > 0 && !vchips.tags, `the viewer keeps its own chips (${vchips.chips})`);
    // The grid's order is random: if the viewer opened on the last project, step backwards.
    const back = await page.evaluate(() => document.getElementById('wm-next').disabled);
    const [stepKey, endButton] = back ? ['ArrowLeft', 'wm-prev'] : ['ArrowRight', 'wm-next'];
    const seen = new Set();
    for (let i = 0; i < 30; i++) {
      seen.add(await page.evaluate(() => document.getElementById('wm-title').textContent));
      if (await page.evaluate(id => document.getElementById(id).disabled, endButton)) break;
      await page.keyboard.press(stepKey);
      await page.waitForTimeout(250);
    }
    const cases = new Set(['GMG Hockey — Season Identity', 'SINNERS — CS2 Major Campaign', 'Prague Lions — Club Rebrand']);
    check(seen.size > 1 && ![...seen].some(t => cases.has(t)) && !(await state(page)).open, `stepping through the viewer skips case studies (${seen.size} projects)`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    check(!errors.length, `desktop: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- A shared link opens the page; About's tiles open it too ---------- */
  {
    const { ctx, page, errors } = await load('fx/three.html', '#case/prague-lions-rebrand');
    let s = await state(page);
    check(s.open && s.h1 === 'Prague Lions — Club Rebrand' && s.design, 'a #case/ link opens that case study, with Design behind it');
    const pl = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#cs-page .cs-chips .ab-tag')].map(t => t.textContent), facts: [...document.querySelectorAll('#cs-page .cs-facts dt')].map(t => t.textContent) }));
    check(JSON.stringify(pl.chips) === JSON.stringify(['Case studies', 'Sports', 'Hockey', 'Football', 'Posters']), `each category followed by its subcategories: ${pl.chips.join(' → ')}`);
    check(!pl.facts.includes('Tools'), `no tools: no Tools row (${pl.facts.join(', ')})`);
    await page.click('#cs-close');
    await page.waitForTimeout(600);
    s = await state(page);
    check(!s.open && s.design && s.hash === '#design', '× from a shared link lands on Design');
    await page.evaluate(() => { location.hash = '#case/no-such-page'; });
    await page.waitForTimeout(500);
    check(!(await state(page)).open, 'an unknown case study address shows no page');
    await page.setViewportSize({ width: 800, height: 1000 }); // Selected work: the phone About
    await page.evaluate(() => { location.hash = '#about'; });
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector('#ab-work .ab-tile').scrollIntoView({ block: 'center' }));
    await page.click('#ab-work .ab-tile >> nth=0');
    await page.waitForTimeout(900);
    s = await state(page);
    check(s.open && !s.viewer && s.h1 === GMG.title, `an About "Selected work" tile opens the case study page (${s.h1})`);
    await page.evaluate(() => document.querySelector('#cs-page .cs-back').scrollIntoView({ block: 'center' }));
    await page.click('#cs-page .cs-back');
    await page.waitForTimeout(900);
    s = await state(page);
    check(!s.open && s.design && s.hash === '#design', '"Back to Design" from About goes to Design');
    check(!errors.length, `links: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Invert mode, reduced motion ---------- */
  {
    const { ctx, page, errors } = await load('fx/three.html', '#design', { reducedMotion: 'reduce' });
    await page.click('#invert-toggle');
    await page.waitForTimeout(800);
    await openCard(page, GMG.title);
    const r = await page.evaluate(() => ({
      open: !document.getElementById('case-view').hidden,
      art: getComputedStyle(document.querySelector('#cs-page .cs-cover img.media-file')).filter,
      anim: document.getElementById('case-view').getAnimations({ subtree: true }).length,
      playing: [...document.querySelectorAll('#cs-page video')].some(v => !v.paused),
    }));
    check(r.open && r.art === 'invert(1)', 'invert mode: the page inverts, its artwork keeps its colours');
    check(r.anim === 0 && !r.playing, 'reduced motion: no entrance animation, loops stay still');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    check(!(await state(page)).open, 'reduced motion: closes at once');
    check(!errors.length, `invert / reduced motion: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Admin preview: a case study draft shows as its page ---------- */
  {
    const { ctx, page, errors } = await load('fx/index.html?preview', '');
    const send = p => page.evaluate(project => dispatchEvent(new MessageEvent('message', { origin: 'http://localhost:3333', data: { type: 'chill-preview', project } })), p);
    await send({ ...GMG, title: 'Draft title' });
    await page.waitForTimeout(800);
    let s = await state(page);
    check(s.open && !s.viewer && s.h1 === 'Draft title', 'preview: a case study draft shows on its page');
    await page.evaluate(() => { document.getElementById('case-view').scrollTop = 900; });
    await send({ ...GMG, title: 'Draft title 2' });
    await page.waitForTimeout(300);
    const y = await page.evaluate(() => document.getElementById('case-view').scrollTop);
    s = await state(page);
    check(s.h1 === 'Draft title 2' && y === 900, 'preview: edits update the page where you were reading');
    await send(CONTENT.projects.find(p => p.kind !== 'caseStudy'));
    await page.waitForTimeout(900);
    s = await state(page);
    check(!s.open && s.viewer, 'preview: a normal project draft shows in the viewer');
    check(!errors.length, `preview: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Phone and in-between widths ---------- */
  {
    const { ctx, page, errors } = await load('fx/three.html', `#case/${GMG.slug}`, { ...devices['iPhone 13'] });
    await page.evaluate(() => document.getAnimations().forEach(a => a.finish())); // measured once the entrance has settled
    const p = await page.evaluate(() => {
      const pg = document.getElementById('cs-page'), w = el => Math.round(el.getBoundingClientRect().width);
      const facts = [...pg.querySelectorAll('.cs-fact')].map(f => Math.round(f.getBoundingClientRect().left));
      return {
        open: !document.getElementById('case-view').hidden,
        cols: new Set(facts).size,
        inset: [...pg.querySelectorAll('.cs-figure.is-inset')].every(f => w(f) === w(pg.querySelector('.cs-cover'))),
        gallery: [...pg.querySelectorAll('.cs-row')].every(r => getComputedStyle(r).flexDirection === 'column'),
        labels: [...pg.querySelectorAll('.cs-end-label')].map(l => l.innerText.trim()),
        coverTop: Math.round(pg.querySelector('.cs-cover').getBoundingClientRect().top),
        closeBottom: Math.round(document.getElementById('cs-close').getBoundingClientRect().bottom),
      };
    });
    check(p.open && p.cols === 2 && p.inset && p.gallery, 'phone: facts in two columns, inset visuals and galleries full width');
    check(JSON.stringify(p.labels) === JSON.stringify(['Previous', 'Next']), `phone: short previous / next labels (${p.labels.join(', ')})`);
    check(p.coverTop > p.closeBottom, `phone: the cover starts below × (${p.closeBottom} → ${p.coverTop})`);
    for (const w of [1024, 800, 480, 390, 320]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForTimeout(150);
      check(await noOverflow(page), `${w}px: no sideways scrolling`);
    }
    check(!errors.length, `phone: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Category tags and tools look exactly like About's tags ---------- */
  for (const [name, opts, aboutTag] of [['phone', { ...devices['iPhone 13'] }, '.ab-colophon .ab-tag'], ['1920px', { viewport: { width: 1920, height: 1080 } }, '.ab-content--tools .ab-tag']]) {
    const { ctx, page, errors } = await load('fx/three.html', '#about', opts);
    const look = sel => page.evaluate(q => { const e = document.querySelector(q), c = getComputedStyle(e); return [c.fontFamily, c.fontSize, c.fontWeight, c.padding, c.borderRadius, c.backgroundColor, c.color, Math.round(e.getBoundingClientRect().height * 10) / 10, getComputedStyle(e.parentElement).gap].join(' | '); }, sel);
    const about = await look(aboutTag);
    await page.evaluate(() => { location.hash = '#case/sinners-cs2-major'; });
    await page.waitForTimeout(900);
    const tool = await look('#cs-page .cs-fact--tools .ab-tag'), chip = await look('#cs-page .cs-chips .ab-tag');
    check(tool === about && chip === about, `${name}: category tags and tools match About's tags (${about})`);
    if (name === 'phone') {
      const pressed = await page.evaluate(() => {
        const t = document.querySelector('#cs-page .cs-fact--tools .ab-tag');
        t.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 7, bubbles: true }));
        const c = getComputedStyle(t), r = [t.classList.contains('is-pressed'), c.backgroundColor];
        dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', pointerId: 7 }));
        return r;
      });
      check(pressed[0] && pressed[1] === 'rgb(51, 51, 51)', `phone: a tag shows About's press feedback (${pressed[1]})`);
      await page.setViewportSize({ width: 320, height: 700 });
      await page.waitForTimeout(200);
      const wrap = await page.evaluate(() => new Set([...document.querySelectorAll('#cs-page .cs-fact--tools .ab-tag')].map(t => Math.round(t.getBoundingClientRect().top))).size);
      check(wrap >= 3 && await noOverflow(page), `320px: seven tools wrap onto ${wrap} rows, no sideways scrolling`);
    }
    check(!errors.length, `${name} tags: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Case studies without page content keep the viewer ---------- */
  {
    const { ctx, page, errors } = await load('demo.html', '#about', { viewport: { width: 800, height: 1000 } });
    await page.click('#ab-work .ab-tile >> nth=0');
    await page.waitForTimeout(900);
    const s = await state(page);
    check(s.viewer && !s.open, 'placeholder demo: a case study without page content opens the viewer');
    check(!errors.length, `demo: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
