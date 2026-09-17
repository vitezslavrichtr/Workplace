# Vítězslav Richtr — Portfolio

Portfolio of Vítězslav Richtr, graphic designer (esports, sports, branding).

The site is set like a printed annual: a fixed folio rail down the left edge,
a visible column system, a real baseline module, two paper stocks, one ink and
one spot colour. The work is the only loud thing on the page.

**Design system:** [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) — binding.
Every colour, size, easing and column span is decided there.
**Content plan:** [`docs/CONTENT-PLAN.md`](docs/CONTENT-PLAN.md).

---

## Running it

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run content:check` | Lists unconfirmed content and fails on missing images |
| `npm run assets` | Draws placeholder artwork for images that do not exist yet |
| `npm run audit` | Drives the real pages in Chromium and reports front-end defects |
| `npm run export` | Builds the site as plain static files in `out/`, for any static host |

`npm run audit` needs the dev server running in another terminal.

---

## Adding or editing a project

Everything lives in **`src/content/projects.ts`**. Add one object to the array
and the route, the index, prev/next navigation, the sitemap and the metadata all
follow. No page or layout work.

```ts
{
  slug: 'new-project',
  title: 'Project Title',
  client: 'Client',
  year: '2026',                    // omit if not confirmed
  role: ['Graphic Designer'],
  categories: ['Esports', 'Branding'],
  summary: 'One or two sentences.',
  featured: true,                  // shows on the homepage
  layout: 'standard',
  scale: 2,                        // 1–3: title width and index row height
  order: 8,                        // authored position, not chronological
  cover: { src: '/images/work/new-project/01-cover.webp', alt: '…', ratio: '3:2', role: 'cover' },
  blocks: [ /* text, heading, image, imagePair, imageGrid, list, specs, note */ ],
  todo: ['Anything still to confirm'],
}
```

### Two content rules

1. **Nothing is invented.** A field with no confirmed value is *omitted* — it is
   never a dash, never "TBD", never a plausible guess. The spec table shrinks
   honestly. Anything still to be confirmed goes in `todo` and is printed by
   `npm run content:check`.
2. **A `Fillable` is different from an omission.** Where *you* have to supply
   something (a social handle, your tools list) the site prints a ruled blank,
   like a blank on a form, so the gap reads as a slot rather than a bug.

Run `npm run content:check` to see what is still open.

---

## Images

Every image points at a fixed path under `public/images/work/<slug>/`.

There is no real portfolio artwork in this repository yet, so `npm run assets`
**draws it**: eleven plate archetypes — tournament key art, matchday posters,
broadcast overlays, identity sheets, apparel flats, extruded 3D type, social
sets, process spreads — composed as HTML and rasterised through headless
Chromium, which gives real variable-font typography, blend modes and masks.
Output is deterministic per path, so regenerating never churns the repository.

**To drop in your real work:** save the file over the placeholder, at the same
path and the same aspect ratio. That is the whole handover — `npm run assets`
never overwrites a file that already exists. Use `npm run assets -- --force`
only if you want the placeholders redrawn.

When a real file replaces a placeholder, delete that image's `placeholder` key
in `projects.ts`; nothing in the site reads it.

---

## Before deploying

1. Set `NEXT_PUBLIC_SITE_URL` to the real domain (canonical URLs, Open Graph,
   sitemap). Without it the site falls back to the placeholder in
   `src/content/site.ts`.
2. Run `npm run content:check` and close what you can.
3. Add your social links to `contact.socials` in `src/content/site.ts` — they
   appear in the imprint and on `/contact`, and the ruled blanks disappear.

Every route prerenders, so `npm run export` produces a folder of static files
you can drop on any host — no Node server needed. The only thing a served
build adds is Next's image optimiser and client-side navigation.

The work index is rendered complete, in both views, on the server; the `?v=`
and `?d=` parameters are applied in the browser. A crawler and a visitor with
JavaScript disabled both get the full catalogue rather than an empty page.

---

## Notes for whoever works on this next

- **Weight is frozen at 400 and 500.** Hierarchy is carried by Archivo's width
  axis instead — four declared stops, never below 100%, never animated.
- **The grotesk is never uppercase.** Uppercase exists only in IBM Plex Mono
  metadata.
- **Geometry eases, colour cuts.** There is no transition on colour anywhere.
  Type never animates and neither do images.
- **No scroll listener exists.** All observation is one shared
  `IntersectionObserver` that unobserves on fire, and every reveal defaults to
  its final state in CSS — with JavaScript disabled the site is complete.
- **The folio rail is never removed**, at any width. It is the site's
  identifier in place of a logo.
- **One break per route.** Exactly one element steps off the grid by one gutter
  and carries that route's only spot-red hairline. Search for `the one break`.
- **Press `G`** to draw the grid over the page. It renders the same `.sheet`
  class and reads the same custom properties as the layout, so it cannot
  disagree with it.

### Where this departs from `docs/DESIGN-SYSTEM.md`

The spec is binding on the design system. Four things were decided differently,
all deliberately:

- **Navigation is three items, in English.** The spec proposed Czech labels. Four
  items do not fit a 44px bar at 320px without a hamburger, and `PRÁCE` is not
  legible to the international clients this site is aimed at. The Czech runs
  through the folio rail labels, the colophon and the 404, where it reads as
  authorship rather than as an obstacle.
- **`/about` and `/contact` are real routes.** The spec folded both into the
  imprint. They were asked for as sections in their own right, and the contact
  page gives the address somewhere to be the largest thing on the page.
- **The prose is written, not left as ruled blanks.** The spec argued the
  statement and case-study text should ship empty for you to fill. The copy here
  is written in your voice and is yours to edit or replace — but the rule that
  produced that advice still holds absolutely: no *fact* is invented. Unknown
  clients, years and credits are absent from the DOM, and every one of them is
  listed by `npm run content:check`.
- **Seven projects, not six.** SINNERS apparel is a separate entry.

Typefaces are self-hosted and subset to Latin + Latin Extended-A (Archivo
variable, 143 kB; IBM Plex Mono 400/500, 30 kB) so Czech diacritics are drawn
rather than synthesised. `scripts/subset-fonts.py` regenerates them.

No analytics, no tracking, no cookies, no third-party requests.
