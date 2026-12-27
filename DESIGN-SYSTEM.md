# Design system: dejiajetomobi.com/design

Reverse-engineered on 2026-09-28 from the live page with `tools/extract-design.mjs`
(computed styles at 375–1920px, the site's own stylesheets, hover probes and
interaction captures). Raw data: `analysis/design-report.md`.

The page is a single-purpose work index: a two-tier "dial" navigation over a
masonry grid of media cards, with a full-screen project viewer. It is quiet by
design. Everything is black, white and a few warm-neutral greys, and the work
itself supplies all the color.

## 1. Typography

| Role | Family | Size | Weight | Line height | Tracking | Color |
| --- | --- | --- | --- | --- | --- | --- |
| Nav item (idle) | IBM Plex Sans | 14px | 400 | normal | 0 | `#767676` |
| Nav item (active) | IBM Plex Sans | 16px | 400 | normal | 0 | `#000` |
| Menu label | IBM Plex Sans | 16px | 400 | normal | 0 | `#000` |
| Menu option | IBM Plex Sans | 14px | 400 | 20px | 0 | `#656565` → `#000` checked/hover |
| Category chip | IBM Plex Sans | 14px | 400 | normal | 0 | `#000` |
| Card marker glyph | Inter | 16px | 600 | normal | 0 | `#fff` |
| Nav marker glyph | Inter | 11px | 600 | normal | 0 | `#656565` → `#000` active |
| Modal title | Inter | 24px | 500 | 121.1% | -0.48px | `#000` |
| Section label (`lg-text`) | Inter | 16px | 500 | 121.1% | 0 | `#000` |
| Body (`body-text`) | Inter | 16px | 400 | 140% | 0 | `#6c6a6a` |
| Meta (year, "Project media") | Inter | 14px | 400 | 121.1% | 0 | `#6c6a6a` |

- Body: Inter, `font-optical-sizing: auto`, `-webkit-font-smoothing: antialiased`.
- Both faces are variable (Inter 100–900, Plex Sans 100–700, `wdth` 75–100).
- A third face, *Manufacturing Consent*, is loaded only for case-study headings
  (80px / 80% / -2px). It doesn't appear on the grid page.
- **Width reservation trick:** every nav label renders a hidden `::before` copy
  of itself at 16px (`content: attr(data-label)`), so the item keeps the same
  width when it grows from 14px to 16px on activation. Nothing around it shifts.

## 2. Color

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#000000` | Active text, ruler needle, focus rings |
| `--ink-muted` | `#767676` | Idle nav items, close icon |
| `--ink-soft` | `#656565` | Marker glyphs, menu options |
| `--ink-body` | `#6c6a6a` | Body copy, year, captions |
| `--surface` | `#ffffff` | Page, cards, sticky filter bar, modal |
| `--pill` | `#e8e8e8` | Active nav pill |
| `--glass` | `rgba(165,165,165,.2)` | Filter pill / open menu / category chip (with `blur(10px)`) |
| `--marker` | `#e6e6e6` | Nav marker (idle) |
| `--marker-active` | `#d4d4d4` | Nav marker (active) |
| `--hairline` | `rgba(204,201,201,.5)` | Marker borders |
| `--card-edge` | `rgba(0,0,0,.04)` | 1px card border |
| `--tick` | `#9a9a9a` | Ruler ticks |
| `--button-glass` | `rgba(205,205,205,.5)` | Round icon buttons (close, arrows); hover `#333` |
| `--thumb` | `#d3d3d3` | Thumbnail placeholder |

## 3. Spacing

Tailwind 4 base (`--spacing: .25rem`), but the page uses literal values that
fall on a 4px rhythm: **4, 6, 8, 10, 16, 20, 24, 32, 40, 48, 88**.

- Page section: `48px 32px 16px` (sides 16px at ≤480px).
- Nav: `padding 16px 0 8px`, gap 10px; nav wrapper gap 16px (ruler → items).
- Nav items: gap 40px; marker → label gap 4px (6px in the filter nav).
- Grid: top margin 20px; gap `clamp(.5rem, 1.5vw, 1.5rem)` (8px → 24px).
- Card markers: inset 16px, gap 4px.
- Modal info: `88px 24px 24px`, gap 32px; header gap 4px; chips gap 4px.

## 4. Grid and layout

- `body` is a flex column; `main.works-page` holds the sticky filter bar and the grid.
- **Work grid:** `repeat(4, minmax(0,1fr))` above 800px, 2 columns at ≤800px,
  `max-width: 1440px`, centered, no inner padding (the section's 32px gutter frames it).
- **Masonry:** one grid row (`grid-template-rows: auto; row-gap: 0`). Each card goes into the
  shortest column, in that single row, pushed down to its exact top by `margin-top`; the row
  grows to the tallest column. The next card in that column starts `cardHeight + gap` lower.
  Card height comes from the media's own aspect ratio (square until the media reports its size).
  Not one grid line per pixel: a tall page would pass the number of grid lines a browser allows
  (Firefox: 10,000), and every card below that would pile up on the last lines.
- **Measured columns:** 1920 → 4×342 (gap 24) · 1440 → 4×327.8 (21.6) ·
  1280 → 4×289.6 (19.2) · 1024 → 4×228.5 (15.36) · 768 → 2×346.2 (11.52) · 375 → 2×167.5 (8).

## 5. Containers and breakpoints

| Breakpoint | Change |
| --- | --- |
| `width <= 480px` | Page side padding 32 → 16px |
| `width <= 767/800px` | Grid 4 → 2 columns; modal becomes a stacked sheet |
| `hover: hover and pointer: fine` | Enables underline on nav hover, card lift, menu option hover |
| `prefers-reduced-motion` | All transitions to 0.01ms, card entry animation off |

The primary nav wrapper is a fixed **720px** strip, centered and clipped by
`overflow: clip` (so on phones it bleeds off both edges). The filter nav is full width.

## 6. Borders and radii

| Radius | Use |
| --- | --- |
| 24px | Cards, grid content, modal media frame (standard `border-radius`; the original's `corner-shape: superellipse(1.2)` was dropped for scrolling performance, under 1px of difference at the corner apex) |
| 16px | Open filter menu |
| 8px | Card markers, modal thumbnails |
| 5px | Nav markers |
| 200px / 50% | Active pill, round icon buttons |

Borders are 1px `rgba(0,0,0,.04)` on cards; markers use sub-pixel hairlines
(0.333px / 0.222px `rgba(204,201,201,.5)`), i.e. 1px drawn at a 3× scale.

## 7. Shadows

One shadow, and only on hover: `0 12px 31px rgba(0,0,0,.12)` (rest state is the
same shadow at 0 alpha so it can transition).

## 8. Components

- **Ruler:** a 24px strip of 1×8px `#9a9a9a` ticks every 13px, with a 1×24px black
  needle at the exact center (the ticks are masked out under it). 16px tall inside the modal.
- **Dial nav:** a horizontal scroll-snap strip (`scroll-snap-align: center`,
  hidden scrollbar, grab-to-drag). JS pads each end so the first and last items
  can reach the center. The item under the needle is active. Clicking an item
  glides it to the center.
- **Picker ticks (filter dial, touch only):** one tick each time a new filter reaches the needle
  under a finger (drag, flick or tap; never twice for the same filter, at most one per 30 ms).
  A 10 ms vibration where the browser has one (Android); otherwise (iOS Safari) a 120 ms detent:
  the pill swells 4% and the needle doubles in width. No detent with reduced motion. Mouse and
  keyboard get the click sound only, as before.
- **Active pill:** 32px tall, absolutely centered under the needle; width =
  item width + 20px, eased with `.42s cubic-bezier(.22,.61,.36,1)`.
- **Filter menu:** clicking the active filter opens the pill into a 160×104px
  glass panel (radius 16, `translate(-50%,-16px)`) with the label, a rotating
  chevron and two radio options: *Random* and *Latest*.
- **Nav marker:** 16px rounded square holding a letter (C, P, Z, B, W, A, S, P, I, X)
  or a 12px glyph. Active: `scale(1.25)`, darker fill.
- **Work card:** white, radius 24, 1px edge, media fills it (`object-fit: cover`).
  Category markers sit bottom-left: 24px frosted squares (`#fff3` +
  `backdrop-filter: blur(13.33px)`), white Inter 600 letters.
- **Round icon button:** 32px, `rgba(205,205,205,.5)` glass with `blur(17.78px)`,
  16px icon; hover fill `#333`.
- **Invert toggle:** a round icon button (half-filled circle icon) placed absolutely at the top
  right, centered on the primary ruler (`top: 12px`, right edge on the page gutter). Below 864px
  (where the 720px ruler reaches its corner) it gets its own row instead: the header starts 40px
  lower (`padding-top: 56px`, the loader's copy too) and the toggle sits above the ruler with
  12px on either side, plus the top safe area. It sets
  `data-invert` on `<html>`, which applies `filter: invert(1)` to the whole page. Artwork
  (`.art`, cursor stickers) and the map pin are flipped back so they keep their real colors.
  The switch crossfades over .3s through a root View Transition, and the choice is saved in
  `localStorage` and applied before first paint. The default is the original colors.
- **Category chip:** `padding 4px 8px`, glass fill, Plex Sans 14px, `--r-nav-marker` (5px) corners.
- **Project viewer (modal):** full-screen white, grid `1.55fr | minmax(320px,.5fr)`.
  Left: media frame (contain-fit, radius 24) above a "Project media" thumbnail dial.
  Right: title, year, chips, "Project info", description. Close button top-right
  (24px inset); prev/next arrows bottom-right over a blurred gradient footer.
  At ≤800px it becomes a stacked sheet: media 80dvh, info below, fixed footer.
- **Thumbnail:** 40px square, radius 8; active `scale(1.4)` with a 2px `#dfdfdf` border.

## 9. Images and media

- Images: responsive `srcset` at 800/1200/full width, `sizes="(max-width:768px) 50vw, 25vw"`,
  eager and high priority for the first row.
- Video: muted, looped, `playsinline`, `preload="none"`, with a poster image that
  fades out (`opacity .18s`) once the video is ready.
- About 32% of cards are video (41 of 129).

## 10. Icons

Small stroked or filled 14–16px SVGs: chevron (14px, fill `#0E0F0C`),
shuffle and clock icons for the menu (stroke `#6A6C6A`, 1.2–1.4px), close X
(16px, `#767676`), arrows. No icon font.

**Site icon (favicon):** the Chill Design star. `site/favicon.svg` is black, white in dark mode.
The PNG/ICO versions can't switch colour, so they are the black star on white: a rounded white
square at 16–48px, a full white square for the Apple touch and app icons.

## 11. Motion

| Name | Value | Use |
| --- | --- | --- |
| `--ease-out-expo` | `cubic-bezier(.16,1,.3,1)` | Card entry, modal entry, view transitions |
| `--ease-spring` | `linear(0, .008, .032 2%, .13 4.4%, .26 6.6%, .681 13%, .891 17.1%, .968, 1.028, 1.073, 1.103 25.2%, 1.114, 1.119, 1.12, 1.115 31.4%, 1.098 34.4%, 1.042 41.6%, 1.017 45.4%, .998 49.5%, .988 53.9%, .986 60.4%, 1.001 80.9% 100%)` | Card hover and press (0.65s) |
| `--ease-pill` | `cubic-bezier(.22,.61,.36,1)` | Active pill width (.42s) |

- **Card entry:** from `translate(var(--card-x), 300px) scale(1.5)` at opacity 0
  (full opacity by 5%) to rest, 1.5–2.1s expo-out, staggered 60ms. Cards fan in
  from the center: `--card-x` is ±117/±350px by column.
- **Card hover:** `scale(1.015)` plus the shadow; press `scale(.97)`.
- **Nav:** color .2s; markers transform/background/color .16s; chevron fades from
  `blur(5px)` once the dial settles, and rotates 180° when the menu opens.
- **Modal:** background animates from `rgba(255,255,255,.5)` + `blur(20px)` to white,
  and the info column scales .85 → 1 from its top-right (.45s expo-out). The card's
  media morphs into the viewer through a shared-element View Transition (.82s).
  Exit is a 50ms fade.

## 12. Responsive behavior

- 4 columns → 2 columns at ≤800px; the gap scales with viewport width (1.5vw, clamped 8–24px).
- At 2 columns, a card wider than 2:1 (a case-study cover, 1500 × 500) spans both columns at its
  own shape. Before it, the next few cards (up to 6, in order) fill the shorter column as far as
  that evens the columns out, so it leaves no big hole beside it. At 4 columns it spans the whole
  row in the Case studies filter (the banners stack one under another) and two of the four
  columns in All and every other filter, placed the same way. Its image is requested for the
  width it shows at (100vw, or 50vw at two of four columns).
- The primary dial stays 720px wide and clips at the viewport edges on phones; the filter dial spans the full width.
- The filter bar stays sticky with a white ground at every width.
- The viewer switches from side-by-side to a stacked sheet at ≤800px. There the image fits the
  visible height between the close button and the footer (and the full width minus 16px each
  side); its area hugs the fitted image, so the thumbnail strip sits right under it.

## 13. About page (dejiajetomobi.com/)

Captured 2026-09-28 into `analysis/about/`.

- **Frame:** one viewport tall on desktop (`min-height: 100svh`). The primary dial
  (About active, pill 64px) sits above a `.page` with `48px 32px 16px` padding.
- **Content row:** four equal flex columns with a 32px gap (≈320px each at 1440).
  Columns 2 and 4 are right-aligned (`.flipped`). Each column is a 20px/500/121.1%
  Inter title over 16px/400/140% Inter copy, with an 8px gap. Links are black with
  a plain underline and no hover change.
- **Footer:** on desktop it fills the remaining height and pins its content to the
  bottom: a row of social chips (Plex Sans 14px, `4px 8px`, radius 4, glass fill,
  4px gap), then 32px below it the name as a full-width wordmark in
  *Manufacturing Consent*, sized to the glyphs' ink box.
- **Cursor trail (desktop, hover devices):** every ~30px of pointer travel over the
  footer drops a round tinted sticker (`min(4.45vw, 64px)`, rotated ±25°). It scales
  0 → 1 over `.75s cubic-bezier(.07,.5,.5,1)`, then shrinks back and is removed.
  Stickers render above the wordmark and below the chips.
- **Name reel (hover devices):** hovering the name in the first column opens the Experience/map
  tooltip with a frame shaped like the current photo: each is sized to fit within `REEL_MAX`
  (224×224px) at its own aspect ratio, shown whole (never cropped or stretched). Photos change every
  `IMAGE_INTERVAL` ms (251). Each change is a crossfade over `IMAGE_FADE` (90ms, capped at 0.75× the
  interval): the incoming photo
  fades in on top while the outgoing one stays fully opaque beneath it, so no frame is blank. Over the
  same time, the frame morphs to the new shape with the pill easing (`--ease-pill`). Photos keep
  their own size, centered, while the frame morphs. The bubble stays clamped to the viewport as its
  width changes. It flips below the
  name when the tallest bubble has no room above. With reduced motion it shows one still image. The photos are the
  `NAME_REEL` list in `site/index.html`, in playing order. They are WebPs in `site/img/name-reel/`
  built by `tools/build-name-reel.py` from the untouched originals in `assets/name-reel/`. They load
  only on a mouse device, on the first pointer move on About, and each joins the loop once decoded.
- **Responsive:** at 481–800px, 2-column grid; at ≤480px, 1 column. Below 801px the
  footer follows the content (80px top margin) and the trail is off.

## 14. Performance rules

Keep to these whenever motion or media is added, so the page stays idle when nothing needs
to move and never competes with other tabs.

- **Loops run only when seen.** Card loops (and card videos) play only while the card is on
  screen: the grid's IntersectionObserver sets `.playing`. A single `!important` rule pauses
  every other loop, and also pauses loops while the tab is hidden, while the window has lost
  focus (resuming on focus or the next pointer move) and behind the open viewer.
  An animation's own `animation:` shorthand resets the play state, which is why that rule
  needs `!important`.
- **Compositor-only motion.** Animate `transform` and `opacity` only. No `left`/`top`/size
  keyframes, no live `mix-blend-mode` on moving shapes (precompute the colour), and blur a
  static inner layer rather than the moving element.
- **Corners.** Standard `border-radius` only; no `corner-shape`. A superellipse clip around
  animated or composited content needs a mask redrawn every frame.
- **Entrance.** A card scrolled away
  mid-entrance finishes at once. One delegated `animationend` listener per grid.
- **Grids.** Built the first time their view opens. Cards are created once and re-inserted on
  filter or order changes. Off-screen card content is skipped (`content-visibility: auto` on
  `.grid-content`).
- **Media files** (when real work replaces the placeholders): give each media item `src` +
  `width`/`height`, or `video` + `poster`. Images use `loading="lazy"` and `decoding="async"`
  with their shape reserved. Videos are muted, `preload="none"`, and play only via `.playing`.
- **Handlers.** No page-wide `pointermove` work: slider drag listeners exist only during a drag,
  and cached slider measurements are invalidated on resize. The footer trail reads its position
  once per visit. The name reel runs one timer, only while hovered.

## 15. Page states: loading and not found

Both states are built from existing pieces; they add no tokens of their own.

- **Loading cover** (`.site-loader`). Covers the first paint only, until the page script has run
  and the fonts of the first view are in (no fallback-font jump), and never longer than 1.5 s
  after the navigation started. It is the primary nav's ruler, needle and first-item position,
  in the same place, so nothing moves when it lifts. After 0.4 s (slow loads only) the ticks
  step one notch (13 px) at a time with `--ease-pill`, like the dial, and a muted "Loading"
  label fades in. It lifts with the inversion crossfade timing (`.3s ease-out`), is removed from
  the page, and stops every loop. Grid entrances wait under it and play once it lifts; lazy
  images load under it as usual. Never shown for view switches, filters, menus or the viewer:
  their content is already in the page. Reduced motion: static ruler, no fade. No JS: never shown.
- **Not found** (`#notfound-view`). The About layout: `.about-title` (h1), one
  `.about-description` line that names the missing path, the `.social-link` pill row ("Back to
  About"), and "404" in the wordmark's typeface at exactly the name's scale. Standalone: no top
  bar (ruler, primary nav, inversion button), and its loading cover is a plain surface. Served as `dist/404.html` (status 404)
  for any unknown path at any depth, and shown in place for an unknown `#hash`.

## 16. Viewer: invert mode and zoom

- **Invert mode.** One `filter: invert(1)` on the root flips the interface. Artwork is flipped
  back so it always shows its real colors: placeholder art, uploaded images and videos
  (`.media-file`, including grid cards, the viewer, its thumbnail strip and the zoom copy), the
  name reel and the About sticker trail. UI icons and badges stay flipped with the interface.
- **Toggling.** A 0.3 s crossfade between view-transition snapshots of the old and new page. For
  its duration the invert sits on `<body>` (the root gets the inverted page colour), because some
  browsers leave the root's own filter out of the snapshot (Firefox then showed a light page with
  negative artwork). Identical pixels; the root takes the filter back once the fade ends. With
  the viewer open the switch is instant (a filter on `<body>` would move its fixed layer).
  Guarded by `npm test` (`tests/invert-toggle.test.mjs`).
- **Opening in invert mode.** The same card-to-viewer move (0.82 s, `--ease-out-expo`), animated
  on the page itself rather than with a view transition: view-transition snapshots are drawn
  outside the root filter, and browsers treat that differently (Firefox showed the opening
  viewer white). Normal mode keeps the view transition.
- **Zoom.** A magnifier in the viewer footer, the same 32 px round button as the arrows (pressed
  = the dark hover state). It turns zoom mode on with the image still fitted; then click/tap a
  point (zoom in there, again to return to fit; on touch each tap zooms ×1.5, back to fit after
  full detail), wheel/trackpad, or pinch; drag to pan. Never past
  the source's own pixels (at most one image pixel per CSS pixel, from a sharp copy loaded on
  first zoom, up to 5000 px wide). The image always covers its frame (no empty edges). Hidden for
  videos and images with no extra detail. Escape leaves zoom first; new media, resizing and
  closing return to fit. Nothing listens or loads until zoom is used.
- **Touch gestures (phone viewer, image fitted, magnifier off).** Direction is decided after 10px.
  Mostly sideways (1.2:1) swipes through the project's media: the image follows the finger
  (rubber band past the ends) and the media ruler scrubs along. It changes item past 25% of the
  width or on a flick (0.45px/ms): the image slips away (160ms) and the next is pulled in from
  30% with the expo ease, else it springs back on `--ease-spring`. Mostly downward with the
  viewer at the top pulls: the image follows and shrinks (to 0.85) as the viewer fades to the
  page; past min(160px, 22% of the height) or a 0.6px/ms flick it morphs back into its card
  (560ms expo, on the page itself as in invert-mode opening), else springs back. Scrolling,
  diagonals, two fingers, screen-edge touches and zoom mode are left alone.
- **Touch interactions (phone layout ≤800px, touch and pen only; mouse and desktop unchanged).**
  - *Name reel:* tap the name for a three-photo glimpse, hold to play the reel until release,
    slide along it to scrub (finger position picks the photo, one tick each). Same bubble and
    photos as the hover reel; the photos load when the name nears the screen.
  - *Sticker stamping:* in the About footer a tap stamps one sticker (1.5 s), a sideways drag
    lays the trail (one per 30 px, 0.9 s each, 48 px). Vertical drags scroll; links stay links.
  - *Press feedback:* round buttons, social chips and About's tool tags show their desktop hover
    look while pressed, at least 120 ms, fading back over .16 s. Disabled arrows don't react.
    Unlike the rest of this list it runs for touch and pen at every width, so tablets (iPad) in
    the desktop layout get it too; a mouse keeps the hover.
  - *Hold to peek:* holding a card still for 350 ms lifts it (the hover look) and shows the
    project's title and year in the site's tooltip. Moving more than 8 px cancels; a short tap
    still opens; the release after a peek doesn't. Untitled Archive items don't peek.
  - Ticks are the click sound plus a 10 ms vibration where available. Reduced motion: one still
    reel photo, no stickers, no lift. Long-press text selection and callouts are off on the
    name, footer and cards; link menus stay.

## 17. About page on chilldesign.net (current layout)

- **Desktop (≥801px):** the original About from section 13, unchanged: bio, Education,
  Experience and Tools in four columns (2×2 below 1180px), the social chips (Mail, LinkedIn,
  Behance, X) and the wordmark filling the rest of the screen, the hover tooltips (experience
  dates, the "Czech Republic" map, the name reel). Changes: Tools are the rounded tags below,
  right-aligned in their column; Education is one flowing line with its code small and muted
  (the phone layout's treatment, at the column's 16px); each role stays on one line, so the
  Experience column is never narrower than its longest line and the other three share what is
  left; dates read "Apr. 2022 – present"; "Currently available…" in the bio is the green
  availability (at the bio's size) and opens the contact sheet as a centred dialog. On big
  screens the columns' type grows with the window (`--ab-fs`: 16px up to 1360px, ~16.35px at
  1440, 18.4 at 1920, 19 from 2048; titles ×1.25, the code ×.8125), the tool tags and the
  social chips from 1500px (14 → 16.6px, padding and gaps in proportion), and on large, tall windows the columns sit up
  to 64px lower, so the empty band above the wordmark stays about 30% of the screen instead
  of growing to 40%. Those columns are `.ab-cols` and `.ab-desk` in `site/index.html`.
- **Phones (≤800px):** the layout below (`#about-view`, classes `ab-*`). `.ab-cols` dissolves into
  the page's grid there and the `.ab-desk` parts are hidden; the name, the wordmark and the
  sticker trail are shared by both. The not-found view keeps the old layout.

- **Order:** the name (with its photo reel), the bio, Experience, Selected work, Tools and
  Education side by side, then the wordmark with the sticker trail. Sections are split by the
  site's ruler ticks (`.ab-rule`) and named with Plex 14px muted labels.
- **Bio:** Inter 500, `clamp(26px, 3.1vw, 40px)`, 34ch wide. Two quiet doors in it:
  - *Czech Republic* (dotted underline; on a mouse it also shows the map tooltip) opens the map
    sheet.
  - *Currently available…* is the page's only colour: green `#12a012` dot and a 10% green wash,
    17% on hover. It opens the contact sheet.
- **Sheet:** one dialog with two pages (map, contact) and dots. 440px wide (480 on the map
  page), radius 24, centred over a 72% white veil at 600–800px; Escape, the veil,
  Close and ←/→ work. At ≤599px it is a bottom sheet (8px inset, up to 64vh) with a grabber:
  swipe sideways to change page, pull the grabber or title down (70px) to close.
- **Map:** Czechia (Natural Earth 1:10m), the Ústí nad Labem Region (the union of its seven
  districts) and the Litoměřice District (geoBoundaries ADM2, public domain), in an equal-area
  projection, as one inline SVG. Region in light grey with tick-grey edges; district in the pin
  red. No dot, no place label. The whole card links to Litoměřice in Google Maps (new tab). Legend:
  "Ústí nad Labem Region", "Litoměřice District".
- **Experience:** company, role, dates. A role whose company name starts a project title (case
  insensitive, e.g. "GMG Hockey — Matchday") becomes a button with the dropdown chevron that
  opens a strip of that work, newest first; the others stay plain rows.
- **Selected work:** the three newest projects in the *Case studies* category, as square tiles
  (radius 24) that open the case study page (section 18). On phones a sideways snap carousel.
  Hidden while there are no case studies.
- **Tools:** one row of the site's rounded category tags, no groups. Tags and contact chips take
  the round buttons' hover (#333 fill, white text, .16 s) with a mouse, and the press feedback on
  phones; size and position never change. **Education:** one quiet line.
- **Wordmark:** each letter is its own `<text>`, placed with canvas `measureText` (kerning kept).
  Pointer over it (mouse) or a sideways drag (touch) lifts the nearest letters with a tick.
  Reduced motion: still.
- **Invert mode:** the district and the availability wash are pre-inverted so they keep their
  real colours, like the map pin.

## 18. Case study page

A project marked *Case study* in the admin, with page content, opens on its own page instead of
the viewer (`#case-view`, classes `cs-*` in `site/index.html`). Every other project, and a case
study without page content (the placeholder demo), keeps the viewer unchanged; the viewer's
previous / next skips case study pages.

- **Frame:** one long column in the portfolio's own frame: max 1440px, 32px side padding (16
  at ≤480), 80px above the cover (64 at ≤800) so it starts clear of the fixed × (the viewer's
  round close button, top right). The page is a full-screen layer over the site, white, scrolls
  on its own; the site behind stays still.
- **Order:** cover → header → the admin's blocks in their order → end. Blocks sit 88px apart
  (56 at ≤480); a heading and its text 16px, two texts 24px, text and the visual it introduces
  32px.
- **Cover:** full width at its true shape (never cropped), radius 24, the cards' 1px edge.
  Loaded first (`fetchpriority="high"`, viewer sizes up to 3200w); when opened from a card the
  card's image sits under it, so it never shows an empty frame, and the card grows into it
  (view transition `cs-cover`, .82s expo; a plain FLIP in invert mode).
- **Header:** four columns (two below 1180px). Title in the wordmark's face (Manufacturing
  Consent, `clamp(56px, 7vw, 104px)`, line height 80%, −2px) over the category tags, then the
  intro (ink) and the description (body grey) at About's text curve `--cs-fs` (16 → 19px), 65ch.
  Facts (Year, Client, Role, Type; empty ones left out) in columns 3–4 as `lg-text` /
  `body-text` pairs; a row of four below 1180px, two columns at ≤799px. Tools below them, across
  the facts' full width.
- **Tags:** the category tags and the tools are About's tags (`.ab-tags` / `.ab-tag`, section 17):
  the same look, the mouse hover (#333, white text, .16 s), the press feedback on touch, and from
  1500px the same growing size (`--ab-tag-fs`). They wrap onto more rows when narrow. Category
  tags come from the project's categories, each followed by its own subcategories (Case
  studies, Sports, Hockey); tools are the admin's comma-separated Tools, one tag each. About's
  1180–1499px squeeze (3px gap, 7px padding) belongs to its narrow Tools column and is not used
  here.
- **Visuals:** cards like the grid's (radius 24, 1px edge), at their own shape. *Full width* or
  *inset* (half the column, centred; full width at ≤799px). Captions: Inter 14px, body
  grey, 12px under. Gallery: rows of 2 or 3 sharing one height (widths follow the images'
  shapes, so nothing is cropped); a short last row keeps the others' height; one column at
  ≤799px. Images use the viewer's quality (q90) with `sizes` cut to the width shown, lazily.
  Animations (GIFs as video loops) play muted only while on screen. Video: its cover frame on a
  `--marker` grey with the round play button; sound and controls once pressed.
- **Gallery media:** images, GIFs and MP4 videos mix freely; each tile is the same card at its
  own shape. Images as above. GIFs: the original file, untouched (no resizing or format change,
  so every frame plays), `loading="lazy"`. Videos (`.cs-gvideo`): muted, looping, inline,
  `preload="none"`; their address and cover frame are put in a screen ahead, they play while at
  least 20% on screen and pause when scrolled away or when the page closes. With reduced motion,
  or when the browser refuses to autoplay, the cover frame shows the round play button and a tap
  plays it (still silent). Gallery tiles size their shape inside the 1px edge
  (`box-sizing: content-box`), so mixed shapes keep exactly one height per row.
- **Text:** paragraphs `--cs-fs`/140%, 65ch, bold and italic only. Heading ×1.25, 500. Quote
  ×1.5, 500, −.02em, 32ch, with who said it as a caption. Divider: the site's ruler ticks
  (13px repeat, `--tick`).
- **End:** previous | Back to Design | next. Newest first, wrapping round (next from 2 case
  studies, previous from 3), with the viewer's arrow buttons; "Back to Design" in Plex 14px
  underlined. At ≤799px Back moves to its own row; at ≤480px the labels shorten to
  "Previous" / "Next".
- **Address and history:** `#case/<slug>` (the admin's Web address) opens the page directly,
  with Design behind it. Opening from the site adds one history entry, so Back, ×, Esc and
  "Back to Design" return to where it was opened (focus back on the card); previous / next
  replace the address instead of piling up history. An unknown slug shows nothing.
- **Motion:** the page fades in (.45s); closing fades out in .2s. Its content comes in the
  Archive's way, with the cards' own `card-slide-in` (ease-out-expo, 1.5 s + .2 s per column,
  .15 s then 60 ms apart within a burst), each block once, as it comes into view (one
  IntersectionObserver, 40px inside the bottom edge):
  - Opening: the cover first (or it grows out of the card that was clicked), then the header as
    one group in reading order: title, tags, intro, each fact.
  - Media (cover, images, GIFs, videos, gallery tiles) start larger and lower like Archive cards:
    card-sized ones ×1.5 and 300px; wider ones less (a full-width image about ×1.1 and 180px) so
    they never overshoot the screen. Gallery tiles fan out by column (120px apart) like the
    cards; stacked on phones they rise straight up. Text, headings, quotes, dividers, captions
    and the end links rise 64px.
  - Scrolling back up, a block that hasn't come in yet comes down from above.
  - A waiting block is only transparent, in its place: transform and opacity only, nothing in
    the layout moves. Videos and GIFs play as before. The admin preview's live updates don't
    replay it. Reduced motion: no animation, everything shown, loops stay on their first frame.
- **Video shape:** a video shows in the shape it's watched in. Phones often save a portrait clip
  as landscape plus a "turn 90°" flag: the build reads the flag (`videoDisplaySize`), and the
  cover frame it takes from each video (turned the right way) decides the shape, so clips
  processed earlier are right too. A gallery video the build hasn't read yet takes its shape
  from the file as it loads, a screen ahead. The gallery layout itself is unchanged.
- **Invert mode:** like the rest of the site; artwork (`.media-file`) keeps its own colours.
- **Admin preview:** a case study draft shows on this page and updates in place, keeping the
  scroll position.
