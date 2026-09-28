# Workplace

## Design capture

`tools/extract-design.mjs` records the measurable design system of a live page
(type scale, colors, spacing, containers, grids, radii, shadows, transitions,
keyframes, breakpoints, hover states, media, assets) plus full-page screenshots
at 375 / 768 / 1024 / 1280 / 1440 / 1920 px.

```sh
npm install
npm run extract -- https://example.com/page analysis
```

Results land in `analysis/`: `design-report.md` (summary), `design-report.json`
(raw data), `screens/`, `css/`, `assets/` and the rendered `page.html`.

## Recreation

- `DESIGN-SYSTEM.md`: the design system reverse-engineered from
  dejiajetomobi.com/design (type, color, spacing, grid, components, motion).
- `site/index.html`: the page rebuilt from that system, with placeholder artwork
  and a neutral title in place of the original portfolio's work and name. It's written as an artifact body (no
  `<html>`/`<head>` wrapper), so it's published as a claude.ai artifact.
- `analysis/`: capture output (`design-report.md`, `design-report.json`, screenshots).
