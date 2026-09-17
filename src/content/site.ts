/**
 * Everything on the site that is not a project.
 *
 * Same rule as `projects.ts`: nothing invented. `pendingContent` records what
 * the designer still has to supply; `npm run content:check` prints it.
 */

import type { CapabilityGroup, ExperienceEntry } from '@/lib/types'

export const site = {
  name: 'Vítězslav Richtr',
  /** Used where diacritics would break (file names, some meta). */
  asciiName: 'Vitezslav Richtr',
  role: 'Graphic Designer',
  disciplines: ['Graphic Design', 'Creative Direction', 'Esports'],
  location: 'Czech Republic',
  email: 'contact@chilldesign.net',
  /**
   * Set this before deploying — it is the base for canonical URLs, Open Graph
   * images and the sitemap. `NEXT_PUBLIC_SITE_URL` overrides it.
   */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vitezslavrichtr.com',
  description:
    'Vítězslav Richtr is a graphic designer from the Czech Republic working in esports and sports — brand systems, tournament graphics, apparel and thumbnails. Senior Graphic Designer at SINNERS Esports.',
} as const

/**
 * Three items. A fourth does not fit a 44px bar at 320px without a hamburger,
 * and a menu that has to be opened is worse than a menu that is already there.
 * Experience is a labelled section on the homepage and on /about.
 */
export const nav = [
  { label: 'Work', href: '/work' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
] as const

/** Homepage introduction. Editorial, not a corporate bio. */
export const intro = {
  disciplineLine: 'Graphic design · Creative direction · Esports',
  lede: 'I design for teams and tournaments. Brand systems, jerseys, tournament graphics, thumbnails.',
  body: 'Senior graphic designer at SINNERS Esports since 2024, freelance around it. Most of what I make is looked at for one second on a phone, next to eleven other things — that is the actual brief, so that is what I design against.',
}

/** About page. ~200 words, first person, no filler. */
export const about = {
  paragraphs: [
    'I am a graphic designer from the Czech Republic. I work in esports — mostly Counter-Strike, some League, some hockey.',
    'I started at SINNERS Esports in 2022 as a junior and I am the senior designer there now. In between I assisted on graphics for a Riot Games League of Legends tournament in Italy and consulted on its 3D. Outside that I freelance: thumbnails for Matěj Cihlář’s StratyCS, tournament work for CCT and Winline, graphics for GMG Hockey.',
    'Esports design has a particular shape to it. The result changes every night, the deadline is the match, and nobody looks at anything for more than a second — half of them on a phone with the stream still playing. So I build systems rather than one-offs: a grid, a type hierarchy, a way of cutting players out. Then the nightly work is fast, because the decisions were already made.',
    'The rest of it is craft. Type that holds at thumbnail size. Contrast that survives compression. Jerseys that account for a seam. 3D in Blender when a flat graphic will not carry the idea.',
    'Based in the Czech Republic, working with teams and organisations anywhere.',
  ],
  portrait: {
    src: '/images/about/portrait.webp',
    alt: 'Graphic stand-in for a portrait: the initials VR set over a monolithic form.',
  },
}

/** Exactly as supplied. No additions, no invented descriptions. */
export const experience: ExperienceEntry[] = [
  { period: '2024 — Now', organisation: 'SINNERS Esports', role: 'Senior Graphic Designer' },
  {
    period: '2024',
    organisation: 'Riot Games',
    role: 'Graphic Designer Assistant / 3D Creative Consultant',
  },
  { period: '2022 — 2024', organisation: 'SINNERS Esports', role: 'Junior Graphic Designer' },
]

export const capabilities: CapabilityGroup[] = [
  {
    title: 'Design',
    items: ['Brand identity', 'Visual systems', 'Art direction', 'Campaign design', 'Editorial & layout'],
  },
  {
    title: 'Esports & sport',
    items: ['Tournament graphics', 'Matchday & results systems', 'Broadcast & stream graphics', 'Player key art'],
  },
  {
    title: 'Content',
    items: ['Thumbnail design', 'Social media graphics', 'Motion-ready asset prep'],
  },
  {
    title: 'Physical',
    items: ['Jersey & apparel', 'Merchandise', 'Print & large format'],
  },
  {
    title: '3D',
    items: ['Blender modelling & lighting', 'Product & set-piece rendering', '3D creative consultation'],
  },
]

export const tools = [
  'Photoshop',
  'Illustrator',
  'InDesign',
  'After Effects',
  'Blender',
  'Figma',
]

export const contact = {
  heading: 'Work with me',
  lines: [
    'Open to freelance — teams, tournaments, orgs, brands that end up near a scoreboard.',
    'Tell me what it is for, when you need it, and what already exists. That is usually enough to answer.',
  ],
  meta: 'Czech Republic · CET · Czech and English',
  /**
   * Add profiles here and they appear in the contact block and the footer.
   * Deliberately empty — no placeholder handles in a live file.
   */
  socials: [] as { label: string; href: string }[],
}

/**
 * Outstanding content decisions, surfaced by `npm run content:check`.
 * Nothing here is rendered.
 */
export const pendingContent: string[] = [
  'Add social / profile links to `contact.socials` (Instagram, Behance, X, LinkedIn).',
  'Set `site.url` to the real domain before deploying, or set NEXT_PUBLIC_SITE_URL.',
  'Trim `tools` to what you would be happy to be tested on.',
  'Replace `about.portrait` with a real photograph if you want one.',
]
