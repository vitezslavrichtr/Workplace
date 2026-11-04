// Case study Gallery: images, GIFs and MP4 videos in one gallery.
//
// - The build keeps a gallery GIF as the original GIF (elsewhere GIFs become video loops) and
//   passes gallery videos through with their size and cover frame; old image-only galleries
//   come out exactly as before.
// - The page shows images as before (resized, srcset), GIFs as the untouched original file
//   (animation intact, lazy) and videos as silent loops that load only near the screen, play
//   only while on screen and pause when scrolled away. If a video can't start by itself
//   (reduced motion, autoplay refused) its round play button appears and a tap plays it.
// - Galleries of images only, GIFs only, videos only and mixed, in 2 and 3 columns, keep one
//   height per row and their shapes; on phones they stack. Invert mode keeps artwork colours.
// - Phone videos keep the shape they were recorded in: a portrait clip saved as landscape plus a
//   "turn 90°" flag is read as portrait (by the build, from the cover frame it took, or by the
//   page from the file), so three Instagram Stories sit side by side as three 9:16 cards.
//
// Media comes from tests/media (a tiny GIF, a tiny MP4 and a tiny phone-style portrait MP4)
// served in place of media.chilldesign.net.
// Run: npm test   (uses the Playwright Chromium that `npm install` provides)
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, videoDisplaySize } from '../shared/content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = path.join(ROOT, 'fixtures/sample-content.json');
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const hex = c => c.repeat(40); // a made-up file id

/* ---------- The build ---------- */
const docs = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
const { content, pending } = normalize(docs, { media: { host: 'https://media.chilldesign.net', projectId: 'p', dataset: 'd' } });
const GMG = content.projects.find(p => p.kind === 'caseStudy');
const galleries = GMG.cs.blocks.filter(b => b.t === 'gallery');
const [OLD, MIX] = galleries;
check(OLD.media.every(f => f.i && f.x === 'png' && !f.v) && OLD.columns === 3 && OLD.caption === 'Player graphics for the season', 'an image-only gallery from before comes out unchanged (images, 3 columns, caption)');
check(JSON.stringify(MIX.media.map(f => (f.v ? 'video' : f.x === 'gif' ? 'gif' : 'image'))) === JSON.stringify(['image', 'gif', 'video', 'video', 'gif', 'image']), 'a mixed gallery keeps its order: image, GIF, video, video, GIF, image');
check(MIX.media.filter(f => f.x === 'gif').every(f => !f.v && f.i), 'gallery GIFs stay GIFs (no video loop)');
check(!pending.some(r => /a1a1|b2b2/.test(r)), 'gallery GIFs are not queued for conversion');
check(MIX.media.filter(f => f.v).every(f => f.w && f.h && f.p), 'gallery videos carry their size and cover frame');
const anim = GMG.cs.blocks.find(b => b.t === 'animation');
check(!!anim.media[0].v, 'the Animation block still plays its GIF as a video loop (unchanged)');

/* ---------- Phone videos: the shape they're watched in ---------- */
// ffmpeg's own description of a phone clip (ffmpeg 7, as the build runs it): stored 1920x1080,
// shown turned a quarter.
const ffmpegInfo = (size, side = '') => `Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'in.mp4':
  Duration: 00:00:01.00, start: 0.000000, bitrate: 6130 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), ${size} [SAR 1:1 DAR 16:9], 6120 kb/s, 30 fps, 30 tbr, 15360 tbn (default)
      Metadata:
        handler_name    : VideoHandler
${side}  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 128 kb/s (default)
      Metadata:
        handler_name    : SoundHandler
At least one output file must be specified`;
const sizeOf = info => JSON.stringify(videoDisplaySize(info));
check(sizeOf(ffmpegInfo('1920x1080', '      Side data:\n        displaymatrix: rotation of 90.00 degrees\n')) === '{"w":1080,"h":1920}', 'a phone portrait clip (stored landscape, turned 90°) reads as 1080×1920');
check(sizeOf(ffmpegInfo('1920x1080', '      Side data:\n        displaymatrix: rotation of -90.00 degrees\n')) === '{"w":1080,"h":1920}', '…turned the other way too');
check(sizeOf(ffmpegInfo('1920x1080', '      Side data:\n        displaymatrix: rotation of 180.00 degrees\n')) === '{"w":1920,"h":1080}', 'upside down stays landscape');
check(sizeOf(ffmpegInfo('1920x1080')) === '{"w":1920,"h":1080}' && sizeOf(ffmpegInfo('1080x1920')) === '{"w":1080,"h":1920}', 'clips without a turn keep their size (landscape and portrait exports)');
check(sizeOf(ffmpegInfo('1920x1080', '        rotate          : 90\n')) === '{"w":1080,"h":1920}', 'older ffmpeg (a rotate tag) reads the same');
check(videoDisplaySize('no video here') === null, 'no video stream: no size');
// What the build saved before this fix for three phone Stories: the stored 960×540, plus the
// upright 540×960 frame it took. The page takes the frame's shape.
const STORY = c => `file-${hex(c)}-mp4`;
const stories = normalize([...docs, ...['a', 'b', 'c'].map((c, i) => ({ _id: `derived-${c}`, _type: 'derivedMedia', source: STORY(c), width: 960, height: 540, poster: { _type: 'image', asset: { _type: 'reference', _ref: `image-${hex(String(i))}-540x960-png` } } })),
  { _id: 'cs-stories', _type: 'project', kind: 'caseStudy', title: 'Stories', date: '2025-01-01', cover: { _type: 'image', asset: { _ref: 'image-' + hex('d') + '-1600x900-png' } }, content: [{ _type: 'csGallery', _key: 'g', columns: 3, images: ['a', 'b', 'c'].map(c => ({ _type: 'galleryVideo', _key: c, asset: { _ref: STORY(c) } })) }] },
], { media: { host: 'https://media.chilldesign.net', projectId: 'p', dataset: 'd' } }).content.projects.find(p => p.id === 'cs-stories').cs.blocks[0].media;
check(stories.every(f => f.w === 540 && f.h === 960 && !f.u), 'already-processed phone Stories come out 9:16 (from their cover frame), no re-upload needed');
const unknown = normalize([{ _id: 'u', _type: 'project', kind: 'caseStudy', title: 'U', date: '2025-01-01', cover: { _type: 'image', asset: { _ref: 'image-' + hex('d') + '-1600x900-png' } }, content: [{ _type: 'csGallery', _key: 'g', images: [{ _type: 'galleryVideo', _key: 'v', asset: { _ref: STORY('e') } }] }] }]).content.projects[0].cs.blocks[0].media[0];
check(unknown.u === 1 && unknown.w === 1920 && unknown.h === 1080, 'a video the build hasn\'t read yet is marked "size unknown" (16:9 until the page reads it)');

/* ---------- The page ---------- */
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gallery-'));
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', FIXTURE, '--out', path.join(dir, 'fx')], { stdio: 'ignore' });
const built = fs.readFileSync(path.join(dir, 'fx/index.html'), 'utf8');
// One case study with every combination. The GIFs-only and videos-only galleries come last and
// use files of their own, so the test can see when they load.
const gifOf = (c, w, h) => ({ i: hex(c), w, h, x: 'gif' });
const vidOf = (c, w, h) => ({ v: hex(c), x: 'mp4', w, h, p: { i: hex(c === '7' ? '8' : '9'), w, h, x: 'png' } });
const [img1, gif1, vid1, vid2, gif2, img2] = MIX.media;
const G = (caption, columns, media) => ({ t: 'gallery', columns, caption, media });
const BLOCKS = [
  G('Images only, made before this change', 3, OLD.media),
  G('Images only', 2, [img1, img2]),
  G('Mixed, 3 columns', 3, MIX.media),
  G('Mixed, 2 columns', 2, [img1, gif1, vid1, vid2, gif2]),
  G('Instagram Stories', 3, stories),
  G('A phone clip not processed yet', 3, [img1, { ...unknown }, img2]),
  G('GIFs only', 2, [gifOf('5', 640, 480), gifOf('6', 600, 600)]),
  G('Videos only', 2, [vidOf('7', 1280, 720), vidOf('3', 1080, 1350)]),
];
fs.writeFileSync(path.join(dir, 'fx/gallery.html'), built.replace(/(id="site-content">)(.*?)(<\/script>)/s, (_, a, json, b) => {
  const c = JSON.parse(json);
  c.projects.find(p => p.kind === 'caseStudy').cs.blocks = BLOCKS;
  return a + JSON.stringify(c).replace(/</g, '\\u003c') + b;
}));

const GIF = fs.readFileSync(path.join(ROOT, 'tests/media/sample.gif')), MP4 = fs.readFileSync(path.join(ROOT, 'tests/media/sample.mp4'));
const PORTRAIT = fs.readFileSync(path.join(ROOT, 'tests/media/portrait.mp4')); // stored 160×90, turned 90°
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function load(opts = {}, init) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const requests = [];
  await ctx.route(/^https?:\/\/(?!localhost)/, r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'media.chilldesign.net') return r.abort();
    requests.push(u.pathname + u.search);
    if (u.pathname.endsWith('.mp4')) return r.fulfill({ status: 200, contentType: 'video/mp4', body: /aaaa|bbbb|cccc|eeee/.test(u.pathname) ? PORTRAIT : MP4 });
    if (u.pathname.endsWith('.gif')) return r.fulfill({ status: 200, contentType: 'image/gif', body: GIF });
    return r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
  });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`file://${dir}/fx/gallery.html#case/${GMG.slug}`);
  await page.waitForTimeout(1500);
  return { ctx, page, errors, requests };
}
// Measured once the entrance has settled (it moves the cards while it plays).
const settle = page => page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
const galleryAt = (page, i) => page.evaluate(n => {
  document.getAnimations().forEach(a => a.finish());
  const g = document.querySelectorAll('#cs-page .cs-gallery')[n];
  const items = [...g.querySelectorAll('.cs-media')].map(m => {
    const v = m.querySelector('video'), img = m.querySelector('img');
    if (v) return { kind: 'video', armed: !v.hasAttribute('data-src'), src: v.getAttribute('src') || '', poster: !!v.getAttribute('poster'), paused: v.paused, t: v.currentTime, muted: v.muted, loop: v.loop, inline: v.playsInline, preload: v.getAttribute('preload'), button: getComputedStyle(m.querySelector('.cs-play')).display };
    const src = img.getAttribute('src');
    return { kind: /\.gif(\?|$)/.test(src) ? 'gif' : 'image', src, srcset: img.getAttribute('srcset') || '', lazy: img.loading === 'lazy' };
  });
  const rows = [...g.querySelectorAll('.cs-row')].map(r => [...r.querySelectorAll('.cs-media')].map(m => { const b = m.getBoundingClientRect(); return { w: +b.width.toFixed(2), h: +b.height.toFixed(2), a: parseFloat(m.style.getPropertyValue('--a')) }; }));
  return { items, rows, cols: getComputedStyle(g.querySelector('.cs-row')).flexDirection };
}, i);
const show = (page, i) => page.evaluate(n => document.querySelectorAll('#cs-page .cs-gallery')[n].scrollIntoView({ block: 'center' }), i);
const VID = BLOCKS.length - 1, GIFS = BLOCKS.length - 2, STORIES = 4, UNKNOWN = 5;

try {
  /* ---------- Desktop ---------- */
  {
    const { ctx, page, errors, requests } = await load();
    // Nothing of the last two galleries loads with the page.
    const early = requests.filter(r => r.includes(hex('7')) || r.includes(hex('3')) || r.includes(hex('5')) || r.includes(hex('6')) || r.includes(hex('8')) || r.includes(hex('9')));
    check(!early.length, `opening the page loads none of the far galleries' videos, posters or GIFs (${early.length})`);
    let v = await galleryAt(page, VID);
    check(v.items.every(x => x.kind === 'video' && !x.armed && !x.src && x.preload === 'none'), 'videos further down have no address yet (nothing to download)');
    check(v.items.every(x => x.muted && x.loop && x.inline), 'videos are muted, looping and inline');

    // Every gallery: one height per row, nothing cropped, the right kind of item.
    const want = BLOCKS.map(b => b.media.map(f => (f.v ? 'video' : f.x === 'gif' ? 'gif' : 'image')));
    for (let i = 0; i < BLOCKS.length; i++) {
      const g = await galleryAt(page, i);
      const kinds = g.items.map(x => x.kind);
      const even = g.rows.every(r => r.every(c => Math.abs(c.h - r[0].h) <= .5));
      const shape = g.rows.flat().every(c => Math.abs((c.w - 2) / (c.h - 2) - c.a) < .01); // inside the 1px edge
      const perRow = g.rows.map(r => r.length).join('+');
      check(JSON.stringify(kinds) === JSON.stringify(want[i]) && even && shape && g.cols === 'row', `${BLOCKS[i].caption}: ${kinds.join(', ')} · rows ${perRow}, one height each, shapes kept`);
    }
    // Three Instagram Stories: three 9:16 cards, side by side, one height.
    await show(page, STORIES);
    await page.waitForTimeout(1500);
    let st = await galleryAt(page, STORIES);
    const portrait = c => Math.abs((c.w - 2) / (c.h - 2) - 9 / 16) < .01;
    check(st.rows.length === 1 && st.rows[0].length === 3 && st.rows[0].every(portrait) && st.rows[0].every(c => Math.abs(c.h - st.rows[0][0].h) <= .5), `three phone Stories: one row of three 9:16 cards (${st.rows[0].map(c => `${c.w}×${c.h}`).join(', ')})`);
    check(st.items.every(x => !x.paused), 'they play');
    // A clip the build hasn't read yet: the page reads its shape from the file, a screen ahead.
    await show(page, UNKNOWN);
    await page.waitForTimeout(1500);
    st = await galleryAt(page, UNKNOWN);
    check(portrait(st.rows[0][1]) && st.rows[0].every(c => Math.abs(c.h - st.rows[0][0].h) <= .5), `a phone clip not processed yet still shows at 9:16, in line with its row (${st.rows[0][1].w}×${st.rows[0][1].h})`);
    await page.evaluate(() => { document.getElementById('case-view').scrollTop = 0; });
    await page.waitForTimeout(300);
    const old = await galleryAt(page, 0);
    check(old.items.every(x => x.kind === 'image' && /\b960w\b/.test(x.srcset) && x.lazy && /auto=format/.test(x.src)), 'images keep the optimised sizes (srcset, auto format, lazy)');
    const gifs = (await galleryAt(page, 2)).items.filter(x => x.kind === 'gif');
    check(gifs.length === 2 && gifs.every(x => !x.src.includes('?') && x.src.endsWith('.gif') && !x.srcset && x.lazy), 'GIFs use the original file: no resizing or format change, loaded lazily');

    // The videos gallery comes on screen: it loads, plays; scrolled away it pauses.
    await show(page, VID);
    await page.waitForTimeout(1500);
    v = await galleryAt(page, VID);
    check(v.items.every(x => x.armed && x.poster && !x.paused && x.t > 0), `on screen, the videos load (with their cover frame) and play (${v.items.map(x => x.t.toFixed(2)).join(', ')}s)`);
    check(v.items.every(x => x.button === 'none'), 'no play button while they play by themselves');
    check(requests.some(r => r.includes(hex('7'))) && requests.some(r => r.includes(hex('3'))), 'their files are requested only now');
    await page.evaluate(() => { document.getElementById('case-view').scrollTop = 0; });
    await page.waitForTimeout(700);
    v = await galleryAt(page, VID);
    check(v.items.every(x => x.paused), 'scrolled away, they pause');

    // The GIFs gallery: it loads as it nears the screen and keeps moving.
    await show(page, GIFS);
    await page.waitForTimeout(1200);
    check(requests.some(r => r.includes(hex('5'))) && requests.some(r => r.includes(hex('6'))), 'GIFs load as they near the screen');
    await settle(page);
    const gif = page.locator('#cs-page .cs-gallery >> nth=' + GIFS).locator('img').first();
    const a = await gif.screenshot(), b = (await page.waitForTimeout(250), await gif.screenshot());
    check(!a.equals(b), 'a GIF animates on the page (two moments differ)');

    // Invert mode: the artwork keeps its colours.
    await page.evaluate(() => document.getElementById('invert-toggle').click()); // the toggle sits under the open page
    await page.waitForTimeout(900);
    const inv = await page.evaluate(() => [...document.querySelectorAll('#cs-page .cs-gallery .media-file')].every(m => getComputedStyle(m).filter === 'invert(1)'));
    check(inv && await page.evaluate(() => document.documentElement.hasAttribute('data-invert')), 'invert mode: images, GIFs and videos keep their own colours');

    // Closing the page stops everything.
    await show(page, VID);
    await page.waitForTimeout(900);
    await page.evaluate(() => { window.__gv = [...document.querySelectorAll('#cs-page .cs-gvideo video')]; });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    // (the Design grid behind may play its own card videos again; only the gallery's must stop)
    check(await page.evaluate(() => window.__gv.length > 0 && window.__gv.every(x => x.paused) && !document.querySelector('#cs-page video') && document.getElementById('case-view').hidden), 'closing the case study stops its videos');
    check(!errors.length, `desktop: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Reduced motion: still until tapped ---------- */
  {
    const { ctx, page, errors } = await load({ reducedMotion: 'reduce' });
    await show(page, VID);
    await page.waitForTimeout(1200);
    let v = await galleryAt(page, VID);
    check(v.items.every(x => x.armed && x.poster && x.paused && x.button === 'flex'), 'reduced motion: videos show their cover frame with the play button, and stay still');
    await page.locator('#cs-page .cs-gallery >> nth=' + VID).locator('.cs-play').first().click();
    await page.waitForTimeout(900);
    v = await galleryAt(page, VID);
    check(!v.items[0].paused && v.items[0].t > 0 && v.items[0].button === 'none' && v.items[1].paused, 'a tap plays that video (only that one)');
    await page.evaluate(() => { document.getElementById('case-view').scrollTop = 0; });
    await page.waitForTimeout(600);
    check((await galleryAt(page, VID)).items[0].paused, 'scrolled away, it pauses');
    check(!errors.length, `reduced motion: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Autoplay refused (e.g. a phone's power saving) ---------- */
  {
    // Like a browser that only plays after a tap (Playwright pages always count as activated, so
    // the test tracks taps itself).
    const refuse = () => {
      let tap = -1e9;
      addEventListener('pointerdown', () => { tap = performance.now(); }, true);
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { return performance.now() - tap < 1000 ? play.call(this) : Promise.reject(new DOMException('Autoplay refused', 'NotAllowedError')); };
    };
    const { ctx, page, errors } = await load({}, refuse);
    await show(page, VID);
    await page.waitForTimeout(1200);
    let v = await galleryAt(page, VID);
    check(v.items.every(x => x.paused && x.poster && x.button === 'flex'), 'autoplay refused: the cover frame shows with the play button');
    await page.locator('#cs-page .cs-gallery >> nth=' + VID).locator('.cs-play').nth(1).click();
    await page.waitForTimeout(900);
    v = await galleryAt(page, VID);
    check(!v.items[1].paused && v.items[1].button === 'none', 'a tap plays it');
    check(!errors.length, `autoplay refused: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }

  /* ---------- Phone ---------- */
  {
    const { ctx, page, errors } = await load({ ...devices['iPhone 13'] });
    const g = await galleryAt(page, 2);
    const widths = new Set(g.rows.flat().map(c => Math.round(c.w)));
    check(g.cols === 'column' && widths.size === 1 && g.rows.flat().every(c => Math.abs((c.w - 2) / (c.h - 2) - c.a) < .01), `phone: a mixed gallery stacks, full width, shapes kept (${[...widths]}px)`);
    const ps = await galleryAt(page, STORIES);
    check(ps.rows.flat().length === 3 && ps.rows.flat().every(c => Math.abs((c.w - 2) / (c.h - 2) - 9 / 16) < .01), `phone: the Stories stack as before, each full width at 9:16 (${ps.rows.flat()[0].w}×${ps.rows.flat()[0].h})`);
    await show(page, VID);
    await page.waitForTimeout(1500);
    const playing = (await galleryAt(page, VID)).items.filter(x => !x.paused).length;
    check(playing >= 1, `phone: the video on screen plays (${playing} of 2)`);
    for (const w of [390, 320]) {
      await page.setViewportSize({ width: w, height: 760 });
      await page.waitForTimeout(150);
      check(await page.evaluate(() => { const v = document.getElementById('case-view'); return v.scrollWidth <= v.clientWidth; }), `${w}px: no sideways scrolling`);
    }
    check(!errors.length, `phone: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
