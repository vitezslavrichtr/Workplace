// Link previews: what X, Discord, iMessage, Facebook, LinkedIn, Slack and WhatsApp show when
// chilldesign.net is shared.
//
// - Every tag a preview reads (Open Graph and Twitter Card) is written into the page the server
//   sends, inside <head>, before any script: crawlers don't run JavaScript.
// - The picture is a 1200 × 630 PNG at an absolute https address on chilldesign.net, published
//   under a name that carries its content hash (a changed picture gets a new address, so cached
//   previews refresh), and the file the tags point to is really in the published site.
// - X shows the large card (summary_large_image) and its texts match the Open Graph ones.
// - The visible page is untouched: everything after </head> is the same as before.
// Run: npm test
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://chilldesign.net';
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const env = { ...process.env, SITE_URL: SITE };
delete env.SANITY_WRITE_TOKEN;
try {
  for (const [name, args] of [['demo', ['--demo']], ['published content', ['--fixture', path.join(ROOT, 'fixtures/sample-content.json')]]]) {
    const out = path.join(dir, name.replace(/\W/g, '-'));
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), ...args, '--out', out], { env, stdio: 'pipe' });
    console.log(`\n${name}`);

    for (const file of ['index.html', '404.html']) {
      const html = fs.readFileSync(path.join(out, file), 'utf8');
      const head = html.slice(0, html.indexOf('</head>'));
      const beforeScripts = head.split('<script')[0];
      const tags = {};
      for (const m of beforeScripts.matchAll(/<meta (property|name)="([^"]+)" content="([^"]*)">/g)) (tags[m[2]] ??= []).push(m[3]);
      const one = k => (tags[k]?.length === 1 ? tags[k][0] : undefined);
      const what = `${file}:`;

      const need = ['og:title', 'og:description', 'og:image', 'og:type', 'og:site_name', 'og:image:width', 'og:image:height', 'og:image:type', 'og:image:alt',
        'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt', 'twitter:site'];
      const missing = need.filter(k => one(k) === undefined);
      check(!missing.length, `${what} every preview tag is in the page's <head>, once, before any script ${missing.length ? `(missing or doubled: ${missing.join(', ')})` : ''}`);
      check(file === '404.html' ? one('og:url') === undefined : one('og:url') === `${SITE}/`, `${what} og:url ${file === '404.html' ? 'left out on the not-found page' : `is ${SITE}/`}`);
      check(one('og:type') === 'website', `${what} og:type is website`);
      check(one('og:title') === 'Chill Design' && one('og:site_name') === 'Chill Design', `${what} title and site name: Chill Design`);
      check(one('og:description') === one('twitter:description') && one('og:description') === html.match(/<meta name="description" content="([^"]*)">/)?.[1], `${what} one description for search, Open Graph and X`);
      check(one('twitter:card') === 'summary_large_image', `${what} X shows the large image card`);
      check(one('twitter:title') === one('og:title') && one('twitter:image') === one('og:image') && one('twitter:image:alt') === one('og:image:alt'), `${what} X's title, image and alt text match Open Graph`);
      check(one('twitter:site') === '@chillldesign', `${what} the card names the X account @chillldesign`);

      const img = one('og:image') || '';
      check(new RegExp(`^${SITE}/social/og-image\\.[0-9a-f]{10}\\.png$`).test(img), `${what} the image address is absolute https on chilldesign.net, with a content hash (${img})`);
      const local = path.join(out, img.slice(SITE.length + 1));
      const buf = img && fs.existsSync(local) && fs.statSync(local).isFile() ? fs.readFileSync(local) : null;
      check(!!buf, `${what} the image the tags point to is in the published site`);
      if (buf) {
        const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
        check(buf.toString('latin1', 1, 4) === 'PNG' && w === 1200 && h === 630, `${what} it is a 1200 × 630 PNG (${w} × ${h})`);
        check(one('og:image:width') === String(w) && one('og:image:height') === String(h) && one('og:image:type') === 'image/png', `${what} its declared size and type are its real ones`);
        check(buf.length < 1024 * 1024, `${what} it is light enough for every platform (${Math.round(buf.length / 1024)} KB, under 1 MB)`);
        check(img.includes(createHash('sha256').update(buf).digest('hex').slice(0, 10)), `${what} the hash in its name is the picture's own (a new picture gets a new address)`);
        check(buf.equals(fs.readFileSync(path.join(ROOT, 'site/og-image.png'))), `${what} it is site/og-image.png, unchanged`);
      }
      check((one('og:image:alt') || '').length > 20, `${what} the image has alt text`);

      // The visible page: everything after </head> is the source page's markup, as before.
      const src = fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8');
      const srcBody = src.slice(src.indexOf('</style>') + '</style>'.length);
      check(html.includes(srcBody), `${what} the page's markup and styles are unchanged`);
    }

    const headers = fs.readFileSync(path.join(out, '_headers'), 'utf8');
    check(/\n\/social\/\*\n {2}Cache-Control: public, max-age=31536000, immutable\n/.test(headers), 'the image is cached for a year (its address changes when it changes)');
    check(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8').includes('Allow: /'), 'robots.txt lets the preview crawlers in');
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
