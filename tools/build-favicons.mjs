#!/usr/bin/env node
// Builds the raster favicons from the Chill Design star in site/favicon.svg (the logo itself is
// not changed):
//
//   site/favicon.ico             16, 32 and 48 px (browsers ask for /favicon.ico by themselves;
//                                Firefox uses it for the site in its address-bar suggestions)
//   site/favicon-16x16.png …     16, 32 and 48 px
//   site/apple-touch-icon.png    180 px (iPhone and iPad home screen, Safari)
//   site/icon-192.png, icon-512.png   for site.webmanifest (Android home screen)
//
// favicon.svg turns its star white in dark mode; a PNG can't, and a black star on a transparent
// background vanishes on dark browser menus. So the small icons are the black star on a white
// rounded square, and the touch and app icons the black star on white, like the site itself.
//
//   node tools/build-favicons.mjs        (CHROMIUM_PATH=/path/to/chrome to use another browser)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');
const svg = fs.readFileSync(path.join(SITE, 'favicon.svg'), 'utf8');
const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
const star = /<path[^>]*\sd="([^"]+)"/.exec(svg)?.[1];
if (!viewBox || !star) throw new Error('site/favicon.svg: could not find the star');
const [, , vw, vh] = viewBox.split(/\s+/).map(Number);

// tile: white rounded square (small icons) or full white square (touch / app icons).
// mark: the star's size as a share of the icon.
const ICONS = [
  ...[16, 32, 48].map(s => ({ file: `favicon-${s}x${s}.png`, size: s, tile: 'rounded', mark: 0.78 })),
  { file: 'apple-touch-icon.png', size: 180, tile: 'square', mark: 0.58 },
  { file: 'icon-192.png', size: 192, tile: 'square', mark: 0.58 },
  { file: 'icon-512.png', size: 512, tile: 'square', mark: 0.58 },
];

const markup = ({ size, tile, mark }) => {
  const m = size * mark, x = (size - m * (vw / Math.max(vw, vh))) / 2, y = (size - m * (vh / Math.max(vw, vh))) / 2;
  const r = tile === 'rounded' ? size * 0.22 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" rx="${r}" fill="#fff"/>` +
    `<svg x="${x}" y="${y}" width="${m * (vw / Math.max(vw, vh))}" height="${m * (vh / Math.max(vw, vh))}" viewBox="${viewBox}"><path fill="#000" d="${star}"/></svg></svg>`;
};

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const png = {};
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const icon of ICONS) {
    await page.setViewportSize({ width: icon.size, height: icon.size });
    await page.setContent(`<style>*{margin:0}html,body{background:transparent}svg{display:block}</style>${markup(icon)}`);
    png[icon.size] = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: icon.size, height: icon.size } });
    fs.writeFileSync(path.join(SITE, icon.file), png[icon.size]);
    console.log(`[favicons] site/${icon.file}  ${icon.size} × ${icon.size}`);
  }
} finally {
  await browser.close();
}

// favicon.ico: an icon file holding the 16, 32 and 48 px PNGs (supported by every current browser).
const sizes = [16, 32, 48];
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(png[s].length, e + 8); head.writeUInt32LE(offset, e + 12);
  offset += png[s].length;
});
fs.writeFileSync(path.join(SITE, 'favicon.ico'), Buffer.concat([head, ...sizes.map(s => png[s])]));
console.log('[favicons] site/favicon.ico  16, 32, 48');
