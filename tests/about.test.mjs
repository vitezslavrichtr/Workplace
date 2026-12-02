// About page. Desktop (≥801px): the original four columns (bio, education, experience, tools
// as tags) over the social chips and the wordmark. Phones (≤800px): copy, the two sheets (map,
// contact), experience, selected work, tools, the wordmark and invert mode. Both: no sideways
// overflow from 1440px down to 320px.
//
// It checks three pages: the placeholder demo (site/index.html on its own, which has three case
// studies), the fixture build (one case study) and the fixture build with no case studies, the
// way production is today (Selected work stays hidden).
//
// Run: npm test   (uses the Playwright Chromium that `npm install` provides)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'about-'));
// site/index.html is an artifact body: wrap it like the build does (a doctype, standards mode).
fs.writeFileSync(path.join(dir, 'demo.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8')}</body></html>`);
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', path.join(ROOT, 'fixtures/sample-content.json'), '--out', path.join(dir, 'fx')], { stdio: 'ignore' });
const built = fs.readFileSync(path.join(dir, 'fx/index.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'fx-none.html'), built.replace(/(id="site-content">)(.*?)(<\/script>)/s, (_, a, json, b) => {
  const c = JSON.parse(json);
  c.projects.forEach(p => { p.kind = 'project'; p.cats = p.cats.filter(x => x !== 'Case studies'); });
  return a + JSON.stringify(c).replace(/</g, '\\u003c') + b;
}));

const STATEMENT = 'A Czech Republic-based designer with over 6 years of experience across sports, esports, digital media, and YouTube thumbnails. Currently available for new projects and collaborations.';
// The About Tools, in order (AI Tools is no longer listed).
const TOOLS = ['Photoshop', 'Illustrator', 'After Effects', 'Premiere Pro', 'Figma', 'Blender'];
const MAPS = 'https://www.google.com/maps/search/?api=1&query=Litom%C4%9B%C5%99ice%2C%20Czech%20Republic';

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
// The phone layout at its widest; desktop starts at 801px.
async function load(file, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 1000 }, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${dir}/${file}#about`);
  await page.waitForTimeout(1200);
  return { ctx, page, errors };
}
const sheetState = page => page.evaluate(() => {
  const layer = document.getElementById('ab-sheet');
  return { open: !layer.hidden && layer.classList.contains('is-on'), title: document.getElementById('ab-sheet-title').textContent, page: [...layer.querySelectorAll('.ab-page')].findIndex(p => !p.hidden), focus: document.activeElement?.className || '' };
});

try {
  /* ---------- Desktop: the original columns ---------- */
  for (const [w, cols] of [[2048, 4], [1920, 4], [1440, 4], [1280, 4], [1180, 4], [1024, 2], [801, 2]]) {
    const { ctx, page, errors } = await load('demo.html', { viewport: { width: w, height: 900 } });
    const d = await page.evaluate(() => {
      const shown = e => !!e && e.getClientRects().length > 0;
      const text = e => { const c = e.cloneNode(true); c.querySelectorAll('.exp-date').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
      const cols = [...document.querySelectorAll('#about-view .ab-cols > *')].filter(shown);
      return {
        boxes: cols.map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right)]; }),
        titles: cols.map(c => c.querySelector('.about-title').textContent.trim()),
        bio: text(cols[0].querySelector('.about-description')),
        edu: cols[1].querySelector('.about-description').textContent.trim(),
        eduCode: (() => { const c = cols[1].querySelector('.ab-small'); return c && c.getClientRects().length === 1 && getComputedStyle(c).color !== getComputedStyle(cols[1].querySelector('.about-description')).color; })(),
        expLines: [...cols[2].querySelectorAll('.exp-entry')].map(e => e.getClientRects().length),
        expFits: cols[2].querySelector('.about-description').getBoundingClientRect().right <= cols[2].getBoundingClientRect().right + .5,
        exp: [...cols[2].querySelectorAll('.exp-entry')].map(text),
        dates: [...cols[2].querySelectorAll('.exp-date')].map(x => x.textContent),
        tags: [...cols[3].querySelectorAll('.ab-tag')].map(t => ({ t: t.textContent, r: getComputedStyle(t).borderRadius, right: Math.round(t.getBoundingClientRect().right) })),
        toolsRight: Math.round(cols[3].getBoundingClientRect().right),
        chips: [...document.querySelectorAll('#about-footer .social-link')].filter(shown).map(a => a.textContent),
        wordmark: shown(document.getElementById('wordmark')),
        phoneParts: ['.ab-statement', '#ab-exp', '#ab-work-sec', '.ab-colophon', '.ab-rule'].filter(q => shown(document.querySelector(q))),
      };
    });
    const top = d.boxes.map(b => b[1]);
    const rows = cols === 4 ? [top] : [top.slice(0, 2), top.slice(2)];
    check(JSON.stringify(d.titles) === JSON.stringify(['Vítězslav Richtr', 'Education', 'Experience', 'Tools']) && rows.every(r => r.every(t => t === r[0])), `${w}px: columns ${d.titles.join(' / ')} (${cols === 4 ? 'one row' : '2×2'})`);
    check(d.bio === STATEMENT, `${w}px: bio copy is exact`);
    check(d.edu === 'Litegra — High School Diploma in Graphic Design & Packaging 82-41-M/05' && d.eduCode, `${w}px: education as one line, its code small and muted`);
    check(d.exp.length === 5 && d.exp[0] === 'SINNERS Esports: Senior Graphic Designer' && d.exp[4] === 'Prague Lions: Sports Graphic Designer', `${w}px: experience as "Company: Role" lines`);
    check(d.expLines.every(n => n === 1) && d.expFits, `${w}px: each role on one line, inside its column`);
    check(JSON.stringify(d.dates) === JSON.stringify(['Apr. 2022 – present', 'Apr. 2024 – Jul. 2025', 'Feb. 2025', 'Apr. 2025 – Jun. 2025', 'Jul. 2025 – Aug. 2025']), `${w}px: dates in the tooltips read "Apr. 2022"`);
    check(JSON.stringify(d.tags.map(t => t.t)) === JSON.stringify(TOOLS), `${w}px: tools are ${d.tags.map(t => t.t).join(', ')}`);
    check(d.tags.every(t => t.r === d.tags[0].r && t.r !== '0px') && Math.max(...d.tags.map(t => t.right)) === d.toolsRight, `${w}px: tools are the rounded tags, right-aligned in the last column`);
    check(JSON.stringify(d.chips) === JSON.stringify(['Mail', 'LinkedIn', 'Behance', 'X']) && d.wordmark, `${w}px: social chips over the wordmark`);
    check(!d.phoneParts.length, `${w}px: no phone-layout sections ${d.phoneParts.join(', ')}`);
    const fs = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.ab-desk.about-description')).fontSize));
    check(w <= 1360 ? fs === 16 : fs > 16 && fs <= 19, `${w}px: bio text ${fs}px (16px up to 1360px, growing to 19px at 2048px)`);
    // Tool tags and chips take the round buttons' hover (the magnifier's dark fill), same size.
    for (const q of ['.ab-content--tools .ab-tag', '#about-footer .social-link']) {
      const size = () => page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return `${r.width}x${r.height}`; }, q);
      const s0 = await size();
      await page.hover(q);
      await page.waitForTimeout(400);
      const h = await page.evaluate(q => { const c = getComputedStyle(document.querySelector(q)); return [c.backgroundColor, c.color]; }, q);
      check(h[0] === 'rgb(51, 51, 51)' && h[1] === 'rgb(255, 255, 255)' && await size() === s0, `${w}px: ${q} darkens on hover (${h.join(', ')}), same size`);
    }
    await page.hover('.ab-content--experience .exp-entry >> nth=0');
    await page.waitForTimeout(600);
    check(await page.evaluate(() => +getComputedStyle(document.getElementById('exp-date-1')).opacity) === 1, `${w}px: hovering an experience line shows its dates`);
    await page.hover('.ab-desk .geo-trigger');
    await page.waitForTimeout(600);
    check(await page.evaluate(() => { const t = document.getElementById('geo-tip-desk'); return +getComputedStyle(t).opacity === 1 && !!t.querySelector('.geo-district'); }), `${w}px: hovering "Czech Republic" shows the map`);
    await page.click('.ab-desk .geo-trigger');
    await page.waitForTimeout(500);
    check(await page.evaluate(() => document.getElementById('ab-sheet').hidden), `${w}px: "Czech Republic" keeps its tooltip only (no sheet)`);
    // The green availability opens the contact sheet, as on phones.
    const av = await page.evaluate(() => { const a = document.querySelector('.ab-desk .ab-avail'); return a && [getComputedStyle(a).backgroundColor, getComputedStyle(a).fontSize === getComputedStyle(a.parentElement).fontSize, !!a.querySelector('.ab-avail-dot')]; });
    check(av && av[0] === 'rgba(18, 160, 18, 0.1)' && av[1] && av[2], `${w}px: availability is the green bubble with its dot, at the bio's size`);
    await page.click('.ab-desk .ab-avail');
    await page.waitForTimeout(600);
    const st = await sheetState(page);
    check(st.open && st.title === 'Available' && st.page === 1, `${w}px: the bubble opens the contact sheet`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    check(!(await sheetState(page)).open && await page.evaluate(() => document.activeElement?.classList.contains('ab-avail')), `${w}px: Escape closes it, focus back on the bubble`);
    check(!errors.length, `${w}px: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Tablet (desktop layout, touch): the press feedback on tags and chips ---------- */
  {
    const { ctx, page, errors } = await load('demo.html', { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
    const cdp = await ctx.newCDPSession(page);
    for (const q of ['.ab-content--tools .ab-tag', '#about-footer .social-link']) {
      const c = await page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, q);
      const look = () => page.evaluate(q => { const e = document.querySelector(q); return [e.classList.contains('is-pressed'), getComputedStyle(e).backgroundColor]; }, q);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, id: 1 }] });
      await page.waitForTimeout(40);
      const down = await look();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      await page.waitForTimeout(500);
      const up = await look();
      check(down[0] && down[1] === 'rgb(51, 51, 51)' && !up[0] && up[1] !== down[1], `tablet 1180px: pressing ${q} shows the dark press, then returns`);
    }
    check(!errors.length, `tablet: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Phone layout (800px), demo content ---------- */
  {
    const { ctx, page, errors } = await load('demo.html');
    const t = await page.evaluate(() => ({
      name: document.querySelector('#about-view .about-title').textContent.trim(),
      reel: !!document.querySelector('#about-view .name-trigger #name-reel'),
      statement: (() => { const c = document.querySelector('.ab-statement').cloneNode(true); c.querySelectorAll('[aria-hidden="true"]').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); })(),
      openRole: document.body.textContent.includes('Open a role'),
      labels: [...document.querySelectorAll('#about-view .ab-label')].map(l => l.textContent),
      tools: [...document.querySelectorAll('.ab-colophon .ab-tag')].map(x => x.textContent),
      avail: getComputedStyle(document.querySelector('.ab-avail')).backgroundColor,
      dot: getComputedStyle(document.querySelector('.ab-avail-dot')).backgroundColor,
    }));
    check(t.name === 'Vítězslav Richtr' && t.reel, 'the name with its photo reel');
    check(t.statement === STATEMENT, 'bio copy is exact');
    check(!t.openRole, 'no "Open a role to see its work" text');
    check(JSON.stringify(t.labels) === JSON.stringify(['Experience', 'Selected work', 'Tools', 'Education']), `sections in order (${t.labels.join(', ')})`);
    check(JSON.stringify(t.tools) === JSON.stringify(TOOLS) && await page.locator('.ab-colophon h2, .ab-colophon h3').count() === 2, `tools are one ungrouped collection (${t.tools.join(', ')})`);
    check(t.avail === 'rgba(18, 160, 18, 0.1)' && t.dot === 'rgb(18, 160, 18)', `availability keeps its green (${t.avail}, dot ${t.dot})`);

    // Experience: company, role and dates only.
    const rows = await page.evaluate(() => [...document.querySelectorAll('#ab-exp .ab-row')].map(r => ({ cells: [...r.querySelectorAll('.ab-co, .ab-ro, .ab-dt')].map(c => c.textContent), extra: r.querySelectorAll('.ab-tag, .wm-info-category').length, button: r.tagName === 'BUTTON' })));
    check(rows.length === 5 && rows.every(r => r.cells.length === 3 && !r.extra), `experience: ${rows.length} rows of company / role / dates, no tags or counts`);
    check(rows.every(r => /^[A-Z][a-z]{2} \d{4}( – (present|[A-Z][a-z]{2} \d{4}))?$/.test(r.cells[2])), 'experience dates read "Mon YYYY – Mon YYYY"');

    // Selected work: the three latest case studies, opening the viewer.
    const work = await page.evaluate(() => ({ hidden: document.getElementById('ab-work-sec').hidden, tiles: [...document.querySelectorAll('#ab-work .ab-tile')].map(t => t.textContent.trim()) }));
    check(!work.hidden && work.tiles.length === 3, `selected work: 3 case studies (${work.tiles.join(' | ')})`);
    await page.click('#ab-work .ab-tile >> nth=0');
    await page.waitForTimeout(900);
    check(await page.evaluate(() => !document.getElementById('work-modal').hidden), 'a selected-work tile opens the viewer');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    check(await page.evaluate(() => document.getElementById('work-modal').hidden), 'Escape closes the viewer');

    // Czech Republic → the map sheet.
    await page.click('.ab-statement .geo-trigger');
    await page.waitForTimeout(500);
    let s = await sheetState(page);
    check(s.open && s.title === 'Czech Republic' && s.page === 0 && s.focus.includes('ab-sheet-close'), 'Czech Republic opens the map sheet, focus on Close');
    const map = await page.evaluate(() => {
      const p = document.querySelector('.ab-page[data-page="0"]');
      const a = p.querySelector('a.ab-maplink');
      return {
        href: a.href, target: a.target, rel: a.rel, label: a.getAttribute('aria-label'),
        region: p.querySelectorAll('.geo-region').length, district: p.querySelectorAll('.geo-district').length,
        pin: p.querySelectorAll('.geo-pin, circle').length, svgText: [...p.querySelectorAll('svg text')].map(x => x.textContent).join(''),
        keys: [...p.querySelectorAll('.ab-keys > *')].map(k => k.textContent.trim()),
        coords: p.querySelector('.ab-coords').textContent,
        place: p.querySelector('.ab-place').textContent,
        inside: p.querySelector('.geo-district').getBBox().width > 0,
      };
    });
    check(map.region === 1 && map.district === 1 && map.inside, 'map draws the Ústí nad Labem Region and the Litoměřice District');
    check(map.pin === 0 && !map.svgText.includes('Litoměřice'), 'no red dot and no "Litoměřice" label on the map');
    check(map.href === MAPS && map.target === '_blank' && map.rel.includes('noopener') && map.label === 'Open Litoměřice in Google Maps', 'map opens Litoměřice in Google Maps (new tab, labelled)');
    check(JSON.stringify(map.keys) === JSON.stringify(['Ústí nad Labem Region', 'Litoměřice District']), `legend: ${map.keys.join(' / ')}`);
    check(map.coords.startsWith('50.53688121535362, 14.131217676625836'), 'coordinates under the map');
    check(map.place === 'From Litoměřice, a small town in northwestern Czechia.', 'map description is exact');
    await page.keyboard.press('ArrowRight');
    s = await sheetState(page);
    check(s.title === 'Available' && s.page === 1, 'arrow keys move between the two pages');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    s = await sheetState(page);
    const back = await page.evaluate(() => document.activeElement?.classList.contains('geo-trigger'));
    check(!s.open && back, 'Escape closes the sheet and returns focus to the trigger');

    // Keyboard: Enter on the map link from Tab order.
    await page.focus('.ab-statement .geo-trigger');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    check((await sheetState(page)).open, 'Enter on "Czech Republic" opens the sheet');
    await page.keyboard.press('Tab');
    check(await page.evaluate(() => document.activeElement?.classList.contains('ab-maplink')), 'Tab reaches the map link');
    await page.mouse.click(10, 790);
    await page.waitForTimeout(600);
    check(!(await sheetState(page)).open, 'clicking the veil closes the sheet');

    // Availability → contact sheet.
    await page.click('.ab-avail');
    await page.waitForTimeout(500);
    s = await sheetState(page);
    const contact = await page.evaluate(() => [...document.querySelectorAll('.ab-contact .social-link')].map(l => l.dataset.copy || l.href));
    check(s.open && s.title === 'Available' && s.page === 1, 'availability opens the contact sheet');
    check(contact[0] === 'contact@chilldesign.net' && contact.some(h => h.includes('linkedin.com')) && contact.some(h => h.includes('behance.net')) && contact.some(h => /\/\/(x|twitter)\.com/.test(h)), `contact links: ${contact.length}`);
    await page.click('.ab-sheet-close');
    await page.waitForTimeout(600);

    // Wordmark: one element per letter, laid out left to right.
    const wm = await page.evaluate(() => [...document.querySelectorAll('#wordmark .wm-letter')].map(l => +l.getAttribute('x')));
    check(wm.length === 15 && wm.every((x, i) => i === 0 || x > wm[i - 1]), `wordmark: ${wm.length} letters in order`);
    check(await page.evaluate(() => document.querySelector('#wordmark').getAttribute('aria-label') === 'Vítězslav Richtr'), 'wordmark keeps its accessible name');

    // Invert mode: the district and availability keep their real colours.
    await page.click('#invert-toggle');
    await page.waitForTimeout(900);
    await page.click('.ab-statement .geo-trigger');
    await page.waitForTimeout(500);
    const inv = await page.evaluate(() => ({ on: document.documentElement.hasAttribute('data-invert'), district: getComputedStyle(document.querySelector('.ab-page .geo-district')).fill, avail: getComputedStyle(document.querySelector('.ab-avail')).backgroundColor }));
    check(inv.on && inv.district === 'rgb(11, 60, 64)' && inv.avail === 'rgba(237, 95, 237, 0.12)', `invert mode holds the district red and the availability green (${inv.district}, ${inv.avail})`);
    check(!errors.length, `800px: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Widths: nothing runs off the side ---------- */
  for (const [w, h, touch] of [[1440, 900], [1024, 768], [820, 1180, true], [768, 1024, true], [390, 844, true], [375, 667, true], [320, 568, true]]) {
    const { ctx, page, errors } = await load('demo.html', { viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch });
    const over = () => page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const bad = [...document.querySelectorAll('#about-view *')].filter(e => {
        if (e.closest('#ab-sheet[hidden], .exp-date, .ab-work, .about-footer-trail, .ab-reveal')) return false;
        const r = e.getBoundingClientRect();
        return r.width && (r.right > vw + 0.5 || r.left < -0.5);
      }).map(e => e.className.baseVal ?? e.className);
      return { scroll: document.documentElement.scrollWidth - vw, bad: bad.slice(0, 4) };
    });
    let o = await over();
    check(o.scroll <= 0 && !o.bad.length, `${w}px: no sideways overflow ${o.bad.join(', ')}`);
    if (w >= 801) { check(!errors.length, `${w}px: no page errors ${errors.join(' | ')}`); await ctx.close(); continue; }
    await page.click('.ab-statement .geo-trigger');
    await page.waitForTimeout(700);
    o = await over();
    const sb = await page.evaluate(() => { const r = document.querySelector('.ab-sheet').getBoundingClientRect(); return [r.left, r.right, r.bottom, innerWidth, innerHeight]; });
    check(o.scroll <= 0 && sb[0] >= 0 && sb[1] <= sb[3] && sb[2] <= sb[4] + 0.5, `${w}px: the map sheet fits the screen`);
    if (w <= 599) {
      const ph = await page.evaluate(() => ({ modal: document.querySelector('.ab-sheet').getAttribute('aria-modal'), grab: getComputedStyle(document.querySelector('.ab-grab')).display }));
      check(ph.modal === 'false' && ph.grab !== 'none', `${w}px: bottom sheet with a grabber`);
      // Touch: swipe sideways between pages, pull the grabber down to close.
      const cdp = await ctx.newCDPSession(page);
      const drag = async (x, y, dx, dy) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
        for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 12, y: y + dy * i / 12, id: 1 }] }); await page.waitForTimeout(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      const mapBox = await page.evaluate(() => { const r = document.querySelector('.ab-mapcard').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const pages = [];
      page.on('popup', p => pages.push(p));
      await drag(mapBox.x + 60, mapBox.y, -140, 4);
      await page.waitForTimeout(500);
      check((await sheetState(page)).page === 1 && !pages.length, `${w}px: swiping left on the map turns to the contact page (no Maps tab)`);
      const head = await page.evaluate(() => { const r = document.querySelector('.ab-sheet-title').getBoundingClientRect(); return { x: r.left + 10, y: r.top + r.height / 2 }; });
      await drag(head.x, head.y, 0, 160);
      await page.waitForTimeout(700);
      check(!(await sheetState(page)).open, `${w}px: pulling the sheet down closes it`);
      // A tap on a tool tag: the dark pressed look, then back.
      await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('.ab-colophon .ab-tag').scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(300);
      const tg = await page.evaluate(() => { const r = document.querySelector('.ab-colophon .ab-tag').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const tagLook = () => page.evaluate(() => { const t = document.querySelector('.ab-colophon .ab-tag'); return [t.classList.contains('is-pressed'), getComputedStyle(t).backgroundColor]; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tg.x, y: tg.y, id: 1 }] });
      await page.waitForTimeout(40);
      const down = await tagLook();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(500);
      const up = await tagLook();
      check(down[0] && down[1] === 'rgb(51, 51, 51)' && !up[0] && up[1] !== down[1], `${w}px: tapping a tool tag shows the dark press, then returns`);
    }
    check(!errors.length, `${w}px: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- CMS content: one case study, and none ---------- */
  {
    const { ctx, page, errors } = await load('fx/index.html');
    const r = await page.evaluate(() => ({
      tiles: [...document.querySelectorAll('#ab-work .ab-tile')].map(t => t.textContent.trim()),
      hidden: document.getElementById('ab-work-sec').hidden,
      rows: Object.fromEntries([...document.querySelectorAll('#ab-exp .ab-row')].map(r => [r.dataset.client, r.tagName])),
    }));
    check(!r.hidden && r.tiles.length === 1 && r.tiles[0].includes('GMG Hockey — Season Identity'), `fixture: selected work shows its one case study (${r.tiles.join(' | ')})`);
    check(r.rows['GMG Hockey'] === 'BUTTON' && r.rows['SINNERS'] === 'BUTTON', 'fixture: roles with projects open their work strip');
    await page.click('#ab-exp .ab-row[data-client="GMG Hockey"]');
    await page.waitForTimeout(600);
    const strip = await page.evaluate(() => { const row = document.querySelector('#ab-exp .ab-row[data-client="GMG Hockey"]'); return { exp: row.getAttribute('aria-expanded'), n: row.nextElementSibling.querySelectorAll('.ab-tile').length }; });
    check(strip.exp === 'true' && strip.n >= 3, `fixture: GMG Hockey shows its ${strip.n} projects`);
    check(!errors.length, `fixture: no page errors ${errors.join(' | ')}`);
    await ctx.close();

    const none = await load('fx-none.html');
    const h = await none.page.evaluate(() => [...document.querySelectorAll('[data-work]')].every(e => e.hidden) && !document.querySelector('#ab-work .ab-tile'));
    check(h, 'no case studies: Selected work stays hidden');
    check(!none.errors.length, `no case studies: no page errors ${none.errors.join(' | ')}`);
    await none.ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
