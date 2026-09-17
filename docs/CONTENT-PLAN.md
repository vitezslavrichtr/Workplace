# Content Architecture & Copy — Vítězslav Richtr

---

## 1. Project data model

### Shape

```ts
// src/lib/types.ts

export type AspectRatio =
  | '16:9'   // keyart, thumbnails, stream overlays, wide layouts
  | '3:2'    // general work shots, index covers
  | '1:1'    // social post / IG feed
  | '4:5'    // IG portrait, apparel flatlay
  | '9:16'   // story / vertical, mobile-first tournament assets
  | '2:3'    // poster, print-idiom keyart
  | '5:4';   // occasional editorial crop

export type ImageRole =
  | 'cover'      // index tile + case-study hero. REQUIRED, exactly one per project
  | 'keyart'     // the hero graphic, tournament/matchday
  | 'poster'     // vertical print-idiom piece
  | 'social'     // single social post
  | 'socialSet'  // grid of posts, shown 2–4 up
  | 'thumbnail'  // YouTube thumbnail
  | 'apparel'    // jersey / merch
  | 'render'     // 3D / Blender output
  | 'detail'     // type detail, lockup, grid, colour breakdown
  | 'process';   // sketch, wireframe, iteration, build screenshot

export interface ProjectImage {
  /** Fixed path so real files can be dropped over the generated placeholder. */
  src: string;            // /images/work/<slug>/<nn>-<role>.webp
  alt: string;            // REQUIRED. Written, never derived from filename.
  ratio: AspectRatio;
  role: ImageRole;
  caption?: string;       // optional, mono, small
  /** true = breaks the text column and bleeds to viewport edges */
  fullBleed?: boolean;
  /** Placeholder generator seed — dropped once real art lands. */
  seed?: number;
}

export type Block =
  | { kind: 'text'; body: string }                                  // 1–3 paragraphs, markdown-lite
  | { kind: 'heading'; level: 2 | 3; text: string }                 // section breaks inside the case study
  | { kind: 'image'; image: ProjectImage }
  | { kind: 'imagePair'; images: [ProjectImage, ProjectImage]; align?: 'top' | 'bottom' | 'offset' }
  | { kind: 'imageGrid'; images: ProjectImage[]; columns: 2 | 3 | 4 }
  | { kind: 'quote'; text: string; attribution?: string }           // only his own words, or none
  | { kind: 'list'; title?: string; items: string[] }               // deliverables, formats shipped
  | { kind: 'specs'; entries: { term: string; value: string }[] }   // mono key/value: formats, sizes, tools
  | { kind: 'note'; body: string }                                  // small dry aside, mono, indented
  | { kind: 'divider' };                                            // a rule + optional numeral

export type LayoutVariant =
  | 'standard'   // text column left, images break right
  | 'wide'       // full-width keyart first, tight text block after
  | 'sequence'   // image-dominant, minimal text — for thumbnail/social volume work
  | 'document';  // text-dominant, images as small plates — for systems/branding

export interface Project {
  slug: string;
  title: string;
  client: string;
  /** Free string, not number — supports "2024 — now" and "TBC". */
  year: string;
  role: string[];
  categories: string[];
  /** 1–2 sentences. Used on the index, the meta head and the case-study lede. */
  summary: string;
  /** Ordered, arbitrary length. The whole case study lives here. */
  blocks: Block[];
  cover: ProjectImage;
  gallery: ProjectImage[];      // everything not already placed in blocks; optional trailing grid
  credits?: { role: string; name: string }[];
  links?: { label: string; href: string }[];
  featured: boolean;
  layout: LayoutVariant;
  /** Manual index. Lower = earlier. Index order is authored, not chronological. */
  order: number;
  /** Set true while a project is a structural stub awaiting real facts. */
  draft?: boolean;
}
```

### Notes on the model

**Ordering / prev–next.** Projects live in a single `projects.ts` array, sorted once by `order` at module scope and exported as `orderedProjects`. `getProjectNeighbours(slug)` returns `{ prev, next }` by index, wrapping at both ends so the last project leads back to the first — a portfolio of 7 should never dead-end. The neighbour object carries only `slug`, `title`, `client`, `year` and `cover`, so the footer nav doesn't pull whole case studies into the payload.

**Why blocks and not fixed sections.** Different projects justify different amounts of talking. The SINNERS system deserves paragraphs; the StratyCS thumbnails deserve a wall of images and forty words. A fixed `{ challenge, solution, result }` template would force him to write filler for the image-heavy ones — which is exactly how portfolios end up sounding like case-study generators.

**`specs` is the honest-metadata block.** Mono, two columns, no prose. `Formats shipped`, `Tools`, `Deliverables`, `Duration`. Where he doesn't know or can't say, the row is deleted, not faked.

**Image paths.** Every image resolves to `/public/images/work/<slug>/<nn>-<role>.webp`, zero-padded, sequential. The procedural generator writes to those exact paths at the declared ratio. Dropping a real export over the file is the entire handover.

**Alt text rule.** `alt` is required at the type level. Decorative-only images don't exist here — a portfolio image that carries no information shouldn't be on the page. Alt text describes the artefact and what's on it ("Vertical matchday poster, black ground, player cut out at the waist, opponent tags stacked in mono type down the right edge"), not "graphic design work".

**Aspect ratios needed by this direction, in order of volume:** `16:9` (thumbnails, keyart, overlays), `2:3` (posters), `1:1` (social), `4:5` (apparel, IG portrait), `9:16` (stories/vertical), `3:2` (covers, general). Every `ProjectImage` declares its ratio so the CSS reserves the box before load — no layout shift, no JS measuring.

---

## 2. Curated project list

Seven projects. Ordered for narrative, not chronology: the in-house system first (it's the deepest and most his), then the two biggest names, then volume work, then the physical/3D end.

Everywhere below, **[FILL]** marks a field I refuse to guess. Those are real gaps, not placeholders for flavour.

---

### 01 — `sinners-esports-system`
- **Title:** SINNERS Esports — Visual System
- **Client:** SINNERS Esports
- **Year:** 2022 — now
- **Role:** Junior Graphic Designer (2022–2024), Senior Graphic Designer (2024–now)
- **Categories:** Branding, Visual systems, Social media, Esports
- **Featured:** yes · **Layout:** `document` · **Order:** 1
- **Summary:** Two and a half years inside one org, building the thing that has to hold every night there's a match. Roster reveals, matchday, results, send-offs, merch — same grammar, different result.
- **Visual material:** the lockup and its clear space; the grid the posts are built on; a type specimen with Czech diacritics set large; a 3×3 of social posts showing the same template surviving a win, a loss and a signing; one full-bleed matchday keyart.
- **[FILL]** The org's exact palette values and whether the accent is his or inherited. **[FILL]** Which parts of the system he authored vs. maintained. **[FILL]** Whether there's a written brand guide he can show a spread from.

---

### 02 — `rmr-2024-shanghai-major`
- **Title:** RMR 2024 — Shanghai Major
- **Client:** **[FILL]** — confirm whether this was team-side (SINNERS) or for the tournament/organiser
- **Year:** 2024
- **Role:** Graphic Designer
- **Categories:** Esports, Tournament graphics, Campaign design, CS2
- **Featured:** yes · **Layout:** `wide` · **Order:** 2
- **Summary:** Graphics for the road to the Shanghai Major. Qualification runs are a bad brief on purpose — you build the whole set before you know who's still in it.
- **Visual material:** the qualification keyart at 16:9; a vertical poster cut of the same art; a bracket/standings frame; a stories-format set showing the same art surviving a 9:16 crop.
- **[FILL]** Exact deliverable list and formats shipped. **[FILL]** Whether any of it ran on broadcast. **[FILL]** Collaborators and who art-directed.

---

### 03 — `riot-games-lol-italy`
- **Title:** League of Legends — Italian Tournament
- **Client:** Riot Games
- **Year:** 2024
- **Role:** Graphic Designer Assistant, 3D Creative Consultant
- **Categories:** Esports, 3D, Tournament graphics, Creative direction
- **Featured:** yes · **Layout:** `standard` · **Order:** 3
- **Summary:** Assisted on graphics for a Riot Games League of Legends tournament in Italy, and consulted on the 3D side. Working to somebody else's IP bible is its own skill — you get a very narrow lane and you learn to move inside it.
- **Visual material:** 3D renders / set-piece studies; a wireframe-to-render pair showing the Blender stage; one finished keyart; a type-in-context detail.
- **[FILL]** The tournament's actual name and dates. **[FILL]** What the 3D consultancy covered — stage, trophy, keyart props, broadcast elements? **[FILL]** Which agency or team he worked under. **[FILL]** What's publishable vs. NDA. This one needs his sign-off before it goes live.

---

### 04 — `cct-winline`
- **Title:** CCT / Winline
- **Client:** CCT, Winline
- **Year:** **[FILL]**
- **Role:** Graphic Designer
- **Categories:** Esports, Tournament graphics, Campaign design, Partner branding
- **Featured:** no · **Layout:** `standard` · **Order:** 4
- **Summary:** Tournament and partner graphics for CCT and Winline. Two logos in the same lockup, both of them convinced they're the primary one — most of the job is hierarchy.
- **Visual material:** the co-branded lockup at several sizes; a matchday/announcement post; a wide keyart; a mono spec plate listing the sizes shipped.
- **[FILL]** Whether CCT and Winline were one engagement or two — if two, split this into separate entries. **[FILL]** Year(s). **[FILL]** Whether this came through SINNERS, freelance, or an agency.

---

### 05 — `stratycs-thumbnails`
- **Title:** StratyCS — Thumbnails
- **Client:** StratyCS (Matěj Cihlář)
- **Year:** **[FILL]** — ongoing
- **Role:** Graphic Designer (freelance)
- **Categories:** Thumbnails, Social media, CS2, Digital design
- **Featured:** yes · **Layout:** `sequence` · **Order:** 5
- **Summary:** Ongoing thumbnails for Matěj Cihlář's StratyCS. A thumbnail is read in under a second, at the size of a stamp, against a feed of other people's thumbnails. Everything else is secondary to that.
- **Visual material:** a dense grid of 9–12 thumbnails at 16:9 — volume is the argument here; one blown up full-bleed so the type and cut-out craft is visible; a small plate showing the same thumbnail at real feed size next to the full-size version.
- **[FILL]** Start date and roughly how many have shipped. **[FILL]** Whether any performance data exists — and if it doesn't, we claim nothing. No invented CTR.

---

### 06 — `sinners-apparel`
- **Title:** SINNERS — Jersey & Apparel
- **Client:** SINNERS Esports
- **Year:** **[FILL]**
- **Role:** Graphic Designer
- **Categories:** Apparel, Jersey design, Branding, Merchandise
- **Featured:** no · **Layout:** `standard` · **Order:** 6
- **Summary:** Jersey and apparel design for SINNERS. Screen work forgives a lot; fabric doesn't. Sponsor placement, seams, print limits and the fact that a real person has to wear it in front of a camera all decide the layout before you do.
- **Visual material:** flat front/back technical views at 4:5; a detail crop of the sleeve and sponsor block; the sponsor-placement diagram as a mono-annotated flat; a hanging or on-body shot **[FILL — needs real photography, no stock]**.
- **[FILL]** Which seasons/drops. **[FILL]** Manufacturer and how much of the production spec was his. **[FILL]** Whether it went to retail or players only.

---

### 07 — `gmg-hockey`
- **Title:** GMG Hockey
- **Client:** GMG Hockey
- **Year:** **[FILL]**
- **Role:** Graphic Designer
- **Categories:** Sports, Branding, Social media, Apparel
- **Featured:** no · **Layout:** `standard` · **Order:** 7
- **Summary:** Work for GMG Hockey — the same problems as esports with a different sport underneath. Hockey has a longer visual memory than CS2, so the type has to sit a bit heavier.
- **Visual material:** a matchday/announcement post at 1:1; a vertical poster; a mark or wordmark detail; an apparel or kit application if one exists.
- **[FILL]** Scope — was this branding, social, apparel, or all three? **[FILL]** Year(s). **[FILL]** Whether it's an ongoing relationship.

---

**Deliberately not included:** a standalone "3D / Blender" project. The 3D work is real but it's currently a *capability*, not a case study — it appears inside `riot-games-lol-italy` where it was actually commissioned. If he has a self-directed render series he's happy to show, it becomes entry 08 (`layout: 'sequence'`, `featured: false`) and the model already supports it. Until then, an empty "3D Studies" page is worse than no page.

---

## 3. Homepage intro copy

> **Vítězslav Richtr**
>
> Graphic designer — esports, sports, branding. Czech Republic.
>
> I design for teams and tournaments. Brand systems, jerseys, tournament graphics, thumbnails. Senior graphic designer at SINNERS Esports since 2024; freelance around it. Most of what I make is looked at for one second on a phone, next to eleven other things — that's the actual brief, so that's what I design against.

*Alternate short discipline line if the layout needs fewer characters:* `Esports & sports graphic design — Czech Republic`

---

## 4. About page copy

*(198 words)*

> I'm a graphic designer from the Czech Republic. I work in esports — mostly Counter-Strike, some League, some hockey.
>
> I started at SINNERS Esports in 2022 as a junior and I'm the senior designer there now. In between I assisted on graphics for a Riot Games League of Legends tournament in Italy and consulted on its 3D. Outside that I freelance: thumbnails for Matěj Cihlář's StratyCS, tournament work for CCT and Winline, graphics for GMG Hockey.
>
> Esports design has a particular shape to it. The result changes every night. The deadline is the match. Nobody looks at anything for more than a second and half of them are watching on a phone with the stream still playing. So I build systems rather than one-offs — a grid, a type hierarchy, a way of cutting players out — and then the nightly work is fast because the decisions were already made.
>
> The rest of it is craft. Type that holds at thumbnail size. Contrast that survives compression. Jerseys that account for a seam. 3D in Blender when a flat graphic won't carry the idea.
>
> Based in the Czech Republic, working with teams and organisations anywhere.

---

## 5. Capabilities

Rendered as a mono two- or three-column list, no icons, no cards. Grouped, in this order:

**Design**
- Brand identity & visual systems
- Art direction
- Campaign design
- Editorial & layout

**Esports / Sports**
- Tournament graphics
- Matchday, roster & results systems
- Broadcast and stream graphics
- Player keyart & cut-outs

**Content**
- YouTube thumbnails
- Social media graphics (feed, story, vertical)
- Motion-ready asset prep

**Physical**
- Jersey & apparel design
- Merchandise
- Print & large format

**3D**
- Blender modelling & lighting
- Product and set-piece rendering
- 3D creative consultation

**Tools**
- Photoshop · Illustrator · InDesign · After Effects · Blender · Figma
- **[FILL]** — confirm and trim. Only list what he'd be happy to be tested on.

---

## 6. Experience

Exactly as supplied. No additions, no expansion, no invented descriptions.

| Years | Organisation | Role |
|---|---|---|
| 2024 — NOW | SINNERS ESPORTS | Senior Graphic Designer |
| 2024 | RIOT GAMES | Graphic Designer Assistant / 3D Creative Consultant |
| 2022 — 2024 | SINNERS ESPORTS | Junior Graphic Designer |

Set as a `<dl>` or a semantic list, years in mono, organisation in the grotesk at display weight, role in mono underneath. Ruled top and bottom, no boxes. The 2024 overlap between Riot and SINNERS is real and shouldn't be smoothed out — it reads fine.

---

## 7. Contact section copy

> **Work with me**
>
> Open to freelance — teams, tournaments, orgs, brands that end up near a scoreboard.
>
> Tell me what it's for, when you need it, and what already exists. That's usually enough to answer.
>
> **contact@chilldesign.net**

**Secondary line, mono, under the email:**
> Czech Republic · CET · Czech and English

**[FILL]** Social / profile links — Instagram, Behance, X, LinkedIn. The `links` array is in the model and the footer renders whatever's in it; I'm not putting placeholder handles in a live file. If there are none, the section works without them.

**Footer:**
> © Vítězslav Richtr **[YEAR]** — all work shown belongs to the respective clients.

---

## Copy notes for build

- **404:** `Nothing here.` / `Back to work →` — two lines, nothing clever.
- **Index section labels (mono, small caps optional):** `Selected work`, `Experience`, `Capabilities`, `Contact`.
- **Case-study footer nav labels:** `Previous` / `Next`, with the neighbouring project's title and year. Wraps.
- **Nothing on this site says "I'm passionate", "let's build something", or "impact".** If a sentence gets added later that could sit on any other designer's site, it's wrong and should be cut rather than rewritten.
- **Czech diacritics appear in real content** — *Vítězslav*, *Matěj Cihlář* — so the chosen grotesk and mono must both ship Latin Extended-A. Verify `í ě š č ř ž ý á é ú ů` render in both weights and in the mono before locking the typeface.