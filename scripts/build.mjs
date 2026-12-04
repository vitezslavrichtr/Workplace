#!/usr/bin/env node
// Builds the public site into dist/. Cloudflare Pages runs this on every Publish in the admin.
//
//   1. fetch every published document from Sanity (or --fixture <file> for local tests)
//   2. check it: anything broken (a project without images, an empty image slot, a missing
//      file) stops the build, so the previous site stays live and Cloudflare emails you
//   3. GIFs → looping MP4 + poster, videos → size + poster (once each; needs SANITY_WRITE_TOKEN)
//   4. inject the content into the page and write dist/
//
// With --demo, or while the admin has no projects and no Archive items yet, it builds the page
// with its placeholder demo.
//
// Environment (set once in Cloudflare Pages → Settings → Variables):
//   SANITY_PROJECT_ID   default orlf0i45 (the chilldesign Sanity project)
//   SANITY_DATASET      default "production"
//   SANITY_WRITE_TOKEN  secret; lets the build convert GIFs and read video sizes
//   MEDIA_HOST          default https://media.chilldesign.net  (the image cache Worker)
//   ADMIN_ORIGIN        default https://admin.chilldesign.net  (allowed to show Preview)
//   SITE_URL            default https://chilldesign.net
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { normalize, derivedId, parseImageRef, parseFileRef, videoDisplaySize } from '../shared/content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const OUT = path.resolve(ROOT, arg('--out') || 'dist');
const FIXTURE = arg('--fixture');
const DEMO = args.includes('--demo');
const env = process.env;
const PID = DEMO ? '' : env.SANITY_PROJECT_ID || 'orlf0i45', DS = env.SANITY_DATASET || 'production';
const API = '2025-02-19';
const TOKEN = env.SANITY_WRITE_TOKEN;
const MEDIA_HOST = (env.MEDIA_HOST || 'https://media.chilldesign.net').replace(/\/$/, '');
const ADMIN_ORIGIN = (env.ADMIN_ORIGIN || 'https://admin.chilldesign.net').replace(/\/$/, '');
const SITE_URL = (env.SITE_URL || 'https://chilldesign.net').replace(/\/$/, '');
const log = (...a) => console.log('[build]', ...a);

const TYPES = ['project', 'category', 'subcategory', 'archive', 'derivedMedia'];
const QUERY = `*[_type in $types && !(_id in path("drafts.**"))]`;

async function query(q, params = {}) {
  const url = new URL(`https://${PID}.api.sanity.io/v${API}/data/query/${DS}`);
  url.searchParams.set('query', q);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(`$${k}`, JSON.stringify(v));
  const res = await fetch(url, { headers: TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {} });
  if (!res.ok) throw new Error(`Sanity query failed (${res.status}): ${await res.text()}`);
  return (await res.json()).result;
}

async function loadDocs() {
  if (FIXTURE) return { docs: JSON.parse(await fs.readFile(path.resolve(ROOT, FIXTURE), 'utf8')), media: { host: MEDIA_HOST, projectId: PID || 'fixture', dataset: DS } };
  if (!PID) return null;
  const docs = await query(QUERY, { types: TYPES });
  return { docs, media: { host: MEDIA_HOST, projectId: PID, dataset: DS } };
}

// Every asset a published document points at, so a missing file stops the build.
function assetRefs(docs) {
  const refs = new Set();
  const walk = v => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      if (v.asset?._ref) refs.add(v.asset._ref);
      Object.values(v).forEach(walk);
    }
  };
  docs.filter(d => d._type !== 'derivedMedia').forEach(walk);
  return [...refs];
}

// ---- GIF → MP4 and video size/poster, done once per file and remembered in Sanity
const run = promisify(execFile);
async function ffmpegPath() {
  try { return (await import('ffmpeg-static')).default; } catch { return null; }
}
const cdnURL = ref => {
  const img = parseImageRef(ref), f = parseFileRef(ref);
  return img ? `https://cdn.sanity.io/images/${PID}/${DS}/${img.i}-${img.w}x${img.h}.${img.x}` : `https://cdn.sanity.io/files/${PID}/${DS}/${f.v}.${f.x}`;
};
async function upload(kind, filePath, filename, type) {
  const res = await fetch(`https://${PID}.api.sanity.io/v${API}/assets/${kind}/${DS}?filename=${encodeURIComponent(filename)}`, {
    method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': type }, body: await fs.readFile(filePath),
  });
  if (!res.ok) throw new Error(`upload failed (${res.status}): ${await res.text()}`);
  return (await res.json()).document._id;
}
async function mutate(mutations) {
  const res = await fetch(`https://${PID}.api.sanity.io/v${API}/data/mutate/${DS}`, {
    method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mutations }),
  });
  if (!res.ok) throw new Error(`save failed (${res.status}): ${await res.text()}`);
}
async function processMedia(pending) {
  if (!pending.length) return [];
  if (FIXTURE || !TOKEN) { log(`${pending.length} GIF/video file(s) not processed yet (no SANITY_WRITE_TOKEN); GIFs play as GIFs, videos show as 16:9 until then.`); return []; }
  const ffmpeg = await ffmpegPath();
  if (!ffmpeg) { log('ffmpeg is not available; GIF/video processing skipped.'); return []; }
  const made = [];
  for (const ref of pending) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'media-'));
    try {
      const isGif = /-gif$/.test(ref);
      const src = path.join(dir, isGif ? 'in.gif' : `in.${parseFileRef(ref)?.x || 'mp4'}`);
      const res = await fetch(cdnURL(ref));
      if (!res.ok) throw new Error(`download failed (${res.status})`);
      await fs.writeFile(src, Buffer.from(await res.arrayBuffer()));
      const poster = path.join(dir, 'poster.png');
      await run(ffmpeg, ['-y', '-i', src, '-frames:v', '1', poster]);
      const doc = { _id: derivedId(ref), _type: 'derivedMedia', source: ref };
      if (isGif) {
        const mp4 = path.join(dir, 'loop.mp4');
        // High quality (crf 18), web-streamable, even dimensions for H.264.
        await run(ffmpeg, ['-y', '-i', src, '-movflags', '+faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-an', mp4]);
        doc.video = { _type: 'file', asset: { _type: 'reference', _ref: await upload('files', mp4, 'loop.mp4', 'video/mp4') } };
        const img = parseImageRef(ref); doc.width = img.w; doc.height = img.h;
      } else {
        const probe = await run(ffmpeg, ['-i', src]).catch(e => e); // ffmpeg prints stream info to stderr and exits 1
        const size = videoDisplaySize(probe.stderr); // turned the way it's watched (phone portrait clips)
        if (size) { doc.width = size.w; doc.height = size.h; }
      }
      doc.poster = { _type: 'image', asset: { _type: 'reference', _ref: await upload('images', poster, 'poster.png', 'image/png') } };
      await mutate([{ createOrReplace: doc }]);
      made.push(doc);
      log(`processed ${ref}`);
    } catch (e) {
      log(`could not process ${ref}: ${e.message} (it stays usable; retried on the next publish)`);
    } finally { await fs.rm(dir, { recursive: true, force: true }); }
  }
  return made;
}

// ---- page
// The browser tab title (and og:title); the icons are below.
const TITLE = 'Chill Design';
const DESCRIPTION = 'Vítězslav Richtr — Czech graphic designer for sports, esports, digital media and YouTube thumbnails.';

// ---- link previews (X, Discord, iMessage, Facebook, LinkedIn, Slack, WhatsApp …)
// The picture shown when chilldesign.net is shared: site/og-image.png, 1200 × 630 px, rendered by
// tools/build-og-image.mjs from assets/og-image/og-card.html. It is published as
// /social/og-image.<hash>.png: a changed picture gets a new address, so every platform fetches it
// afresh instead of showing its cached old copy.
// Without the file the site still publishes, with text-only previews.
const OG_IMAGE = { src: path.join(ROOT, 'site/og-image.png'), dir: 'social', alt: 'Vítězslav Richtr in blackletter, with the Chill Design star. Graphic Design · Sports · Esports. chilldesign.net' };
const X_ACCOUNT = '@chillldesign';

async function socialImage() {
  let buf;
  try { buf = await fs.readFile(OG_IMAGE.src); } catch (e) { log('note: site/og-image.png is missing: shared links show no preview image'); return null; }
  const png = buf.length > 24 && buf.toString('latin1', 1, 4) === 'PNG';
  const w = png ? buf.readUInt32BE(16) : 0, h = png ? buf.readUInt32BE(20) : 0;
  if (!png) { log('note: site/og-image.png is not a PNG: shared links show no preview image'); return null; }
  if (w !== 1200 || h !== 630) log(`note: site/og-image.png is ${w} × ${h}; link previews expect 1200 × 630`);
  const hash = createHash('sha256').update(buf).digest('hex').slice(0, 10);
  const file = `${OG_IMAGE.dir}/og-image.${hash}.png`;
  return { buf, file, url: `${SITE_URL}/${file}`, w, h, alt: OG_IMAGE.alt };
}

// ---- favicons
// The Chill Design star: site/favicon.svg (black, white in dark mode) and the PNG/ICO versions
// tools/build-favicons.mjs makes from it. They keep their usual root addresses, because browsers
// ask for /favicon.ico and /apple-touch-icon.png by name (Firefox uses /favicon.ico for the site in
// its address-bar suggestions). The page links them with ?v=<content hash>: a changed icon gets a
// new address, so browsers fetch it afresh instead of keeping a cached old one.
// favicon-16x16/32x32/48x48.png are published for tools that ask for them but not linked: the same
// sizes are inside favicon.ico, and an extra PNG link would win over the dark-mode-aware SVG.
const FAVICONS = ['favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
const contentHash = buf => createHash('sha256').update(buf).digest('hex').slice(0, 10);

async function favicons() {
  const icons = {};
  for (const f of FAVICONS) {
    const buf = await fs.readFile(path.join(ROOT, 'site', f));
    icons[f] = { buf, href: `/${f}?v=${contentHash(buf)}` };
  }
  // Android "Add to Home screen" and other app launchers. display: browser keeps today's behaviour
  // (the site opens in the browser).
  const manifest = Buffer.from(JSON.stringify({
    name: TITLE, short_name: TITLE,
    icons: [192, 512].map(s => ({ src: icons[`icon-${s}.png`].href, sizes: `${s}x${s}`, type: 'image/png' })),
    background_color: '#ffffff', theme_color: '#ffffff', display: 'browser',
  }, null, 2) + '\n');
  icons['site.webmanifest'] = { buf: manifest, href: `/site.webmanifest?v=${contentHash(manifest)}` };
  return icons;
}

const iconTags = icons => [
  `<link rel="icon" href="${icons['favicon.ico'].href}" sizes="32x32">`,
  `<link rel="icon" href="${icons['favicon.svg'].href}" type="image/svg+xml">`,
  `<link rel="apple-touch-icon" href="${icons['apple-touch-icon.png'].href}">`,
  `<link rel="manifest" href="${icons['site.webmanifest'].href}">`,
].join('\n');

const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Everything a link preview reads, written into the page itself (crawlers don't run JavaScript).
function socialTags({ notFound, og }) {
  const t = attr(TITLE), d = attr(DESCRIPTION);
  return [
    `<meta property="og:site_name" content="${t}">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:type" content="website">`,
    ...(notFound ? [] : [`<meta property="og:url" content="${SITE_URL}/">`]),
    ...(og ? [
      `<meta property="og:image" content="${og.url}">`,
      `<meta property="og:image:type" content="image/png">`,
      `<meta property="og:image:width" content="${og.w}">`,
      `<meta property="og:image:height" content="${og.h}">`,
      `<meta property="og:image:alt" content="${attr(og.alt)}">`,
    ] : []),
    `<meta name="twitter:card" content="${og ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:site" content="${X_ACCOUNT}">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    ...(og ? [`<meta name="twitter:image" content="${og.url}">`, `<meta name="twitter:image:alt" content="${attr(og.alt)}">`] : []),
  ].join('\n');
}

// notFound: the same page served for unknown paths (dist/404.html). It opens on its Not found
// view; <base href="/"> keeps its images and links working at any depth (/a/b/c), and its nav
// links lead back to the real pages (/#design …).
async function page(content, { notFound = false, og = null, icons } = {}) {
  const src = await fs.readFile(path.join(ROOT, 'site/index.html'), 'utf8');
  // site/index.html is written as an artifact body: <title>, font links and <style>, then the
  // markup. Split it into a real <head> and <body>.
  const cut = src.indexOf('</style>') + '</style>'.length;
  const head = src.slice(0, cut).replace(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`), body = src.slice(cut);
  const data = content ? `\n<script type="application/json" id="site-content">${JSON.stringify(content).replace(/</g, '\\u003c')}</script>` : '';
  return `<!doctype html>
<html lang="en"${notFound ? ' data-not-found' : ''}>
<head>
<meta charset="utf-8">
${notFound ? '<base href="/">\n<meta name="robots" content="noindex">\n' : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
${iconTags(icons)}
<meta name="description" content="${attr(DESCRIPTION)}">
${socialTags({ notFound, og })}
${notFound ? '' : `<link rel="canonical" href="${SITE_URL}/">\n`}${content ? `<link rel="preconnect" href="${MEDIA_HOST}" crossorigin>\n` : ''}${notFound ? head.replace(/<title>[^<]*<\/title>/, `<title>Page not found — ${TITLE}</title>`) : head}
</head>
<body>${data}${body}
</body>
</html>
`;
}

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const e of await fs.readdir(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) await copyDir(a, b); else await fs.copyFile(a, b);
  }
}

const HEADERS = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: frame-ancestors 'self' ${ADMIN_ORIGIN} https://*.sanity.studio http://localhost:3333
/
  Cache-Control: public, max-age=0, must-revalidate
/index.html
  Cache-Control: public, max-age=0, must-revalidate
/img/*
  Cache-Control: public, max-age=86400
/social/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *
`;

async function main() {
  const loaded = await loadDocs();
  let content = null;
  if (loaded) {
    let { docs } = loaded;
    // Every referenced file must exist.
    if (!FIXTURE) {
      const refs = assetRefs(docs);
      const found = new Set(refs.length ? await query('*[_id in $ids]._id', { ids: refs }) : []);
      const missing = refs.filter(r => !found.has(r));
      if (missing.length) fail([`${missing.length} file(s) used by your content are missing: ${missing.slice(0, 5).join(', ')}`]);
    }
    let result = normalize(docs, { media: loaded.media, adminOrigins: [ADMIN_ORIGIN] });
    if (result.pending.length) {
      const made = await processMedia(result.pending);
      if (made.length) result = normalize([...docs, ...made], { media: loaded.media, adminOrigins: [ADMIN_ORIGIN] });
    }
    result.warnings.forEach(w => log('note:', w));
    if (result.errors.length) fail(result.errors);
    content = result.content;
    log(`${content.projects.length} projects, ${content.categories.length} categories, ${content.archive.length} archive items`);
    if (!content.projects.length && !content.archive.length) { content = null; log('nothing published yet: building the placeholder demo'); }
  } else log('--demo: building the placeholder demo');

  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(OUT, { recursive: true });
  const og = await socialImage();
  if (og) { await fs.mkdir(path.join(OUT, OG_IMAGE.dir), { recursive: true }); await fs.writeFile(path.join(OUT, og.file), og.buf); }
  const icons = await favicons();
  for (const [f, { buf }] of Object.entries(icons)) await fs.writeFile(path.join(OUT, f), buf);
  await fs.writeFile(path.join(OUT, 'index.html'), await page(content, { og, icons }));
  await fs.writeFile(path.join(OUT, '404.html'), await page(content, { notFound: true, og, icons }));
  await copyDir(path.join(ROOT, 'site/img'), path.join(OUT, 'img'));
  await fs.writeFile(path.join(OUT, '_headers'), HEADERS);
  await fs.writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n`);
  log('done →', path.relative(ROOT, OUT));
}

function fail(errors) {
  console.error('\n[build] Publishing stopped. The live site is unchanged. Please fix:\n' + errors.map(e => `  • ${e}`).join('\n') + '\n');
  process.exit(1);
}

main().catch(e => { console.error('[build] failed:', e.message); process.exit(1); });
