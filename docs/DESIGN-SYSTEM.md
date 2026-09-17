# ROČENKA — FINAL BINDING SPECIFICATION
### The portfolio of Vítězslav Richtr — vitezslavrichtr / chilldesign.net
**Status:** binding. Every value here is decided. Where a number appears, it is the number. Where a rule appears, it is enforced in code review or in code.

**Lineage (for the record, not for debate):** the spine is ROČENKA (Direction 2). Four grafts are absorbed and made native: the **notch** from SAZBA (static, never animated), **width-as-data** from SAZBA (declared, never eased), **"geometry eases, colour cuts" + the hard-cut root transition + server-rendered filters** from RUNDOWN, and **the two-weight ceiling, the no-scroll-listener posture, and work-before-words** from TICHO. Six named fatal flaws are killed: the folio column now survives every breakpoint; hairlines are darkened to real contrast; the title page carries work; unknown fields are omitted, never dashed; the grid overlay is provably driven by the layout's own tokens; the accent is enforced by tooling, not by promises.

---

## 0. THESIS

This is an annual — the hardback yearbook that catalogues a studio's year as numbered plates — rebuilt as a website with no loss of rigour. A visible column system, a real baseline module, a folio rail down the left edge carrying plate numbers on every screen size, hairlines that separate rather than decorate. Vítězslav's work is loud by trade; the container is quiet so the work is the only loud thing on the page.

**THE RULE:** *Every element sits on the grid and on the baseline module — except exactly one per route, which is off by exactly one gutter and carries the page's only spot-red hairline.* If an implementer cannot name which rule an element obeys, or prove it is that route's one exception, it does not ship.

---

## 1. COLOUR TOKENS

Twelve tokens. Nothing else exists. No gradient anywhere except a 1px hairline. No `border-radius` above `0` anywhere on the site, including images and the focus ring. No `box-shadow` except the focus-ring halo in §10.

### 1.1 First printing (light — the default)

```css
:root {
  --paper:        #EFECE3; /* primary uncoated stock — html/body, all default ground */
  --paper-alt:    #E4E0D4; /* second stock — experience table, imprint, /info, image wells */
  --paper-white:  #FAF9F5; /* coated insert — ONLY the running-text measure in a case study */
  --ink:          #111110; /* all primary type. 15.9:1 on --paper */
  --ink-70:       #45443F; /* captions under plates, secondary prose. 8.2:1 */
  --ink-50:       #62605A; /* mono metadata, column heads, folio rail. 5.4:1 */
  --rule:         #B3AFA1; /* decorative hairline, 1px. 1.9:1 — never load-bearing */
  --rule-strong:  #7C7869; /* structural hairline: section terminators, table heads. 3.8:1 */
  --spot:         #B82613; /* SPOT RED, text-safe. 5.3:1 on --paper */
  --spot-bright:  #E0331A; /* graphic marks only. 3.8:1 — NEVER a text colour */
  --spot-12:      color-mix(in srgb, var(--spot-bright) 12%, transparent); /* grid overlay columns */
  --spot-06:      color-mix(in srgb, var(--spot-bright) 6%, transparent);  /* grid overlay baselines */
}
```

**Low-DPR hairline correction (mandatory).** On 1×/low-density panels the 1.9:1 hairline washes out:

```css
@media (max-resolution: 1.5dppx) { :root { --rule: #A5A093; } } /* 2.2:1 */
```

### 1.2 Second printing (dark) — automatic, no toggle

The same book on black stock. `prefers-color-scheme: dark` is honoured; there is **no theme switcher** — a book does not have one, and a toggle is a control with no content behind it. `color-scheme: light dark` is declared on `:root` so scrollbars and form chrome follow. Images receive **no filter** of any kind.

```css
@media (prefers-color-scheme: dark) {
  :root {
    --paper:       #14140F;  --paper-alt:   #1D1D17;  --paper-white: #0D0D0A;
    --ink:         #E9E6DB;  /* 14.8:1 */
    --ink-70:      #B4B0A3;  /* 8.5:1 */
    --ink-50:      #8A867A;  /* 5.1:1 */
    --rule:        #46443A;  /* 1.9:1 — symmetric with the light printing */
    --rule-strong: #6E6A5C;  /* 3.4:1 */
    --spot:        #F04A2E;  /* 5.0:1 */
    --spot-bright: #F04A2E;
  }
}
```

### 1.3 Exhaustive usage map

| Token | Permitted uses | Banned |
|---|---|---|
| `--paper` | `html`, `body`, work index, case-study ground, focus-ring halo | — |
| `--paper-alt` | experience table band, imprint plane, `/info` ground, **every image well** (so nothing flashes white before decode) | as a card background for text |
| `--paper-white` | the running-text measure inside a case study only — the site's only inset panel, with one hairline on its left edge, no radius, no shadow | anywhere else |
| `--ink` | all type ≥ `--t-body`; **all type at `--t-micro` (10px) without exception** | — |
| `--ink-70` | plate captions, secondary prose | mono metadata |
| `--ink-50` | mono metadata at `--t-meta`, `<th>` rows, folio-rail labels, figure numbers | any type below 11px |
| `--rule` | separators between index rows, under caption blocks, between list items | any rule that is the sole carrier of meaning |
| `--rule-strong` | section-terminating rules, table head/foot rules, the masthead underline | decorative separators (too heavy) |
| `--spot` | the eight uses in §1.4 | anything else |
| `--spot-bright` | registration crosses and crop marks **inside generated plate artwork**, the once-per-session registration sweep, grid-overlay lines | any text, any fill behind type |

**Contrast law:** *the smaller the type, the higher the contrast.* `--t-micro` (10px) may only ever be `--ink`. `--t-meta` (11px) may only ever be `--ink-50` or darker. This is checked in review with a token grep, not by eye.

### 1.4 The accent budget — a closed list of eight

Spot red earns its place in exactly these eight places and nowhere else:

1. **The one break.** The hairline under the single grid-violating element on each route. One per route, forever.
2. **Current route** in the masthead: a 6×6px filled square before the label, plus the label in `--spot` at weight 500.
3. **Focus ring.** `outline: 2px solid var(--spot)` with a 4px `--paper` halo (§10.2).
4. **Index row hover/focus.** The row's baseline rule and the year numeral turn spot, at 0ms.
5. **`::selection`** background, with `--paper` text.
6. **Link underline on hover/focus** in running text (the 1px underline only — the text stays `--ink`).
7. **Plate number of the current plate** on a case-study page (`TAB. 03` in the folio rail).
8. **`--spot-bright` inside generated plate artwork** — registration crosses, crop marks, and exactly one accent element per composition; plus the once-per-session registration sweep on the masthead.

**Enforcement, not promise.** Every declaration referencing `--spot` or `--spot-bright` lives in `/styles/_spot.css`. A stylelint rule (`declaration-property-value-disallowed-list`) fails the build if `var(--spot` appears in any other stylesheet. A red button, a red panel, a red glow or a second hue is a build failure, not a taste argument.

### 1.5 Forced colors

```css
@media (forced-colors: active) {
  :root { --rule: currentColor; --rule-strong: currentColor; }
  .rule, .rule--strong, .rule--spot { forced-color-adjust: none; background: CanvasText; }
  :focus-visible { outline: 2px solid Highlight; outline-offset: 3px; box-shadow: none; }
  .grid-overlay { display: none; }
}
```

---

## 2. TYPOGRAPHY

### 2.1 The two families

**PRIMARY — Archivo Variable** (Omnibus-Type, SIL OFL). Axes: `wght 100–900`, `wdth 62–125`. American-gothic grotesk with a mechanical, signage-adjacent skeleton; Latin Extended-A complete and properly kerned for caron and ring accents (ě š č ř ž ů ď ť ň Ě Š Č Ř Ž Ů). Used for everything that is not metadata.

**SECONDARY — IBM Plex Mono** (IBM, SIL OFL), static weights 400 and 500. Full Latin Extended-A, technical without reading as a code editor. Used **only** for: folio numerals, plate numbers, section labels, captions, spec tables, column heads, nav, filters, credits, colophon. Never a sentence longer than one line.

No third family. No italics: Archivo Italic and Plex Mono Italic are **never loaded**.

### 2.2 The two axis laws (this is the hierarchy system)

**LAW 1 — WEIGHT IS FROZEN.** Only `400` and `500` exist, on both families, everywhere, forever. No 600, no 700, no black. Any other numeric weight is a build failure.

**LAW 2 — WIDTH CARRIES MEANING.** Because weight cannot carry hierarchy, the `wdth` axis does. **Width never goes below 100%.** The condensed half of the axis is never used — which permanently removes the Czech-diacritic crowding risk that condensed grotesks create. Four stops only:

| Token | Value | Role |
|---|---|---|
| `--wd-text` | `100%` | all running text, lead, index rows, captions-in-grotesk |
| `--wd-3` | `105%` | section heads; plate titles where `scale: 1` |
| `--wd-2` | `114%` | plate titles where `scale: 2`; case-study `<h1>` at scale 2 |
| `--wd-1` | `125%` | the name on plate 00, the Specimen block, Next Plate, plate titles where `scale: 3` |

The width stop of a plate title is **declared data**, read from the project's `scale: 1 | 2 | 3` field. It is never eased, never hovered, never animated (§4.7). The index visibly breathes because the content differs.

**IMPLEMENTATION LAW:** `font-variation-settings` is **banned in this codebase**. Use the high-level properties `font-weight: 400 | 500` and `font-stretch: 100% | 105% | 114% | 125%`. They inherit and cascade correctly; `font-variation-settings` does not, and mixing the two is the single most common variable-font bug.

### 2.3 Loading

Files, all self-hosted in `/public/fonts/`:

```
archivo-var-latin.woff2       U+0000–00FF, U+0131, U+0152–0153, U+2000–206F, U+2212, U+2215
archivo-var-latinext.woff2    U+0100–024F, U+0259, U+1E00–1EFF, U+2020–2027, U+A720–A7FF
plex-mono-400.woff2           latin + latin-ext, subset
plex-mono-500.woff2           latin + latin-ext, subset
```

The Archivo master is **instanced before subsetting** to the ranges actually used — this is honest and it cuts the file:

```
fonttools varLib.instancer "Archivo[wdth,wght].ttf" wght=400:500 wdth=100:125 -o archivo-clipped.ttf
```

- **Preload both Archivo subsets** (`<link rel="preload" as="font" type="font/woff2" crossorigin>`). Latin-ext is not optional: `ě ř š č ž ů` live there and the first word on the site is *Vítězslav*.
- Plex Mono is **not** preloaded. `font-display: swap` on all four faces.
- **Total webfont payload ceiling: 95 KB.** Exceeding it fails the budget check.

Metric-matched fallbacks (CLS control):

```css
@font-face{font-family:"Archivo Fallback";src:local("Arial"),local("Helvetica Neue");
  size-adjust:96.5%;ascent-override:92%;descent-override:24%;line-gap-override:0%}
@font-face{font-family:"Plex Mono Fallback";src:local("Menlo"),local("Consolas");
  size-adjust:100%;ascent-override:92%;descent-override:24%;line-gap-override:0%}
--font-grotesk: Archivo, "Archivo Fallback", Arial, sans-serif;
--font-mono: "IBM Plex Mono", "Plex Mono Fallback", Menlo, Consolas, monospace;
```

**Swap-safety rule:** every row containing mono metadata has an explicit height in baseline modules, so a mono font swap can never move a hairline. Hairlines landing on the module is the design; a swap-induced 1px drift is a visible failure.

### 2.4 The scale

`1rem = 16px`. All clamps are solved for a 390px → 1600px viewport. Fluid roles are editorial only; **metadata never scales fluidly** (§2.6).

```css
:root{
  --t-display: clamp(3.5rem, 0.6rem + 11.9vw, 12.5rem);   /*  56 → 200px */
  --t-1:       clamp(2rem, 1.19rem + 3.31vw, 4.5rem);      /*  32 →  72px */
  --t-2:       clamp(1.5rem, 1.18rem + 1.32vw, 2.5rem);    /*  24 →  40px */
  --t-3:       clamp(1.125rem, 0.92rem + 0.83vw, 1.75rem); /*  18 →  28px */
  --t-body:    clamp(1rem, 0.96rem + 0.17vw, 1.125rem);    /*  16 →  18px */
  --t-small:   0.875rem;   /* 14px — fixed */
  --t-meta:    0.6875rem;  /* 11px — fixed */
  --t-micro:   0.625rem;   /* 10px — fixed */
}
@media (min-width: 1600px){ :root{ --t-small: 0.9375rem; --t-meta: 0.75rem; } } /* one step, not a clamp */
```

### 2.5 Role table — binding

| Role | Token | Family | wght | wdth | line-height | tracking | case |
|---|---|---|---|---|---|---|---|
| Name, plate 00 · Specimen · Next Plate | `--t-display` | grotesk | 500 | 125% | **0.92** (unitless) | −0.032em | sentence |
| Plate title · case-study h1 | `--t-1` | grotesk | 500 | 105/114/125% by `scale` | **0.94** | −0.024em | sentence |
| Section head · big link · prev/next | `--t-2` | grotesk | 500 | 105% | **1.10** | −0.016em | sentence |
| Index row title · folio numeral · lead ¶ | `--t-3` | grotesk (mono for numerals) | 500 / 400 | 100% | 3 modules <1200px, **4 modules** ≥1200px | −0.010em | sentence |
| Running text | `--t-body` | grotesk | 400 | 100% | **3 modules** (24/27px) | 0 | sentence |
| Caption prose | `--t-small` | grotesk | 400 | 100% | **2 modules** | 0 | sentence |
| **Metadata / label** | `--t-meta` | **mono** | 400 (500 = active/label) | — | **2 modules** | **+0.09em** | **UPPERCASE** |
| Folio rail numeral · colophon tail | `--t-micro` | **mono** | 500 | — | **2 modules** | **+0.12em** | **UPPERCASE** |

**CASE LAW:** the grotesk is **never set in uppercase**, at any size, anywhere. Uppercase exists only in IBM Plex Mono metadata. No title case. No small caps (Archivo has none; faux small caps are banned). Project names keep the client's real casing: *SINNERS*, *CS2*, *RMR 2024 Shanghai Major*, *StratyCS*, *GMG Hockey*.

### 2.6 The caption rule

7pt caption type is 7pt on an A5 page and on a broadsheet. `--t-small`, `--t-meta` and `--t-micro` are **fixed at every breakpoint**, with one stepped increase at ≥1600px (a larger trim size, not a fluid interpolation). Only editorial type is fluid.

### 2.7 Vertical seating (cap-trim) and the Czech clearance rule

Display roles use unitless leading and are **seated on the module** with a trim, not by forcing line-height into module multiples:

```css
:root{ --cap: 0.73; --asc: 0.92; --desc: 0.24; }  /* --cap measured once against the real face */
.d-display{ font-size:var(--t-display); line-height:.92;
            padding-block-start:.08em;                    /* diacritic headroom */
            margin-block-start:calc((var(--lh) - (var(--asc) + var(--desc))) / 2 * -1em); }
```

Tuning procedure, performed once and recorded in `/styles/_metrics.css`: render `Hxgě` at 200px, measure the pixel distance from the line-box top to the cap top, divide by 200, write it to `--cap`. Everything else — the notch, the seat, the trims — derives from `--cap`, `--asc`, `--desc`. **No magic vertical number may exist anywhere else in the codebase.**

**THE DIACRITIC CLEARANCE RULE (hard):**
- Line-height never drops below **0.92** at `--t-display` or **0.94** at `--t-1`, anywhere, ever.
- Every display element carries `padding-block-start: 0.08em` and must **never** sit inside an `overflow: hidden` ancestor. A lint rule flags `overflow:hidden` on any ancestor of `.d-display` / `.d-1`.
- Czech headlines are **hard-broken with `<br>`**. The browser never chooses where *Vítězslav Richtr* wraps.
- QA fixture `/qa/type` renders the literal strings `Vítězslav Richtr`, `ČESKÁ REPUBLIKA`, `DŘEVĚNÝ ÚŘAD — VÝBĚR PRACÍ` at every role and every breakpoint. It is checked before any typographic change merges.

### 2.8 Micro-typography

```css
:where(p,li,dd){ hanging-punctuation: first last; text-wrap: pretty; hyphens: auto; }
:where(h1,h2,h3){ text-wrap: balance; }
:where(.mono,[class*="meta"]){ font-variant-numeric: tabular-nums; font-feature-settings:"zero" 0; }
html{ text-rendering: optimizeLegibility; -webkit-font-smoothing: antialiased; }
```

`lang="cs"` on every Czech string, `lang="en"` on English prose — real per-language hyphenation dictionaries, not a guess. Tabular numerals on **every** year, plate number, folio and table column, without exception.

---

## 3. SPACING, GRID & BREAKPOINTS

### 3.1 The baseline module

```css
:root{ --baseline: 8px; }
@media (min-width:1200px){ :root{ --baseline: 9px; } }
```

Every vertical value on the site is `calc(var(--baseline) * N)`. There are no arbitrary vertical values.

```css
--s-1:calc(var(--baseline)*1)   /*  8 /  9 */   --s-8:calc(var(--baseline)*8)   /*  64 /  72 */
--s-2:calc(var(--baseline)*2)   /* 16 / 18 */   --s-10:calc(var(--baseline)*10) /*  80 /  90 */
--s-3:calc(var(--baseline)*3)   /* 24 / 27 */   --s-12:calc(var(--baseline)*12) /*  96 / 108 */
--s-4:calc(var(--baseline)*4)   /* 32 / 36 */   --s-16:calc(var(--baseline)*16) /* 128 / 144 */
--s-6:calc(var(--baseline)*6)   /* 48 / 54 */   --s-20:calc(var(--baseline)*20) /* 160 / 180 */
                                                --s-24:calc(var(--baseline)*24) /* 192 / 216 */
```

**IRREGULAR IS AUTHORED; ARBITRARY IS A BUG.** Gaps between blocks are deliberately uneven — the rhythm changes as you scroll and that is the content — but every gap is one of the eleven named steps above, authored per slot in the section component, and **no two consecutive blocks use the same step**. The homepage's literal gap sequence is fixed in §6.1.

### 3.2 The grid: folio rail + editorial columns

The folio is **a fixed-width rail, not a grid fraction**, so it survives every breakpoint. This is the correction to the direction's one structural failure.

```css
.sheet{
  display:grid;
  grid-template-columns: var(--folio) repeat(var(--cols), minmax(0,1fr));
  column-gap: var(--gutter);
  padding-inline: var(--margin);
  width: min(100%, var(--maxw));
  margin-inline: auto;
}
```

| Breakpoint | `--folio` | `--cols` | `--gutter` | `--margin` | `--maxw` | module |
|---|---|---|---|---|---|---|
| ≥ 1600px | 104px | 12 | 24px | 64px | 1680px | 9px |
| 1200–1599 | 88px | 12 | 24px | 48px | 1680px | 9px |
| 768–1199 | 72px | 8 | 20px | 32px | none | 8px |
| 480–767 | 56px | 4 | 16px | 20px | none | 8px |
| < 480 | 44px | 4 | 12px | 16px | none | 8px |

Editorial content is placed with **explicit `grid-column` in its own module** at every breakpoint. No auto-placement outside `<PlatesGrid>`. The layout must be readable as a specification.

### 3.3 What the folio rail carries, at every width

| Content | ≥1200px | 768–1199 | <768 |
|---|---|---|---|
| Plate number (`TAB. 03`) | in rail, `--t-3` mono | in rail, `--t-meta` | **in rail**, `--t-micro`, vertical stack `TAB.` / `03` |
| Section label (`02 — VÝBĚR`) | in rail | in rail, abbreviated to `02` | **in rail**, number only |
| Current-item spot square | in rail | in rail | **in rail** |
| Hairline stub (12px, `--rule-strong`) marking a block's top | in rail | in rail | **in rail** |
| Margin notes (prose annotations) | in rail, baseline-aligned to the annotated block | in rail, `--t-micro` | **reflow beneath the block**, one mono line, 1px `--rule` above, indented to editorial column 1 |
| Folio (`FOL. 01`) | rail foot | rail foot | rail foot |

**The rail is never removed, never collapsed, never zero-width.** Amputating it on mobile is a build failure (§11.3).

### 3.4 Named layout primitives — the complete set

Column spans below are stated as `editorial-column-start / editorial-column-end` per breakpoint (12 / 8 / 4).

| Primitive | ≥1200 | 768–1199 | <768 | Notes |
|---|---|---|---|---|
| `.measure` | 3 / 9 | 1 / 7 | 1 / 5 | `max-inline-size: 62ch` |
| `.spec` | 9 / 13 | 6 / 9 | 1 / 5 | definition list, below the measure at <768 |
| `.recto` media | 1 / 8 | 1 / 6 | 1 / 5 | caption 8/13 · 6/9 · 1/5 |
| `.verso` media | 4 / 13 | 3 / 9 | 2 / 5 | caption 1/4 · 1/3 · 1/5 (above at <768) |
| `.wide` media | 1 / 13 | 1 / 9 | 1 / 5 | caption in rail + flush to col 1 |
| `.page` | 1 / 13 | 1 / 9 | 1 / 5 | inside the page margins |
| `.bleed-full` | `width:100vw; margin-inline:calc(50% - 50vw)` | same | same | requires `html{overflow-x:clip}` |
| `.bleed-right` | kills `--margin` on the right; media runs off the viewport edge | same | **retained** | the work-first crop |
| `.bleed-left` | mirror of the above | same | **retained** | |
| `.rail-note` | folio rail | folio rail | reflows beneath | see §3.3 |

**Asymmetry survives the phone at reduced amplitude.** At 4 columns, placements are *not* all `1/5`. `.verso` becomes `2/5`, `.recto` caption sits at `1/4`, and `.bleed-right`/`.bleed-left` are retained. Stacking every block to full width at mobile is a build failure.

**Bleed scarcity:** `.bleed-full` is used **exactly twice per case study, once on the homepage, and never on `/info`**. Scarcity is what makes it read.

### 3.5 The one break

Exactly one element per route violates the grid by exactly **one gutter** in a stated direction, and the hairline directly beneath it is the route's only `--spot` rule.

```tsx
<Break dir="left">…</Break>   // margin-inline-start: calc(var(--gutter) * -1)
```

| Route | The break |
|---|---|
| `/` | the name on plate 00 overhangs **left** into the folio rail |
| `/work` (index view) | the column-head row overhangs **left** into the folio rail |
| `/work?v=plates` | the last plate of the first row overhangs the **right** page margin |
| `/work/[slug]` | the Specimen block hangs **left** |
| `/info` | the portrait plate overhangs the **right** page margin |
| `/404` | the `——` plate number hangs **left** |

**Mechanism, not discipline:** `<Break>` registers itself with a per-route React context. In development, a second instance **throws**. In source it carries the comment `/* the one break */`. There is never a second one.

---

## 4. MOTION

### 4.1 The three laws

1. **GEOMETRY EASES, COLOUR CUTS.** Anything that moves is eased. Anything that changes state — colour, current, active, hover tint — resolves in **0ms**. `transition` on `color`, `background-color`, `border-color` or `fill` is banned sitewide.
2. **TYPE NEVER ANIMATES; NEITHER DO IMAGES.** The words are already printed and the plates are already tipped in. Only the press marks arrive — rules draw, and named elements travel between pages.
3. **NO SCROLL LISTENER EXISTS ANYWHERE IN THE CODEBASE.** Everything observational is a single shared `IntersectionObserver` that unobserves after first fire. **Every reveal defaults to its final state in CSS**; JavaScript only ever *confirms* that state, never creates it. With JS disabled the site is a complete, fully-legible document.

Three easings. No fourth.

```css
--ease-out:   cubic-bezier(0.16, 1, 0.3, 1);
--ease-inout: cubic-bezier(0.65, 0, 0.35, 1);
--ease-cut:   cubic-bezier(0.2, 0, 0, 1);
```

### 4.2 The motion table — complete

| # | Name | Trigger | Property | ms | Easing | Stagger | Reduced-motion fallback |
|---|---|---|---|---|---|---|---|
| 1 | **Rule draw** | shared IO, `threshold:0.15`, `rootMargin:"0px 0px -10% 0px"`, unobserve on fire | `transform: scaleX(0→1)`, `transform-origin:left` | 420 | `--ease-out` | 60ms via `--i`, capped at 6 (max 360ms) | rendered at `scaleX(1)`; the observer is **never attached** |
| 2 | **Registration sweep** | first paint of a session (`sessionStorage["rocenka.sweep"]`) | masthead `::after`, 3px `--spot-bright`, `scaleX(0→1)` origin left, then `scaleY` collapse to the 1px `--rule` | 500 + 200 | `--ease-inout` | — | skipped entirely; the 1px rule is simply present |
| 3 | **Page cut** (View Transitions) | App Router navigation | `::view-transition-old(root){animation:none;opacity:0}` `::view-transition-new(root){animation:none}` — the ground swaps on **one frame** | 0 | — | — | `@view-transition{navigation:none}` |
| 4 | **Travellers** | same navigation | `view-transition-name: plate-<slug>-num`, `-title`, `-img` morph | 320 | `--ease-cut` | — | `::view-transition-group(*){animation:none!important}` |
| 5 | **Index row state** | `:hover`, `:focus-visible` | row rule + year numeral → `--spot` | **0** | none | — | unchanged (colour already cuts) |
| 6 | **Index row shift** | `:hover`, `:focus-visible` | year `translateX(0 → var(--gutter))` | 140 | `--ease-cut` | — | **removed**; colour change retained |
| 7 | **Link underline** | `:hover`, `:focus-visible` | `::after` 1px, `scaleX(0→1)` origin left; on leave origin flips right | 180 | `--ease-out` | — | underline appears instantly at `scaleX(1)` |
| 8 | **Return affordance** | IO sentinel at 200vh (no scroll handler) | `opacity 0→1` | 320 | `--ease-out` | — | appears at `opacity:1`, no transition |
| 9 | **Grid overlay** | `G` / footer button | `display` | **0** | none | — | unchanged |
| 10 | **Filters** | server navigation (RSC) | motion #3 with no travellers | 0 | — | — | unchanged |

### 4.3 Global reduced-motion backstop

```css
@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{
    transition-duration:.01ms!important; animation-duration:.01ms!important;
    animation-iteration-count:1!important; scroll-behavior:auto!important; }
  ::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}
}
```

`document.startViewTransition` is **feature-detected and preference-gated in one helper**, `/lib/transition.ts`. Nothing becomes unavailable under reduced motion; it simply becomes fully printed.

### 4.4 Deliberately NOT animated — exhaustive

Headings. Paragraphs. Any type, at any size, ever. **Images** — no fade, no zoom, no scale, no parallax, no Ken Burns, no reveal mask, no blur-up. Image wells. Page grounds and surface changes (hard edges, never fades). The masthead — it never hides, never shrinks, never gains a shadow, never reappears on scroll-up. The nav. The folio rail. The experience table — three real jobs sit still because they are facts, not effects. The grid overlay. Filter changes. Plate numbers and years — no counters, no odometers, no roll-ups. The colour bar. The Specimen. The focus ring — it appears instantly and never animates.

**Categorically absent:** no marquee or ticker of any kind. No `setInterval` anywhere in the codebase. No live clock (see §7.4). No scroll-linked or scroll-scrubbed animation. No scroll-jacking or smooth-scroll hijack. No sticky-pinned sequences. No loading screen, preloader, counter or page-enter curtain. No custom cursor or cursor follower. No magnetic buttons. No skeleton shimmer. No hover-tilt or 3D transform. No word-by-word or letter-by-letter reveal.

### 4.5 The width axis is never animated

Grafted from SAZBA as **static declared data only**. Animating `font-stretch` or `font-variation-settings` re-shapes, re-rasterises and relayouts every frame on the largest element on the page, during hydration, with no library available to rescue it. `transition` and `@keyframes` touching `font-stretch`, `font-weight`, `font-variation-settings`, `letter-spacing` or `word-spacing` are **banned by stylelint**.

### 4.6 The notch is never animated

The notch is one custom property and a margin derived from `--cap` (§2.7). It is a static optical alignment. Easing it would break the alignment it exists to make.

---

## 5. COMPONENT INVENTORY

TypeScript signatures are binding. Every component is a React Server Component unless marked **`"use client"`**.

### 5.1 Chrome & layout

| Component | Props | Responsive behaviour |
|---|---|---|
| `<Sheet>` | `as?: ElementType; ground?: 'paper'\|'alt'\|'white'; bleed?: boolean` | the grid wrapper; re-declares nothing — `--folio/--cols/--gutter/--margin` come from `:root` |
| `<Folio>` | `num?: string; label?: string; gloss?: string; mark?: boolean; note?: ReactNode` | full rail ≥768; number+mark only <768; `note` reflows beneath the block <768 |
| `<Rule>` | `weight: 'hair'\|'strong'\|'spot'; span: 'page'\|'bleed'\|'measure'; draw?: boolean` | a 1px **block element** (never a `border`) so it can `scaleX`; `border-*` is reserved for static table rules |
| `<Break>` | `dir: 'left'\|'right'\|'down'; children` | throws in dev on a second instance per route; always emits a `--spot` rule beneath |
| `<Masthead>` | `route: Route` | **static, not sticky**; 48px ≥768 / 44px <768; three zones desktop, two rows never |
| `<Imprint>` | `variant?: 'full'\|'short'` | shared foot plane, `--paper-alt`, `.bleed-full`, top `--rule-strong` |
| `<SkipLink>` | — | visually hidden until focused, then pinned top-left with the spot ring |
| `<ReturnToTop>` | — **`"use client"`** | IO sentinel at 200vh; mono `NAHORU ↑` bottom-right, 24px inset; no background plate, no circle |
| `<GridOverlay>` | — **`"use client"`** | renders `<div class="sheet grid-overlay">` + 12/8/4 `<i>` children — the *same* `.sheet` class and tokens |
| `<Reveal>` | `children; stagger?: boolean` **`"use client"`** | attaches the single shared IO; children default visible in CSS |

### 5.2 Type & metadata

| Component | Props | Behaviour |
|---|---|---|
| `<PlateNumber>` | `n: number; current?: boolean` | mono tabular, zero-padded `01`–`NN`, carries `view-transition-name: plate-<slug>-num`; `--spot` when `current` |
| `<Label>` | `cs: string; en?: string` | Czech mono uppercase at `--t-meta`; English gloss beneath at `--t-micro` in `--ink-50` |
| `<SpecList>` | `items: {label:string; value?:string}[]` | `<dl>`; **any item with no `value` is omitted from the DOM entirely** — never a dash |
| `<Fillable>` | `label: string` | renders the label in `--ink-50` followed by a 6ch `--rule` underscore — a ruled blank on a form. The only permitted representation of an unknown field the designer must supply |
| `<MarginNote>` | `children; anchor: string` | rail ≥768, baseline-aligned to the anchored block's first baseline via `--baseline-offset`; reflows beneath <768 |
| `<RunningText>` | `children; dropline?: string` | `--paper-white` measure, 1px `--rule` on its left edge, 4-module inset padding; first three words of ¶1 in mono uppercase `--t-meta`, baseline-aligned with the first line |

### 5.3 Work & plates

| Component | Props | Responsive behaviour |
|---|---|---|
| `<TitlePage>` | `notch: ImageRole` | name 2 lines + notch (see `<NotchFigure>`) + 4-cell caption band |
| `<NotchFigure>` | `src; alt; seat: 'two-line'\|'baseline'` | **≥768:** box seated cap-of-line-1 → baseline-of-line-2, `block-size: calc((var(--lh) + var(--cap)) * 1em)`, `object-fit: cover`. **<768:** releases to a "seated" plate directly beneath the name, top edge on the last baseline (`margin-block-start: calc((var(--lh) - (var(--asc) - var(--cap) + var(--lh))) * -1em)`), spanning cols 1–5. **Maximum one per route — dev-throws on a second.** |
| `<Plate>` | `project: Project; placement:'recto'\|'verso'\|'wide'; role: ImageRole; bleed?: 'left'\|'right'\|'full'` | consecutive plates alternate recto/verso like recto/verso pages; `wide` only when the asset is 16:9 or 21:9 and `feature: true` |
| `<PlateCaption>` | `project; role` | 1px `--rule` inset to the image width, then: number (`--t-3` mono) · title (`--t-1`, width from `scale`) · 2-column mono spec pairs |
| `<IndexRow>` | `project; index: number` | `<li><a>` on the grid, one tab stop; heights from `scale` (§6.3) |
| `<PlatesGrid>` | `projects: Project[]` | spans derived from `format` (§6.3); `grid-auto-flow: row` with dense **disabled** — a short row leaves its remainder empty and a full-bleed hairline closes it |
| `<Filters>` | `active: string; counts: Record<string,number>` | real `<a href="/work?d=esports">` links, **server-filtered**, zero client JS, crawlable and shareable |
| `<IndexPreview>` | `project` **`"use client"`** | fixed slot in the folio rail, 180px wide, top-aligned to the hovered/focused row; **swapped instantly, no transition**; not rendered below 1200px and nothing is lost |

### 5.4 Case-study blocks (the only eleven that exist)

| Component | Props |
|---|---|
| `<PlateHead>` | `project; notch?: boolean` — always first; carries `<h1>` + `view-transition-name: plate-<slug>-title` |
| `<Specimen>` | `text: string; caption: string` — the `.break` block; `--t-display`, wdth 125, on `--paper-alt`, `.bleed-full` |
| `<FullBleedPlate>` | `role; caption` — max 2 per case study |
| `<PairFigure>` | `ratio: '4:5'\|'1:1'\|'3:2'; a; b; caption` — ratio enforced by the type; shared caption |
| `<DetailStrip>` | `items: [ImageRole, ImageRole, ImageRole]` — three 1:1 crops at cols 1–4 / 5–7 / 8–10; **cols 11–12 stay empty and carry only a mono note. The empty column is the composition.** |
| `<Sequence>` | `frames: ImageRole[] (3–6)` — one row of 16:9 frames, gaps never larger than the gutter, mono index beneath each |
| `<ProcessPair>` | `role; children` — media cols 1–7, text cols 8–13, max 48ch |
| `<ColourBar>` | `swatches: {hex:string; name?:string}[]` — hard-edged rectangles, 1 column wide, 6 modules tall, hex printed beneath in mono. Documentation, not decoration |
| `<CreditBlock>` | `credits: {label; value?}[]` — omission rule applies |
| `<NextPlate>` | `prev?: Project; next: Project` — `--paper-alt`, `.bleed-full`, titles at `--t-display`/`--t-2`, numbering wraps at the ends |
| `<ExperienceTable>` | `rows: Experience[]; detail?: boolean` — a real `<table>` with `<caption class="sr-only">` |

---

## 6. PAGE COMPOSITIONS

### 6.0 Content contract

```ts
// /content/work.ts
type Scale = 1 | 2 | 3;
type Format = 'key-16x9' | 'wide-21x9' | 'poster-2x3' | 'apparel-4x5' | 'social-1x1' | 'detail-3x2';
type Project = {
  plate: number;            // 01–06 — assigned once, never renumbered, never reused
  slug: string;
  title: string;            // real casing preserved
  client?: string;          // omitted if unknown
  year?: string;            // omitted if unknown — the cell renders EMPTY, never "—"
  scale: Scale;             // → title width + row height
  format: Format;           // → media span + ratio
  disciplines: string[];
  feature?: boolean;        // permits .wide placement
  blocks: CaseBlock[];
};
```

**THE OMISSION RULE, sitewide:** a field with no real value is **absent from the DOM**. Not a dash, not "TBD", not a placeholder string. The table shrinks honestly. The single exception is `<Fillable>`, used only where the designer must supply something himself (his statement, his social handles, his tools list) — it renders a ruled blank so the gap is visibly a slot, not a bug.

The six plates, from real touchpoints only:

| Plate | Title | Client | Year | scale | format |
|---|---|---|---|---|---|
| 01 | RMR 2024 Shanghai Major | SINNERS Esports | 2024 | 3 | `wide-21x9` |
| 02 | SINNERS Esports | SINNERS Esports | 2022 — | 3 | `key-16x9` |
| 03 | League of Legends — Italian tournament | Riot Games | 2024 | 3 | `poster-2x3` |
| 04 | CCT / Winline | — *(omitted)* | *(omitted)* | 2 | `key-16x9` |
| 05 | StratyCS | Matěj Cihlář | *(omitted)* | 2 | `social-1x1` |
| 06 | GMG Hockey | GMG Hockey | *(omitted)* | 1 | `apparel-4x5` |

### 6.1 Homepage `/`

Section order is fixed. **Work comes before words.** Folio numbers print in the rail throughout. Gap column = the authored module step preceding each block.

| # | Gap ≥1200 | Gap <768 | Section |
|---|---|---|---|
| — | `--s-20` | `--s-12` | top of page to the name |
| 00 | — | — | **TITULNÍ STRANA** — title page |
| 01 | `--s-12` | `--s-8` | **First plate**, cropped, no heading |
| 02a | `--s-6` | `--s-4` | Selected plate 2 |
| 02b | `--s-16` | `--s-10` | Selected plate 3 |
| 02c | `--s-8` | `--s-6` | Selected plate 4 |
| 03 | `--s-24` | `--s-16` | **O PRÁCI** — the statement (the long silence precedes it) |
| 04 | `--s-10` | `--s-8` | **PRAXE** — experience |
| 05 | `--s-14`¹ | `--s-10` | **REJSTŘÍK** — index tail |
| — | 0 | 0 | **TIRÁŽ** — the imprint plane starts flush |

¹ `--s-14: calc(var(--baseline)*14)` is added to the scale for this slot only, and is declared in `tokens.css` like every other step.

---

**00 — TITULNÍ STRANA (folio: `TAB. 00`)**

*Desktop ≥1200:* Rail carries `TAB. 00` at the top and `FOL. 01` at the foot. Row A: one mono line flush right across cols 1–12 — `ROČENKA — PORTFOLIO 2022 / 2026`. Row B: `<h1>` `Vítězslav` (cols 1–9) / `Richtr` (cols 1–7), `--t-display`, wght 500, wdth 125%, lh 0.92, tracking −0.032em, hard-broken with `<br>`. **This is the one break:** the block overhangs left into the rail by one gutter, and the full-bleed hairline directly beneath it is `--spot`. The notch figure seats in the same rows, cols 8–12, top edge on the cap of line 1 and bottom edge on the baseline of line 2, `object-fit: cover` over a 16:9 source, no border, no radius, no shadow. Beneath the spot rule, a four-cell mono caption band across cols 1–12: `SENIOR GRAPHIC DESIGNER` · `SINNERS ESPORTS` · `ESPORTS / SPORTS / BRANDING` · `CONTACT@CHILLDESIGN.NET` (a real `mailto:`).

*Mobile <768:* Rail 44–56px carries `TAB.` / `00` stacked. The mono line sits above the name, flush left. The name is two lines at `--t-display` min (56px). The notch **releases to a seat**: the plate sits directly beneath, spanning editorial cols 1–5, its top edge exactly on the name's last baseline, same 16:9 source, same cover crop. The caption band becomes two rows of two cells. First screen therefore contains the name *and* a piece of work, in under 420px of height.

**01 — FIRST PLATE (folio: `TAB. 01`)** — no heading, no label, no "Selected Work". One image, `.bleed-right`, running off the viewport edge. Caption below at cols 8–11 in mono: `01 — RMR 2024 SHANGHAI MAJOR — TOURNAMENT GRAPHICS — 2024`. The whole block is one `<a>` wrapping an `<article>`. *Mobile:* `.bleed-right` **retained**, media cols 1–5, caption cols 1–4 beneath.

**02 — VÝBĚR / SELECTED (folio: `02 — VÝBĚR`)** — three more plates in **Recto / Verso / Wide** order, alternating like recto/verso pages. Each plate: image at its true `aspect-ratio` set inline from data, 1px `--rule` inset to the image width, then the caption block (number `--t-3` mono, title `--t-1` at the width its `scale` declares, 2-column mono spec pairs, unknown fields omitted). Full-bleed hairline between plates. *Mobile:* alternation is preserved at reduced amplitude — recto `1/5`, verso `2/5`, wide `1/5` with `.bleed-left`.

**03 — O PRÁCI (folio: `03 — O PRÁCI / ON THE WORK`)** — one `<RunningText>` block, cols 4–10 (deliberately not starting at col 1; the void on the left is anchored by the rail label). Two paragraphs maximum: the first at `--t-3`, the second at `--t-body`. **Shipped as `<Fillable>` placeholder prose with the comment `{/* STATEMENT — max 2 ¶, written by V.R. in his own voice. Do not write this for him. */}`.** In the rail beside it, the discipline list, one per line, hairline-separated: `BRANDING` / `VIZUÁLNÍ SYSTÉMY` / `ESPORTS & SPORT` / `SOCIÁLNÍ SÍTĚ` / `DRESY & APPAREL` / `THUMBNAILY` / `KAMPANĚ` / `KREATIVNÍ SMĚR` / `3D — BLENDER`. Closed by a `--rule-strong`. *Mobile:* the discipline list reflows beneath the paragraph as a two-column mono block.

**04 — PRAXE (folio: `04 — PRAXE / EXPERIENCE`)** — ground `--paper-alt`, `.bleed-full`. A real `<table>`, `<caption class="sr-only">Praxe / Experience</caption>`, three columns: **YEARS** (tabular mono, cols 1–2) / **ORGANISATION** (grotesk 500, `--t-3`, cols 3–7) / **ROLE** (mono, cols 8–12). Exactly three rows, verbatim, nothing invented:

```
2024 — NYNÍ    SINNERS ESPORTS   Senior Graphic Designer      ← 6px --spot square beside the year
2024           RIOT GAMES        Graphic Designer Assistant / 3D Creative Consultant
2022 — 2024    SINNERS ESPORTS   Junior Graphic Designer
```

Hairline `--rule` above each row, `--rule-strong` below the last. No zebra, no vertical rules, no border around the table. Row height 6 modules. *Mobile:* each row becomes two lines — year + organisation on line 1, role on line 2 in mono — using `display: block` on `<tr>`/`<td>` with the `<th>`s `sr-only`. The table remains a `<table>`.

**05 — REJSTŘÍK (folio: `05`)** — one line: `Úplný rejstřík` at `--t-2` with a mono `→`, underlined in `--rule`, linking to `/work`. In the rail beside it, the mono count `06 TABULÍ`, **computed from the data array** so it can never go stale.

**TIRÁŽ / IMPRINT** — see §6.7.

### 6.2 Work index `/work`

Two views of one dataset, selected by a mono segmented control of two real links. State lives **in the URL only** (`?v=plates`) — server-rendered, shareable, crawlable, SSR-safe. **No `localStorage` for view state.**

Header: `<h1>Rejstřík</h1>` with mono `06 TABULÍ — 2022 / 2026`.

**INDEX VIEW (default)** — a typographic list, no images in flow, and it is the better view on purpose. An `<ol>`; each `<li>` contains exactly one `<a>` laid out on the grid:

| Cell | ≥1200 | 768–1199 | <768 |
|---|---|---|---|
| `NO.` tabular mono | folio rail | folio rail | folio rail |
| `PROJECT` grotesk 500 `--t-3`, width from `scale` | 1–6 | 1–5 | 1–5 |
| `CLIENT` mono | 7–8 | 6–7 | line 2, cols 1–3 |
| `DISCIPLINE` mono | 9–10 | — *(hidden)* | — *(hidden)* |
| `YEAR` tabular mono, right | 11–12 | 8 | line 2, col 4 |

Row heights from `scale`: **3 → 10 modules (90px) · 2 → 8 (72px) · 1 → 7 (63px)**. A column-head row in mono `--ink-50` sits above, `aria-hidden` (the link's accessible name already carries everything), sticky under the masthead with a `--rule-strong` beneath — **this is the route's one break**, hanging one gutter left with a `--spot` hairline.

Hover/focus (identical states): the row's baseline rule and the year turn `--spot` at 0ms; the year shifts right by exactly one gutter over 140ms; and at ≥1200px the project's `thumb-16x9` appears **pinned in the folio rail**, 180px wide, top-aligned to the row, swapped instantly with no transition. Below 1200px no preview renders and nothing is lost.

**PLATES VIEW (`?v=plates`)** — images placed by fact. Span is derived from `format`, never chosen ad hoc:

| `format` | ratio | span ≥1200 | 768–1199 | <768 |
|---|---|---|---|---|
| `wide-21x9` | 21:9 | 12 | 8 | 4 |
| `key-16x9` | 16:9 | 8 | 6 | 4 |
| `detail-3x2` | 3:2 | 6 | 4 | 4 |
| `poster-2x3` | 2:3 | 4 | 3 | 2 |
| `apparel-4x5` | 4:5 | 4 | 3 | 2 |
| `social-1x1` | 1:1 | 3 | 2 | 2 |

`grid-auto-flow: row`, **dense disabled** (dense would lie about sequence). A row that cannot fit the next item leaves its remainder empty and a full-bleed hairline closes it. The ragged right edge is a true report on the shape of the work. The last plate of the first row overhangs the right margin by one gutter — **this view's one break**.

**FILTERS** — mono chips, left-aligned, no pills, no rounding: `VŠE / ESPORTS / BRANDING / APPAREL / THUMBNAILY / 3D / SOCIÁLNÍ SÍTĚ`. Real `<a href="/work?d=…">` links, filtered server-side in the RSC from `searchParams`. Zero client JS. Active chip in `--spot` with a 1px spot underline. A discipline with zero published plates is not rendered. **Plate numbers never renumber on filter** — plate 04 is plate 04 forever, which is what makes this a catalogue rather than a list. The count line in the rail updates and is an `aria-live="polite"` region.

**SORT** is fixed: reverse chronological, then by plate number. There is no sort control; the editor chose the order, and that is the job. **Empty state:** one mono line, `ŽÁDNÉ TABULE — 00`. No illustration, no apology.

### 6.3 Case study `/work/[slug]`

Rendered from `blocks: CaseBlock[]` in the project's data file. **Exactly eleven block kinds exist. Nothing else may be invented:**

```ts
type CaseBlock =
  | { kind:'head';     notch?: boolean }
  | { kind:'spec';     items: SpecItem[] }
  | { kind:'text';     dropline?: string; paragraphs: string[] }   // 1–3 ¶, fillable
  | { kind:'note';     anchor: string; text: string }
  | { kind:'fullbleed';role: ImageRole; caption: string }          // max 2 per page
  | { kind:'pair';     ratio:'4:5'|'1:1'|'3:2'; a: ImageRole; b: ImageRole; caption: string }
  | { kind:'strip';    items: [ImageRole,ImageRole,ImageRole]; note: string }
  | { kind:'sequence'; frames: ImageRole[] }                       // 3–6, for thumbnail sets
  | { kind:'process';  role: ImageRole; text: string }
  | { kind:'colour';   swatches: {hex:string;name?:string}[] }
  | { kind:'specimen'; text: string; caption: string }             // carries .break, max 1
```

`head` is always first; `<NextPlate>` and the shared imprint always close. **No project uses all eleven.** A project with two images uses three blocks and stops — thinness is shown honestly rather than padded.

Composition examples (binding): RMR 2024 Shanghai Major → `[head(notch), spec, text, fullbleed, specimen, pair, colour, text, sequence, next]`. StratyCS → `[head, sequence, spec, text, next]`. GMG Hockey → `[head, pair, spec, colour, next]`.

*Desktop:* `head` title cols 1–9 at `--t-1` (width from `scale`), spec cols 9–13, text on `.measure` (3–9) over `--paper-white`, notes in the rail. *Mobile:* head cols 1–5, spec stacks beneath it, text cols 1–5, notes reflow beneath their anchor, `pair` becomes two stacked images with the second still offset down by 12 modules (asymmetry retained), `strip` becomes 2+1 with the empty slot preserved as the composition.

Heading order is enforced: `<h1>` is the plate title (`head`); every captioned block uses `<h2>` where it has a heading and `<figcaption>` where it does not. `<figure>`/`<figcaption>` on every image block without exception.

### 6.4 About `/info`

Folio `00 — INFO`. Composition: a portrait plate (4:5) at cols 9–13 overhanging the right margin by one gutter — **the route's one break** — with the statement at `.measure` beside it; then **SCHOPNOSTI / CAPABILITIES** as three mono columns with hanging index numbers (`OBORY` from the real discipline list · `NÁSTROJE`, shipped as `<Fillable>` ruled blanks · `JAZYKY` = `ČEŠTINA`, `ENGLISH`); then `<ExperienceTable detail>` with a one-line fillable description per row; then the imprint. *Mobile:* the portrait sits first at cols 1–5 with `.bleed-right` retained, the three capability columns become one, and the table degrades as in §6.1.

### 6.5 Experience

There is no `/experience` route. `<ExperienceTable>` renders from one source (`/content/experience.ts`) in two places — compact on `/`, with fillable role descriptions on `/info`. The three rows are the supplied timeline, verbatim, forever. **No fourth row may be added without a real job behind it.**

### 6.6 Contact

There is no contact route and no contact form. Contact is the imprint plane at the foot of every route, plus the mailto in the masthead nav. `contact@chilldesign.net` is the largest element on the page after the name: `--t-2` in the imprint, `--t-display` at the foot of `/info`, **lowercase as written** (it is a literal string and must never be transformed), a real `mailto:`.

### 6.7 Imprint / TIRÁŽ (shared)

Ground `--paper-alt`, `.bleed-full`, top `--rule-strong`.
*Left:* `contact@chilldesign.net` at `--t-2`, mailto. Beneath it, social slots as `<Fillable>` ruled blanks — `INSTAGRAM`, `X`, `BEHANCE`, `LINKEDIN` — so the designer sees exactly where to type; a row with a value renders as a link, a row without renders as a ruled blank.
*Right:* mono colophon at `--t-meta`, five lines: `SAZBA: ARCHIVO & IBM PLEX MONO` · `NEXT.JS 15 — BEZ SLEDOVÁNÍ / NO TRACKING` · `BARVY: #EFECE3 / #111110 / #B82613` · a real `<button aria-pressed>` reading `MŘÍŽKA — KLÁVESA G / GRID` · `© 2026 VÍTĚZSLAV RICHTR`.
*Bottom right, alone:* `FOL. 01` — and the edition line, `VYD. MMXXVI — TISK <build date>`, generated at build time from the git commit date. Real, unfakeable, zero runtime cost.

### 6.8 404

Folio `TAB. ——`, hanging one gutter left with a `--spot` hairline — **the route's one break**. One `<h1>` at `--t-1`: `Tato tabule v ročence není.` One mono line beneath: `THIS PLATE IS NOT IN THE ANNUAL — 404`. One link at `--t-2`: `Rejstřík →`. Then the imprint. No illustration, no apology copy, no search box.

---

## 7. NAVIGATION

### 7.1 Desktop (≥768px)

`<Masthead>` is **static, not sticky** — it scrolls away like a running head. Height 48px, `.bleed-full` bottom hairline `--rule-strong`. Three mono zones on the grid:

- **Left (cols 1–4):** `VÍTĚZSLAV RICHTR` — mono uppercase. There is no logo. **The name is the mark.**
- **Centre (cols 5–8):** `GRAFICKÝ DESIGNÉR — ČESKÁ REPUBLIKA` (hidden below 1024px).
- **Right (cols 9–12):** nav — `PRÁCE` · `INFO` · `KONTAKT` (the last a `mailto:`). At ≥1200px a fourth micro-zone beneath: `VYD. MMXXVI · FOL. NN`.

### 7.2 Mobile (<768px)

One 44px row: name left at `--t-micro`, nav right as three `--t-micro` mono links. **No hamburger, no drawer, no overlay menu.** Three links at 10px with +0.12em tracking measure ~150px and fit at 320px. Each link gets `padding-block: 16px` and `min-height: 44px` for touch, with `margin-block: -16px` so the bar stays 44px tall.

### 7.3 States

| State | Treatment |
|---|---|
| Rest | mono 400, `--ink-50` |
| Hover / focus-visible | `--ink`, 1px `--rule` underline wiping in from the left (180ms) |
| **Current route** | mono 500, `--spot`, preceded by a 6×6px filled `--spot` square. **Colour cuts — 0ms.** `aria-current="page"` |
| Focus ring | §10.2, appears instantly |

### 7.4 What replaced the clock — and why

Every direction in the exploration carried a live Prague clock. It is cut. Reasons: it is a standing runtime cost (a timer that never idles), it is the single most-replicated marker of this exact genre, and it is not information anyone needs. In its place the masthead and the imprint carry the **edition and impression** — `VYD. MMXXVI — TISK 2026-09-17` — generated from the build commit date at compile time. True, specific, printerly, and it costs zero bytes of client JavaScript. The location fact survives as static text: `ČESKÁ REPUBLIKA`.

### 7.5 Persistent identifier

The **folio rail** is the persistent identifier: on every route, at every breakpoint, a fixed rail down the left edge carrying the plate number, the section mark and `FOL. NN` at its foot. No logo, no watermark, no wordmark lockup. Someone who sees two screenshots of this site knows they are the same object because of the rail.

### 7.6 The grid overlay

Press **`G`** anywhere, or use the labelled `<button aria-pressed>` in the imprint. A fixed overlay draws the columns in `--spot-12` and baseline lines in `--spot-06`, with a mono legend bottom-left reading `12 COL / 24 GU / 9 PX BASE` — **read from the live tokens, not typed**.

**It is provably the real grid:** the overlay renders `<div class="sheet grid-overlay" aria-hidden="true" inert>` with `--cols` empty `<i>` children. It uses the *same* `.sheet` class and the *same* `--folio/--cols/--gutter/--margin/--baseline` custom properties as the page. Baselines are `repeating-linear-gradient(to bottom, var(--spot-06) 0 1px, transparent 1px var(--baseline))`. **If the overlay ever needs a single hard-coded value, the overlay is not wrong — the layout is. Fix the layout.**

Key guard (mandatory): ignore if `e.metaKey || e.ctrlKey || e.altKey || e.shiftKey`, if `e.isComposing`, or if `document.activeElement` matches `input, textarea, select, [contenteditable]`. State persists in `localStorage["rocenka.grid"]` (the only `localStorage` key on the site) inside a `try/catch`. Toggle announced by an `sr-only` `aria-live="polite"` region: "Mřížka zapnuta / Grid on". `pointer-events: none`, `inert`, hidden entirely under `forced-colors: active`. Roughly 40 lines of CSS, 20 of JS, zero cost when off.

---

## 8. IMAGERY

### 8.1 The drop-in mechanism

The designer never overwrites a generated file. He drops **one master per role** into `/source/plates/<slug>/<role>.{png|jpg|tif}` at or above the declared pixel size. The build script `/scripts/plates.mjs` then:

1. For each `(slug, role)` in `/content/work.ts`, look for a master in `/source/`.
2. If a master exists → derive every width and format from it.
3. If no master exists → **draw the placeholder** (§8.3) at the same ratio and derive identically.
4. Write to `/public/plates/<slug>/<role>-<width>.<ext>`.

The day real files land, nothing in the codebase changes. Generated artwork is deterministic, seeded from `hash(slug + role)`, so builds are reproducible and re-rendering never shuffles anything.

### 8.2 Roles, ratios, paths, widths

| Role key | Ratio | Master px | Emitted widths | Path | Used by |
|---|---|---|---|---|---|
| `key-16x9` | 16:9 | 2560×1440 | 1280, 1920, 2560 | `/plates/<slug>/key-16x9-<w>.{avif,webp}` | Plate, FullBleedPlate, ProcessPair |
| `wide-21x9` | 21:9 | 2560×1097 | 1280, 1920, 2560 | `/plates/<slug>/wide-21x9-<w>.*` | feature plates, FullBleedPlate |
| `poster-2x3` | 2:3 | 1600×2400 | 800, 1600 | `/plates/<slug>/poster-2x3-<w>.*` | tournament poster / matchday |
| `apparel-4x5` | 4:5 | 1600×2000 | 800, 1600 | `/plates/<slug>/apparel-4x5-<w>.*` | jersey / apparel, PairFigure |
| `social-1x1` | 1:1 | 1400×1400 | 700, 1400 | `/plates/<slug>/social-1x1-<w>.*` | social kit, PairFigure |
| `detail-3x2-01…03` | 3:2 | 1800×1200 | 900, 1800 | `/plates/<slug>/detail-3x2-01-<w>.*` | DetailStrip |
| `frame-16x9-01…06` | 16:9 | 1280×720 | 640, 1280 | `/plates/<slug>/frame-16x9-01-<w>.*` | Sequence (StratyCS thumbnail sets) |
| `thumb-16x9` | 16:9 | 1280×720 | 360, 720 | `/plates/<slug>/thumb-16x9-<w>.*` | index rail preview (separate, small file) |
| `notch-16x9` | 16:9 | 2560×1440 | 1280, 2560 | `/notch/title-16x9-<w>.*` | title page notch (site-level, not per project) |
| `og` | 1.91:1 | 1200×630 | 1200 | `/og/<slug>-1200x630.png` | social card |

### 8.3 What the generated placeholders must look like

**This is the commission, not the CSS.** If the plates come out as timid Swiss abstraction the whole site greys out and reads as a gallery catalogue that happens to contain CS2 graphics. They must read as credible esports/sports keyart at a glance.

**Governing decision: the plates are the only dark mass on the page.** Ground is `#111110` (ink) with `#EFECE3` (paper) type and exactly one `#E0331A` element. That is how real tournament keyart will look when it lands, so the page is designed for the real files from day one — and it gives the light, quiet page the contrast it needs without introducing a colour.

Per-role composition grammar, all numeric, all seeded:

- **`key-16x9` / `wide-21x9` (tournament keyart):** a full-bleed diagonal cut field at **18°** dividing the frame at 38%/62%; an oversized tabular numeral pair (a match number, `01`–`24`) at **58% of frame height** in Archivo 500 at wdth 125, paper on ink, bottom-left, baseline on the lower third; a stacked team-tag lockup in mono uppercase at 2.4% of frame height, top-right, with a 1px rule above it; a **halftone dot field** (dot pitch 9px, 22% coverage, 18° screen angle) filling the upper cut field; **registration crosses** (14px arms, 1px) at all four corners inset 2.2% and one **crop mark** pair per edge, in `--spot-bright`; exactly one spot element — either the numeral's counter or a 6px×38% vertical bar at x=88%.
- **`poster-2x3` (matchday poster):** a three-band vertical structure (12% / 64% / 24%); centre band carries an ink-trap geometric form built from 4–7 hard-edged polygons; date and round label in mono uppercase along the lower band on a 1px rule; a bracket diagram (8 lines, 1px) ghosted at 14% opacity behind the centre form.
- **`apparel-4x5` (jersey):** a flat front-panel silhouette drawn as a 9-point polygon; a **roster numeral** at 46% of frame height in Archivo 500 wdth 125; a chest wordmark slot in mono; two diagonal 18° stripes at 4% frame width; spot appears only as the numeral's outline.
- **`social-1x1` (social tile):** a 4×4 modular field, one cell knocked out for a mono caption, one cell in `--spot-bright`, one cell carrying a halftone, remaining cells in ink at 3 tonal steps (100%, 86%, 72%).
- **`detail-3x2` (crop):** a magnified fragment of the corresponding keyart grammar — a numeral counter, a corner registration cross, a halftone edge — cropped so the subject is partial. Details must look like crops, not like small posters.
- **`frame-16x9` (thumbnail set):** high-contrast, one huge word or numeral per frame at 62% frame height, a hard diagonal, a face-shaped silhouette knockout at frame-right, mono caption bar bottom-left. These must survive at 180px wide — test each one downscaled to 180px before committing the generator.
- **`notch-16x9` (title page):** the most typographic of all of them — a full-frame Archivo numeral or letterform, cropped by the frame, with one registration cross and one spot element. **Notch-safe constraint:** it is displayed with `object-fit: cover` in boxes ranging from **1.5:1 to 4:1** (desktop) and around **1.78:1** (mobile), so the composition must remain legible under a centre crop from 16:9 to 4:1. No lockup may sit within 12% of the top or bottom edge.

**Banned in generated artwork:** photography, faces as photographs, gradients of any kind, glows, bevels, drop shadows, lens flares, hexagon shards, neon, more than one hue beyond ink/paper/spot.

### 8.4 Markup contract

```html
<picture>
  <source type="image/avif" srcset="/plates/<slug>/key-16x9-1280.avif 1280w, …-2560.avif 2560w" sizes="…">
  <source type="image/webp" srcset="…">
  <img src="/plates/<slug>/key-16x9-1280.webp" width="2560" height="1440"
       loading="lazy" decoding="async" alt="…">
</picture>
```

- **Every** `<img>` carries explicit `width`/`height` **and** the well carries `aspect-ratio` from data, so CLS is structurally impossible.
- `loading="lazy"` and `decoding="async"` on everything **except** the title-page notch, which is `loading="eager"`, `fetchpriority="high"`, and preloaded in `<head>`.
- The well is `--paper-alt` so nothing flashes white before decode.
- `alt` is a real sentence describing the artwork's role, never the filename, never empty on a content image, and `alt=""` only on a `<figure>` whose `<figcaption>` already names it.
- `sizes` is declared per role and per breakpoint in `/lib/sizes.ts` — never `100vw` as a lazy default.

---

## 9. CURSOR

**No custom cursor. No cursor follower. No magnetic anything. No cursor-attached preview.** Native cursors only:

| Context | Cursor |
|---|---|
| Everything | `default` |
| Any link or button | `pointer` |
| An `<img>` inside a link to a plate (index plates view, homepage plates) | `crosshair` — a loupe over a proof sheet |
| A `<figure>` inside a case study that is not a link | `default` |
| Text | `text` (never overridden) |

```css
@media (hover: none), (pointer: coarse) { .plate a img { cursor: auto; } }
```

**Touch-device behaviour.** Every hover-only state also exists on `:focus-visible`, so keyboard and mouse see identical pages. On touch: the index rail preview does not render at all (below 1200px it never exists); `:active` on an index row turns its rule and year `--spot` so a tap is acknowledged; all targets are ≥44×44px (index rows are 63–90px; nav links are padded to 44px). No hover-dependent information exists anywhere on the site — the only thing hover adds is a preview thumbnail, and the index is designed to be complete without it.

---

## 10. ACCESSIBILITY & PERFORMANCE CONTRACT

These are the rules an implementer must not break. Each is checkable.

### 10.1 Semantics

1. Exactly one `<h1>` per route. Heading order never skips a level. Homepage: `h1` = Vítězslav Richtr → `h2` = section labels → `h3` = plate titles.
2. The experience timeline is a real `<table>` with `<caption class="sr-only">` and `<th scope="col">`. At mobile it remains a `<table>`.
3. The work index is an `<ol>`; each `<li>` contains exactly **one** `<a>` (one tab stop per row). The visible column-head row is `aria-hidden="true"`.
4. Every image block is `<figure>` + `<figcaption>`. Decorative marks are `aria-hidden`.
5. Filters are real `<a href>` links, server-filtered. The result count is `aria-live="polite"`.
6. Language: `<html lang="cs">`, with `lang="en"` on English prose blocks and `lang="cs"` on Czech strings inside English contexts.
7. Skip link first in the DOM, targeting `#obsah`.
8. `<GridOverlay>` is `aria-hidden` + `inert`; its toggle is a `<button aria-pressed>`; its state change is announced via an `sr-only` live region.

### 10.2 Focus

```css
:focus-visible{
  outline: 2px solid var(--spot);
  outline-offset: 3px;
  box-shadow: 0 0 0 4px var(--paper);   /* the halo — keeps the ring visible over any image */
}
```

`outline: none` without an equivalent replacement is a build failure. Focus order follows DOM order. No focus trap exists anywhere (there are no modals, no drawers, no overlays with focusable content).

### 10.3 Contrast — the audited numbers

| Pair | Ratio | Verdict |
|---|---|---|
| `--ink` on `--paper` | 15.9:1 | AAA |
| `--ink-70` on `--paper` | 8.2:1 | AAA |
| `--ink-50` on `--paper` (11px mono) | 5.4:1 | AA, with margin |
| `--spot` on `--paper` | 5.3:1 | AA all sizes |
| `--paper` on `--spot` (`::selection`) | 5.3:1 | AA |
| `--rule-strong` on `--paper` (structural) | 3.8:1 | AA non-text |
| `--spot-bright` on `--paper` (graphic marks) | 3.8:1 | AA non-text |
| `--rule` on `--paper` (decorative only) | 1.9:1 | **not load-bearing by rule** |
| Dark: `--ink` / `--paper` | 14.8:1 · `--ink-50` 5.1:1 · `--spot` 5.0:1 | AA+ |

Any hairline that is the **sole carrier of meaning** must be `--rule-strong` or `--spot`. `--rule` may only separate items that are already identifiable by their own text.

### 10.4 Motion & input

`prefers-reduced-motion: reduce` is honoured per §4.2 and §4.3. Nothing becomes unavailable — only still. `forced-colors: active` handled per §1.5. Every interactive state reachable by hover is reachable by keyboard, and the two render identically.

### 10.5 Performance budgets — hard ceilings

| Metric | Ceiling |
|---|---|
| HTML per route (gzip) | 18 KB |
| CSS, entire site (gzip) | 22 KB |
| JS on `/` (gzip) | 22 KB |
| JS on `/work` (gzip) | 26 KB |
| Webfonts, all four files | 95 KB |
| Largest single image (2560px AVIF) | 180 KB |
| Index preview thumbnail | 28 KB |
| Third-party requests | **0** |
| LCP (Moto G4, 4G throttle) | ≤ 1.6 s |
| CLS | **0.00** |
| INP | ≤ 120 ms |
| TBT | ≤ 100 ms |
| Lighthouse (mobile) | Perf ≥ 95, A11y 100, Best Practices 100, SEO 100 |

### 10.6 Non-negotiable engineering rules

1. **No `setInterval` anywhere.** No timer that never idles.
2. **No scroll event listener anywhere.** All observation is one shared `IntersectionObserver` that unobserves on fire.
3. **Reveals default to their final state in CSS.** JS confirms; it never creates. With JS disabled the site is complete.
4. `html { overflow-x: clip; scrollbar-gutter: stable; }` so `.bleed-full` cannot cause horizontal scroll.
5. No analytics, no tracking pixels, no cookies, no consent banner — there is nothing to consent to, and the colophon says so.
6. `font-variation-settings`, `Math.random()`, `nth-child` used for visual variety, and animation of any font axis are all banned by lint.
7. Every route is statically rendered. The only dynamic input is `searchParams` on `/work`.
8. The only `localStorage` key is `rocenka.grid`; every read and write is wrapped in `try/catch` and the page renders correctly when it throws.

---

## 11. WHAT WOULD MAKE THIS FAIL

Five ways an implementer can ruin this. Each is the failure mode of a specific decision above.

**1. Timid plates.** The single largest risk. If the procedurally generated artwork comes out as tasteful grey Swiss abstraction instead of credible, high-contrast, ink-ground esports keyart with oversized numerals and a hard diagonal, the whole page greys out and the site reads as a design-school catalogue that happens to contain CS2 graphics — the exact failure the quiet container was built to avoid. **The plates are the commission; the CSS is the easy part.** Every generated plate is reviewed at 180px, at 800px and full bleed before it ships, and if a role reads as decoration rather than as a poster, the generator is rewritten, not the layout.

**2. Letting the accent leak.** One filled red button, one red panel, one glow, one second hue added casually in six months, and the restraint collapses. The eight permitted uses in §1.4 are enforced by a stylelint rule that fails the build, not by good intentions. Likewise **the one break**: a second `.break` on a route turns a rule into an inconsistency and the whole game with the reader is over. `<Break>` throws in development for exactly this reason.

**3. Amputating the rail on mobile.** The folio rail is the site's identity and it is a fixed-width track at every breakpoint for that reason. If an implementer "simplifies" it below 768px into a mono line above each block — which is what the original direction did, and what half the audience would have seen — the site loses its structural idea on the majority of visits and becomes an ordinary, competent, forgettable editorial portfolio. The rail is never zero-width. Ever.

**4. Animating type, or adding a standing cost.** Easing the width axis, fading headlines up, scaling images on hover, adding a marquee, adding a clock, adding a scroll listener, adding a preloader. Each one is individually defensible and collectively fatal: the thesis is that the words are already printed and only the press marks arrive. The width axis in particular is declared data — ease it and you get a per-frame relayout of the largest element on the page, with no library available to rescue it and no way to keep the notch's cap-to-baseline alignment while the metrics move.

**5. Writing his voice for him, or inventing a fact.** The statement, the case-study prose, the tools list and the social handles ship as visibly ruled blanks because they must be written by Vítězslav in his own flat, dry voice. AI-written filler in those slots is worse than empty slots — a site that is 100% system and 0% person has no decoration to hide behind and tells a hiring director nothing about who they would be hiring. And the omission rule is absolute: an unknown client, year or credit is **absent from the DOM**. Not a dash, not a guess, not a plausible-sounding award. A catalogue with honest gaps is a catalogue. A catalogue with invented entries is worthless.