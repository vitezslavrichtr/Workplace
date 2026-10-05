// About page: copy, the two sheets (map, contact), experience, selected work, tools, the
// wordmark, invert mode, and no sideways overflow from 1440px down to 320px.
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
const MAPS = 'https://www.google.com/maps/search/?api=1&query=Litom%C4%9B%C5%99ice%2C%20Czech%20Republic';

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function load(file, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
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
  /* ---------- Desktop, demo content ---------- */
  {
    const { ctx, page, errors } = await load('demo.html');
    const t = await page.evaluate(() => ({
      name: document.querySelector('#about-view .about-title').textContent.trim(),
      reel: !!document.querySelector('#about-view .name-trigger #name-reel'),
      statement: (() => { const c = document.querySelector('.ab-statement').cloneNode(true); c.querySelectorAll('[aria-hidden="true"]').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); })(),
      openRole: document.body.textContent.includes('Open a role'),
      labels: [...document.querySelectorAll('#about-view .ab-label')].map(l => l.textContent),
      tools: [...document.querySelectorAll('.ab-tags .ab-tag')].map(x => x.textContent),
      avail: getComputedStyle(document.querySelector('.ab-avail')).backgroundColor,
      dot: getComputedStyle(document.querySelector('.ab-avail-dot')).backgroundColor,
    }));
    check(t.name === 'Vítězslav Richtr' && t.reel, 'the name with its photo reel');
    check(t.statement === STATEMENT, 'bio copy is exact');
    check(!t.openRole, 'no "Open a role to see its work" text');
    check(JSON.stringify(t.labels) === JSON.stringify(['Experience', 'Selected work', 'Tools', 'Education']), `sections in order (${t.labels.join(', ')})`);
    check(t.tools.length === 7 && await page.locator('.ab-colophon h2, .ab-colophon h3').count() === 2, `tools are one ungrouped collection (${t.tools.join(', ')})`);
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
    await page.click('.geo-trigger');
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
    await page.focus('.geo-trigger');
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
    await page.click('.geo-trigger');
    await page.waitForTimeout(500);
    const inv = await page.evaluate(() => ({ on: document.documentElement.hasAttribute('data-invert'), district: getComputedStyle(document.querySelector('.ab-page .geo-district')).fill, avail: getComputedStyle(document.querySelector('.ab-avail')).backgroundColor }));
    check(inv.on && inv.district === 'rgb(11, 60, 64)' && inv.avail === 'rgba(237, 95, 237, 0.12)', `invert mode holds the district red and the availability green (${inv.district}, ${inv.avail})`);
    check(!errors.length, `desktop: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Widths: nothing runs off the side ---------- */
  for (const [w, h, touch] of [[1440, 900], [1024, 768], [820, 1180, true], [390, 844, true], [375, 667, true], [320, 568, true]]) {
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
    await page.click('.geo-trigger');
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
