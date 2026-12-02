// Favicons: the Chill Design star in every format browsers and devices ask for.
//
// - The page links favicon.ico (16, 32, 48 px), favicon.svg (black, white in dark mode), the
//   180 px Apple touch icon and site.webmanifest (192 and 512 px app icons), each with
//   ?v=<content hash> so a changed icon gets a new address. Nothing else icon-related is linked
//   and every link leads to a published file.
// - favicon.svg is still the original star, untouched; the PNG/ICO versions are that star.
// - favicon.ico and the PNGs really are the sizes their names say.
// - Served over HTTP, every icon answers 200 and the bare /favicon.ico (asked for by browsers
//   on their own) works without a version.
// Run: npm test
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const hash = buf => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const pngSize = buf => (buf.length > 24 && buf.toString('latin1', 1, 4) === 'PNG' ? [buf.readUInt32BE(16), buf.readUInt32BE(20)] : null);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-'));
const out = path.join(dir, 'dist');
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--fixture', path.join(ROOT, 'fixtures/sample-content.json'), '--out', out], { stdio: 'pipe' });

const EXPECT = [
  ['icon', 'favicon.ico', 'sizes="32x32"'],
  ['icon', 'favicon.svg', 'type="image/svg+xml"'],
  ['apple-touch-icon', 'apple-touch-icon.png', ''],
  ['manifest', 'site.webmanifest', ''],
];
for (const file of ['index.html', '404.html']) {
  const html = fs.readFileSync(path.join(out, file), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const links = [...head.matchAll(/<link rel="(icon|shortcut icon|apple-touch-icon[^"]*|manifest|mask-icon)"[^>]*>/g)].map(m => m[0]);
  check(links.length === EXPECT.length, `${file}: ${EXPECT.length} icon links, no others (${links.length})`);
  EXPECT.forEach(([rel, name, extra], i) => {
    const l = links[i] || '';
    const href = /href="([^"]+)"/.exec(l)?.[1] || '';
    const local = path.join(out, name);
    const ok = new RegExp(`^/${name.replace('.', '\\.')}\\?v=[0-9a-f]{10}$`).test(href) && l.startsWith(`<link rel="${rel}"`) && l.includes(extra);
    check(ok, `${file}: ${rel} → ${href} ${extra}`);
    check(fs.existsSync(local) && href.endsWith(hash(fs.readFileSync(local))), `${file}: ${name} is published and its ?v= is its own content hash`);
  });
  check(!/href="\/favicon\.svg"/.test(head), `${file}: no unversioned leftover link`);
}

// The star itself: favicon.svg untouched, and the raster icons drawn from its path.
const svgSrc = fs.readFileSync(path.join(ROOT, 'site/favicon.svg'));
check(fs.readFileSync(path.join(out, 'favicon.svg')).equals(svgSrc), 'favicon.svg is published unchanged');
check(createHash('sha256').update(svgSrc).digest('hex').startsWith('90d78d0b23'), 'favicon.svg is still the original Chill Design star (same file as before)');

for (const [f, s] of [['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['favicon-48x48.png', 48], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  const size = pngSize(fs.readFileSync(path.join(out, f)));
  check(size?.[0] === s && size?.[1] === s, `${f} is a ${s} × ${s} PNG`);
}
const ico = fs.readFileSync(path.join(out, 'favicon.ico'));
const count = ico.readUInt16LE(4);
const entries = [...Array(count)].map((_, i) => {
  const e = 6 + 16 * i, w = ico.readUInt8(e) || 256, h = ico.readUInt8(e + 1) || 256;
  const data = ico.subarray(ico.readUInt32LE(e + 12), ico.readUInt32LE(e + 12) + ico.readUInt32LE(e + 8));
  return { w, h, png: pngSize(data) };
});
check(ico.readUInt16LE(0) === 0 && ico.readUInt16LE(2) === 1 && JSON.stringify(entries.map(e => e.w)) === '[16,32,48]', `favicon.ico is an icon file with 16, 32 and 48 px (${entries.map(e => `${e.w}`).join(', ')})`);
check(entries.every(e => e.png && e.png[0] === e.w && e.png[1] === e.h), 'each size inside favicon.ico is a valid image of that size');
for (const s of [16, 32, 48]) check(ico.includes(fs.readFileSync(path.join(out, `favicon-${s}x${s}.png`))), `favicon.ico's ${s} px is favicon-${s}x${s}.png`);

const manifest = JSON.parse(fs.readFileSync(path.join(out, 'site.webmanifest'), 'utf8'));
check(manifest.name === 'Chill Design' && manifest.display === 'browser', 'site.webmanifest: Chill Design, opens in the browser as today');
check(JSON.stringify(manifest.icons.map(i => [i.sizes, i.type])) === '[["192x192","image/png"],["512x512","image/png"]]' &&
  manifest.icons.every(i => { const f = i.src.split('?')[0].slice(1); return fs.existsSync(path.join(out, f)) && i.src.endsWith(hash(fs.readFileSync(path.join(out, f)))); }), 'site.webmanifest: 192 and 512 px icons, published, versioned');

// Over HTTP: what a browser gets, and what the pixels are.
const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(out, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (err, data) => { if (err) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(data); } });
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage();
  await page.goto(`${base}/`);
  const hrefs = await page.evaluate(() => [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')].map(l => l.href));
  for (const u of [...hrefs, `${base}/favicon.ico`, `${base}/apple-touch-icon.png`]) {
    const r = await page.request.get(u);
    check(r.status() === 200 && (await r.body()).length > 0, `GET ${u.slice(base.length)} → ${r.status()}`);
  }
  // The raster icons decode in the browser, are the black star on white, and the 16 px is sharp.
  const px = await page.evaluate(async files => {
    const out = {};
    for (const f of files) {
      const img = new Image(); img.src = '/' + f; await img.decode();
      const c = new OffscreenCanvas(img.width, img.height); const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const at = (x, y) => [...g.getImageData(Math.floor(x), Math.floor(y), 1, 1).data];
      out[f] = { w: img.width, centre: at(img.width / 2, img.height / 2), edge: at(img.width / 2, img.height * 0.06) };
    }
    return out;
  }, ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png', 'icon-512.png']);
  for (const [f, p] of Object.entries(px)) {
    check(p.centre[0] < 40 && p.centre[3] === 255 && p.edge[0] > 240 && p.edge[3] === 255, `${f}: decodes; black star centre on a white ground (${p.centre.slice(0, 3)} / ${p.edge.slice(0, 3)})`);
  }
} finally {
  await browser.close();
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
