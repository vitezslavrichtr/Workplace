#!/usr/bin/env node
// Renders the link-preview picture: assets/og-image/og-card.html → site/og-image.png (1200 × 630).
//
// The card uses the site's own fonts from Google Fonts (Inter, IBM Plex Sans and the blackletter
// Manufacturing Consent), so it needs an internet connection. It stops without writing anything
// if a font didn't load, so a stand-in font never ends up in the picture.
// To change the wording, edit the HTML, run this, and publish: the build gives the new picture a
// new address, so the apps fetch it afresh.
//
//   node tools/build-og-image.mjs              (CHROMIUM_PATH=/path/to/chrome to use another browser)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets/og-image/og-card.html');
const OUT = path.join(ROOT, 'site/og-image.png');
const W = 1200, H = 630;

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(SRC).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() => [
    ['196px "Manufacturing Consent"', 'Vítězslav Richtr'],
    ['500 30px Inter', 'Chill Design'],
    ['400 22px Inter', 'Graphic Design · Sports · Esports'],
    ['20px "IBM Plex Sans"', 'chilldesign.net'],
  ].filter(([font, text]) => ![...document.fonts].some(f => f.status === 'loaded' && font.includes(f.family.replace(/"/g, ''))) || !document.fonts.check(font, text)).map(([font]) => font));
  if (missing.length) throw new Error(`fonts did not load (${missing.join(', ')}): is the internet reachable? Nothing written.`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight);
  if (overflow) throw new Error('the card is larger than 1200 × 630: shorten the text. Nothing written.');
  await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: W, height: H } });
  console.log(`[og-image] ${path.relative(ROOT, OUT)}: ${W} × ${H}, ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
} finally {
  await browser.close();
}
