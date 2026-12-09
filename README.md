# chilldesign.net

Portfolio of Vítězslav Richtr: a static site on Cloudflare, with content managed in a Sanity
admin.

```
admin.chilldesign.net (studio/)       you add and edit work; originals are stored in Sanity
        │ Publish
        ▼  (Sanity webhook → Cloudflare Pages deploy hook)
scripts/build.mjs                     fetches published content, checks it, turns GIFs into
        │                             video loops, injects the content into site/index.html
        ▼
chilldesign.net (dist/)               static page on Cloudflare's CDN, no CMS calls at runtime
media.chilldesign.net (worker/)       images/videos: sized and converted by Sanity's image CDN,
                                      cached at Cloudflare's edge
```

- `SETUP.md`: one-time account setup (Sanity, Cloudflare, domain, Worker, webhook).
- `ADMIN-GUIDE.md`: how to add and edit work day to day.
- `DESIGN-SYSTEM.md`: the visual system and the performance rules (section 14).

## Pieces

| Path | What |
| --- | --- |
| `site/index.html` | The page. Reads the injected `#site-content` JSON; without it, it runs its placeholder demo (the claude.ai preview). |
| `shared/content.mjs` | CMS documents → site data (filters, projects, chips, Archive). Used by the build and by the admin's Preview tab. |
| `scripts/build.mjs` | `npm run build` → `dist/`. `--fixture <file>` builds from a local JSON export instead of Sanity. |
| `studio/` | The Sanity admin: content model (`schemas/`), menu (`structure.js`), Setup tool, tag Merge/Delete, Preview, tag "Used in". |
| `worker/media-proxy.js` | Cloudflare Worker for `media.chilldesign.net`. |
| `wrangler.jsonc`, `studio/wrangler.jsonc`, `worker/wrangler.jsonc` | How Cloudflare deploys the site (`chilldesign`), the admin (`chilldesign-admin`) and the image cache (`media-proxy`). |
| `fixtures/sample-content.json` | Sample content shaped like Sanity's output (every category, a case study with every block, GIF, video, Archive). |
| `.github/workflows/content-backup.yml` | Nightly backup of all published content into `backup/content.json`. |
| `assets/`, `tools/build-name-reel.py` | Name-reel photo originals and their web versions. |
| `tools/check-domains.mjs` | `npm run check:domains`: checks the live redirects to the one address, `https://chilldesign.net` (from `http://`, `www.`, both), paths and query strings kept, one hop, link preview tags, admin and media untouched. The redirect itself is a Cloudflare Redirect Rule (SETUP.md step 3.8). |
| `site/favicon.svg`, `tools/build-favicons.mjs` | The site icon: the Chill Design star (`favicon.svg`, white in dark mode) and the versions made from it by `node tools/build-favicons.mjs`: `favicon.ico` (16/32/48), `favicon-16x16/32x32/48x48.png`, `apple-touch-icon.png` (180) and `icon-192/512.png` for the `site.webmanifest` the build writes. The page links them with `?v=<hash>`, so a changed icon is fetched afresh. |
| `site/og-image.png`, `assets/og-image/og-card.html`, `tools/build-og-image.mjs` | The link-preview picture (1200 × 630 PNG) for X, Discord, iMessage, Facebook… and the card it is rendered from (`node tools/build-og-image.mjs` after editing the card). The build publishes it as `/social/og-image.<hash>.png` and writes the Open Graph and Twitter Card tags into the page's `<head>`. |

## Local builds

```sh
npm install
npm run build                                               # live content from Sanity (orlf0i45)
npm run build -- --demo                                     # placeholder demo
npm run build -- --fixture fixtures/sample-content.json     # sample content
cd studio && npm install && npm run dev                     # the admin on localhost:3333
```

## Design capture

`tools/extract-design.mjs` records the measurable design system of a live page. Run it with
`npm run extract -- <url> analysis`; results land in `analysis/`.
