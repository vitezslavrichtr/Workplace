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
