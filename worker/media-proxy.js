// media.chilldesign.net — serves your portfolio images and videos from Cloudflare's cache.
//
// The site asks for e.g. /images/<project>/<dataset>/<file>?w=960&auto=format&q=80. The first
// time a size is needed, this Worker fetches it from Sanity's image CDN (which cuts it from your
// original) and stores it at the edge; every later visitor gets the cached copy. That keeps
// visitor traffic off Sanity's free-plan bandwidth and makes image URLs your own domain.
//
// Settings (Cloudflare → Workers → media-proxy → Settings → Variables):
//   SANITY_PROJECT_ID  your Sanity project id (only that project's files are served)
const YEAR = 31536000;

export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const url = new URL(request.url);
    const m = /^\/(images|files)\/([a-z0-9]+)\/([a-z0-9_-]+)\/[A-Za-z0-9._-]+$/.exec(url.pathname);
    if (!m || (env.SANITY_PROJECT_ID && m[2] !== env.SANITY_PROJECT_ID)) return new Response('Not found', { status: 404 });
    const upstream = new URL(`https://cdn.sanity.io${url.pathname}${url.search}`);

    // Videos: stream through Cloudflare's cache (supports seeking / range requests).
    if (m[1] === 'files') {
      const res = await fetch(upstream, { headers: { Range: request.headers.get('Range') || '' }, cf: { cacheEverything: true, cacheTtl: YEAR } });
      const out = new Response(res.body, res);
      out.headers.set('Cache-Control', `public, max-age=${YEAR}, immutable`);
      out.headers.set('Access-Control-Allow-Origin', '*');
      return out;
    }

    // Images: with auto=format the answer depends on the browser (AVIF, WebP or the original),
    // so the format is part of the cache key — a browser never gets a format it can't show.
    const accept = request.headers.get('Accept') || '';
    const auto = url.searchParams.get('auto') === 'format';
    const fmt = !auto ? 'x' : accept.includes('image/avif') ? 'avif' : accept.includes('image/webp') ? 'webp' : 'orig';
    const key = new Request(`${url.origin}${url.pathname}${url.search}${url.search ? '&' : '?'}__f=${fmt}`, { method: 'GET' });
    const cache = caches.default;
    let res = await cache.match(key);
    if (!res) {
      const headers = auto ? { Accept: fmt === 'avif' ? 'image/avif,image/webp,*/*' : fmt === 'webp' ? 'image/webp,*/*' : 'image/*' } : {};
      const up = await fetch(upstream, { headers });
      res = new Response(up.body, up);
      res.headers.set('Cache-Control', `public, max-age=${YEAR}, immutable`);
      res.headers.set('Access-Control-Allow-Origin', '*');
      if (auto) res.headers.set('Vary', 'Accept');
      res.headers.delete('Set-Cookie');
      if (up.ok) ctx.waitUntil(cache.put(key, res.clone()));
    }
    return request.method === 'HEAD' ? new Response(null, res) : res;
  },
};
