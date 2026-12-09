#!/usr/bin/env node
// Checks the live domain setup of chilldesign.net: one canonical address, https://chilldesign.net.
//
//   http://chilldesign.net/…        → 301 → https://chilldesign.net/…
//   http://www.chilldesign.net/…    → 301 → https://chilldesign.net/…
//   https://www.chilldesign.net/…   → 301 → https://chilldesign.net/…
//   https://chilldesign.net/…       → 200, no redirect
//
// Paths and query strings must be kept, each redirect must be a single hop (no loops), the link
// preview tags (Open Graph, X card) must be the same as on the canonical page, and the admin and
// image-cache subdomains must not be redirected. The redirect itself is a Cloudflare Redirect Rule
// (see SETUP.md, "One address"), not part of the site's code.
//
//   npm run check:domains        (exit code 1 if anything is off)
//
// Behind a proxy, Node's fetch needs NODE_USE_ENV_PROXY=1 (Node ≥ 22.21).
const SITE = 'https://chilldesign.net';
const HOSTS = ['http://chilldesign.net', 'http://www.chilldesign.net', 'https://www.chilldesign.net'];
// An existing page with a query, an existing image with a query, and a path that doesn't exist.
const PATHS = ['/', '/?v=2&utm_source=x', '/favicon.ico?v=1', '/x/y?a=1&b=2'];

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '  ok  ' : '  FAIL', msg); if (!ok) fails++; };
const get = (url, opts = {}) => fetch(url, { redirect: 'manual', headers: { 'user-agent': 'Twitterbot/1.0' }, ...opts });

// Follows redirects by hand (at most 5) and returns every hop.
async function trace(url) {
  const hops = [];
  for (let i = 0; i < 6; i++) {
    let res;
    try { res = await get(url); } catch (e) { hops.push({ url, error: e.cause?.code || e.message }); return hops; }
    const location = res.headers.get('location');
    hops.push({ url, status: res.status, location: location && new URL(location, url).href, type: res.headers.get('content-type') });
    if (!location || res.status < 300 || res.status > 399) return hops;
    url = new URL(location, url).href;
  }
  hops.push({ url, error: 'more than 5 redirects (loop?)' });
  return hops;
}

const previewTags = html => {
  const head = html.slice(0, html.indexOf('</head>'));
  return [...head.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)">|<link rel="canonical" href="([^"]+)">/g)]
    .map(m => (m[3] ? `canonical=${m[3]}` : `${m[1]}=${m[2]}`)).join('\n');
};

console.log('\nThe canonical address');
const canonical = await trace(`${SITE}/`);
check(canonical.length === 1 && canonical[0].status === 200, `${SITE}/ → ${canonical[0].status ?? canonical[0].error}, no redirect`);
const reference = previewTags(await (await get(`${SITE}/`)).text());
check(/twitter:card=summary_large_image/.test(reference) && reference.includes(`og:url=${SITE}/`) && reference.includes(`canonical=${SITE}/`) &&
  new RegExp(`twitter:image=${SITE}/social/og-image\\.[0-9a-f]{10}\\.png`).test(reference), 'link preview tags: large X card, og:url and canonical = https://chilldesign.net/');

for (const host of HOSTS) {
  console.log(`\n${host}`);
  for (const p of PATHS) {
    const hops = await trace(host + p);
    const want = SITE + p;
    const last = hops[hops.length - 1];
    const path = hops.map(h => h.error ? `✗ ${h.error}` : `${h.status}`).join(' → ');
    check(hops[0].status === 301 && hops[0].location === want, `${host + p} → ${hops[0].status ?? hops[0].error} ${hops[0].location ?? ''}`.trim());
    check(hops.length === 2 && last.url === want && !last.error && (last.status === 200 || (p.startsWith('/x/') && last.status === 404)),
      `  one hop, ends at ${want} (${path})`);
  }
  const hops = await trace(`${host}/`);
  if (hops[hops.length - 1].url === `${SITE}/` && !hops[hops.length - 1].error) {
    const html = await (await fetch(`${host}/`, { headers: { 'user-agent': 'Twitterbot/1.0' } })).text();
    check(previewTags(html) === reference, '  link preview tags after the redirect are the canonical ones');
  }
}

console.log('\nOther services (must not be redirected to chilldesign.net)');
for (const [url, what] of [['https://admin.chilldesign.net/', 'admin (Sanity Studio)'], ['https://media.chilldesign.net/', 'image cache (media-proxy)']]) {
  const hops = await trace(url);
  const first = hops[0];
  check(!first.error && !(first.location || '').startsWith(SITE), `${what}: ${url} → ${first.status ?? first.error}${first.location ? ` ${first.location}` : ''}`);
}

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
