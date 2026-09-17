/**
 * Content model for the portfolio.
 *
 * Projects are data, not components. Adding a project means adding one object
 * to `src/content/projects.ts` — no page, route or layout work.
 */

export type AspectRatio = '16:9' | '3:2' | '5:4' | '1:1' | '4:5' | '2:3' | '9:16'

/** Numeric aspect for CSS `aspect-ratio` and for the placeholder renderer. */
export const RATIO: Record<AspectRatio, number> = {
  '16:9': 16 / 9,
  '3:2': 3 / 2,
  '5:4': 5 / 4,
  '1:1': 1,
  '4:5': 4 / 5,
  '2:3': 2 / 3,
  '9:16': 9 / 16,
}

export type ImageRole =
  | 'cover'
  | 'keyart'
  | 'poster'
  | 'social'
  | 'thumbnail'
  | 'apparel'
  | 'render'
  | 'detail'
  | 'process'

/**
 * Which generated plate stands in for this image until real artwork lands.
 *
 * This key exists only for `npm run assets`. When the designer drops a real
 * export over the file, delete the key — nothing in the site reads it.
 */
export interface Placeholder {
  plate:
    | 'keyart'
    | 'matchday'
    | 'thumbnail'
    | 'broadcast'
    | 'identity'
    | 'apparel'
    | 'system'
    | 'dimensional'
    | 'social'
    | 'spread'
    | 'portrait'
  palette: 'acid' | 'ember' | 'ice' | 'amber' | 'cobalt' | 'bone' | 'chalk' | 'steel'
  /** Overrides the plate's headline text. Defaults to the project title. */
  title?: string
  /** Short tag used for team abbreviations and jersey names. */
  tag?: string
  tag2?: string
  kicker?: string
}

export interface ProjectImage {
  /** `/images/work/<slug>/<nn>-<role>.webp` — drop a real file here to replace. */
  src: string
  /** Required. Describes the artefact; never derived from the filename. */
  alt: string
  ratio: AspectRatio
  role: ImageRole
  caption?: string
  /** Breaks the text column and bleeds to the viewport edges. */
  fullBleed?: boolean
  placeholder?: Placeholder
}

export type Block =
  | { kind: 'text'; body: string }
  | { kind: 'heading'; text: string }
  | { kind: 'image'; image: ProjectImage }
  | { kind: 'imagePair'; images: [ProjectImage, ProjectImage]; align?: 'top' | 'offset' }
  | { kind: 'imageGrid'; images: ProjectImage[]; columns: 2 | 3 | 4 }
  | { kind: 'list'; title?: string; items: string[] }
  | { kind: 'specs'; entries: { term: string; value: string }[] }
  | { kind: 'note'; body: string }

export type LayoutVariant = 'standard' | 'wide' | 'sequence' | 'document'

/**
 * Editorial weight. Because type weight is frozen at 400/500, the width axis
 * carries hierarchy instead — and a project's width stop is declared data,
 * never chosen ad hoc. It also sets the index row height.
 *
 *   3 → widest title (125%), tallest row   2 → 114%   1 → 105%
 */
export type Scale = 1 | 2 | 3

export interface Project {
  slug: string
  title: string
  client: string
  /**
   * Free string — supports "2022 — now". Omitted where the real year has not
   * been confirmed; the UI renders only the metadata that exists.
   */
  year?: string
  role: string[]
  categories: string[]
  /** 1–2 sentences. Used on the index, the case-study lede and the meta description. */
  summary: string
  blocks: Block[]
  cover: ProjectImage
  credits?: { role: string; name: string }[]
  links?: { label: string; href: string }[]
  featured: boolean
  layout: LayoutVariant
  /** Declared width stop for the title, and the index row height. */
  scale: Scale
  /** Authored index order. Lower comes first. */
  order: number
  /**
   * Facts still to be confirmed by the designer. Never rendered in the site —
   * surfaced by `npm run content:check` so nothing on the page is invented.
   */
  todo?: string[]
}

export interface ExperienceEntry {
  period: string
  organisation: string
  role: string
}

export interface CapabilityGroup {
  title: string
  items: string[]
}
