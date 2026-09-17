/**
 * The portfolio.
 *
 * Adding a project = adding one object to `projects` below. Routes, the index,
 * prev/next navigation, sitemap entries and metadata all derive from this file.
 *
 * Two rules:
 *   1. Nothing here is invented. Where a fact is not confirmed, the field is
 *      omitted and the gap is recorded in `todo` (see `npm run content:check`).
 *   2. Every image points at a real path under `public/images/work/<slug>/`.
 *      `npm run assets` draws a placeholder for any that does not exist yet and
 *      never overwrites a file that does — dropping a real export over it is the
 *      entire handover.
 */

import type { Project } from '@/lib/types'

const projects: Project[] = [
  /* ------------------------------------------------------------------ 01 */
  {
    slug: 'sinners-esports-system',
    title: 'SINNERS Esports — Visual System',
    client: 'SINNERS Esports',
    year: '2022 — now',
    role: ['Junior Graphic Designer, 2022—2024', 'Senior Graphic Designer, 2024—now'],
    categories: ['Branding', 'Visual systems', 'Social media', 'Esports'],
    summary:
      'Two and a half years inside one org, building the thing that has to hold every night there is a match. Roster reveals, matchday, results, send-offs, merch — same grammar, different result.',
    featured: true,
    layout: 'document',
    scale: 3,
    order: 1,
    cover: {
      src: '/images/work/sinners-esports-system/01-cover.webp',
      alt: 'Identity sheet for SINNERS Esports: the mark on its construction grid beside a type specimen and the palette chips.',
      ratio: '3:2',
      role: 'cover',
      placeholder: { plate: 'identity', palette: 'acid', tag: 'SINNERS', kicker: 'VISUAL SYSTEM' },
    },
    blocks: [
      {
        kind: 'text',
        body: 'An esports org publishes something almost every day. A roster change, a matchday, a result, a send-off. If each of those is designed from scratch it is slow and it stops looking like the same team by the third week. So the job was never one poster — it was the grammar underneath all of them.',
      },
      {
        kind: 'image',
        image: {
          src: '/images/work/sinners-esports-system/02-keyart.webp',
          alt: 'Full-width matchday key art: the team wordmark set at architectural scale across a vertical accent band.',
          ratio: '16:9',
          role: 'keyart',
          fullBleed: true,
          placeholder: { plate: 'keyart', palette: 'acid', tag: 'SINNERS', kicker: 'MATCHDAY' },
        },
      },
      { kind: 'heading', text: 'The system' },
      {
        kind: 'text',
        body: 'One grid, one type hierarchy, one way of cutting players out. Once those are fixed the nightly work is fast, because the decisions have already been made. What is left each night is the part that actually changes: who, against whom, and what happened.',
      },
      {
        kind: 'imagePair',
        align: 'offset',
        images: [
          {
            src: '/images/work/sinners-esports-system/03-detail.webp',
            alt: 'Mark construction: the logo on an eight by eight grid with its clear-space rule marked in the accent colour.',
            ratio: '4:5',
            role: 'detail',
            placeholder: { plate: 'identity', palette: 'acid', tag: 'SINNERS', kicker: 'CONSTRUCTION' },
          },
          {
            src: '/images/work/sinners-esports-system/04-detail.webp',
            alt: 'Motif sheet: twelve numbered modules — stripes, chevrons, halftone and shield forms — that the social templates draw from.',
            ratio: '4:5',
            role: 'detail',
            placeholder: { plate: 'system', palette: 'chalk', tag: 'SINNERS', kicker: 'MODULES' },
          },
        ],
      },
      { kind: 'heading', text: 'Nightly output' },
      {
        kind: 'text',
        body: 'The test of a system is whether it survives a bad night. The same template has to carry a signing, a win and a loss without anyone having to redesign it at eleven in the evening.',
      },
      {
        kind: 'imageGrid',
        columns: 3,
        images: [
          {
            src: '/images/work/sinners-esports-system/05-social.webp',
            alt: 'Social template carrying an announcement post.',
            ratio: '1:1',
            role: 'social',
            placeholder: { plate: 'social', palette: 'acid', tag: 'SINNERS', kicker: 'ANNOUNCE' },
          },
          {
            src: '/images/work/sinners-esports-system/06-social.webp',
            alt: 'The same template carrying a matchday post.',
            ratio: '1:1',
            role: 'social',
            placeholder: { plate: 'matchday', palette: 'acid', tag: 'SINNERS', tag2: 'OPPONENT', kicker: 'MATCHDAY' },
          },
          {
            src: '/images/work/sinners-esports-system/07-social.webp',
            alt: 'The same template carrying a result post.',
            ratio: '1:1',
            role: 'social',
            placeholder: { plate: 'system', palette: 'acid', tag: 'SINNERS', kicker: 'RESULT' },
          },
        ],
      },
      {
        kind: 'specs',
        entries: [
          { term: 'Scope', value: 'Visual system, social templates, matchday, merch support' },
          { term: 'Formats', value: '1:1 feed, 4:5 portrait, 9:16 story, 16:9 stream' },
          { term: 'Tools', value: 'Photoshop, Illustrator, InDesign' },
        ],
      },
    ],
    todo: [
      'Confirm the org palette values and whether the accent is yours or inherited.',
      'Split which parts of the system you authored vs. maintained.',
      'Decide whether a spread from the written brand guide can be shown.',
    ],
  },

  /* ------------------------------------------------------------------ 02 */
  {
    slug: 'rmr-2024-shanghai-major',
    title: 'RMR 2024 — Shanghai Major',
    client: 'SINNERS Esports',
    year: '2024',
    role: ['Graphic Designer'],
    categories: ['Esports', 'Tournament graphics', 'Campaign design', 'CS2'],
    summary:
      'Graphics for the road to the Shanghai Major. A qualification run is a bad brief on purpose — you build the whole set before you know who is still in it.',
    featured: true,
    layout: 'wide',
    scale: 3,
    order: 2,
    cover: {
      src: '/images/work/rmr-2024-shanghai-major/01-cover.webp',
      alt: 'Qualification key art: the campaign wordmark stacked across a vertical accent band, edition metadata locked to the corners.',
      ratio: '16:9',
      role: 'cover',
      placeholder: { plate: 'keyart', palette: 'ember', title: 'Shanghai Major', tag: 'SINNERS', kicker: 'RMR 2024' },
    },
    blocks: [
      {
        kind: 'image',
        image: {
          src: '/images/work/rmr-2024-shanghai-major/02-keyart.webp',
          alt: 'Wide campaign key art for the qualification run.',
          ratio: '16:9',
          role: 'keyart',
          fullBleed: true,
          placeholder: { plate: 'keyart', palette: 'ember', title: 'Shanghai Major', tag: 'SINNERS', kicker: 'RMR 2024' },
        },
      },
      {
        kind: 'text',
        body: 'You design the set before the bracket exists. Every graphic has to work for a team that might be out on Thursday, and the art has to survive being cropped from a 16:9 stream frame down to a 9:16 story without losing the thing that made it read.',
      },
      {
        kind: 'imagePair',
        images: [
          {
            src: '/images/work/rmr-2024-shanghai-major/03-poster.webp',
            alt: 'Vertical matchday poster: the fixture split on a hard diagonal with the two team tags stacked opposite each other.',
            ratio: '2:3',
            role: 'poster',
            placeholder: { plate: 'matchday', palette: 'ember', title: 'Shanghai Major', tag: 'SINNERS', tag2: 'OPPONENT', kicker: 'RMR 2024' },
          },
          {
            src: '/images/work/rmr-2024-shanghai-major/04-detail.webp',
            alt: 'Broadcast overlay study: scoreboard bug, round timer and lower third laid over a defocused stage.',
            ratio: '2:3',
            role: 'detail',
            placeholder: { plate: 'broadcast', palette: 'ember', title: 'Shanghai Major', tag: 'SINNERS', tag2: 'OPP', kicker: 'RMR 2024' },
          },
        ],
      },
      { kind: 'heading', text: 'One set of art, every crop' },
      {
        kind: 'imageGrid',
        columns: 3,
        images: [
          {
            src: '/images/work/rmr-2024-shanghai-major/05-social.webp',
            alt: 'The campaign art recomposed for a vertical story frame.',
            ratio: '9:16',
            role: 'social',
            placeholder: { plate: 'keyart', palette: 'ember', title: 'Shanghai', tag: 'SINNERS', kicker: 'STORY' },
          },
          {
            src: '/images/work/rmr-2024-shanghai-major/06-social.webp',
            alt: 'A fixture announcement in the same vertical frame.',
            ratio: '9:16',
            role: 'social',
            placeholder: { plate: 'matchday', palette: 'ember', title: 'Shanghai', tag: 'SINNERS', tag2: 'OPP', kicker: 'STORY' },
          },
          {
            src: '/images/work/rmr-2024-shanghai-major/07-social.webp',
            alt: 'A result frame in the same vertical format.',
            ratio: '9:16',
            role: 'social',
            placeholder: { plate: 'social', palette: 'ember', title: 'Shanghai', tag: 'SINNERS', kicker: 'STORY' },
          },
        ],
      },
      {
        kind: 'specs',
        entries: [
          { term: 'Event', value: 'Road to the Shanghai Major, 2024' },
          { term: 'Formats', value: '16:9 stream, 1:1 feed, 9:16 story, vertical poster' },
        ],
      },
    ],
    todo: [
      'Confirm whether this was team-side or for the organiser, and correct the client field.',
      'Add the exact deliverable list and the formats shipped.',
      'Confirm whether any of it ran on broadcast, and name collaborators / art direction.',
    ],
  },

  /* ------------------------------------------------------------------ 03 */
  {
    slug: 'riot-games-lol-italy',
    title: 'League of Legends — Italian Tournament',
    client: 'Riot Games',
    year: '2024',
    role: ['Graphic Designer Assistant', '3D Creative Consultant'],
    categories: ['Esports', '3D', 'Tournament graphics', 'Creative direction'],
    summary:
      'Assisted on graphics for a Riot Games League of Legends tournament in Italy and consulted on the 3D. Working inside somebody else’s IP bible is its own skill — the lane is narrow and you learn to move in it.',
    featured: true,
    layout: 'standard',
    scale: 3,
    order: 3,
    cover: {
      src: '/images/work/riot-games-lol-italy/01-cover.webp',
      alt: 'Extruded three-dimensional letterform under studio lighting, rendered for a tournament set piece.',
      ratio: '2:3',
      role: 'cover',
      placeholder: { plate: 'dimensional', palette: 'cobalt', tag: 'LOL', kicker: '3D' },
    },
    blocks: [
      {
        kind: 'text',
        body: 'Somebody else owns the world. You get a bible, a palette, a set of things the IP will and will not do, and you work inside that. The interesting part is finding where the lane still has room in it.',
      },
      {
        kind: 'image',
        image: {
          src: '/images/work/riot-games-lol-italy/02-render.webp',
          alt: 'Set-piece render: a heavy extruded form lit from above with a hard floor shadow.',
          ratio: '16:9',
          role: 'render',
          fullBleed: true,
          placeholder: { plate: 'dimensional', palette: 'cobalt', tag: 'LOL', kicker: 'SET PIECE' },
        },
      },
      { kind: 'heading', text: 'Blender, then flat' },
      {
        kind: 'text',
        body: 'Most of the 3D existed to give the flat graphics something real to sit against. A rendered form reads differently from a drawn one — it holds an edge under compression, which matters once the art is a thumbnail on somebody’s phone.',
      },
      {
        kind: 'imagePair',
        align: 'offset',
        images: [
          {
            src: '/images/work/riot-games-lol-italy/03-process.webp',
            alt: 'Development sheet: a wireframe block-out beside three iteration crops.',
            ratio: '4:5',
            role: 'process',
            placeholder: { plate: 'spread', palette: 'cobalt', tag: 'LOL', kicker: 'PROCESS' },
          },
          {
            src: '/images/work/riot-games-lol-italy/04-detail.webp',
            alt: 'Type detail: the tournament lockup with its grid and clear space marked.',
            ratio: '4:5',
            role: 'detail',
            placeholder: { plate: 'identity', palette: 'cobalt', tag: 'LOL', kicker: 'LOCKUP' },
          },
        ],
      },
      {
        kind: 'specs',
        entries: [{ term: 'Tools', value: 'Blender, Photoshop, Illustrator' }],
      },
    ],
    todo: [
      'Add the tournament’s actual name and dates.',
      'Describe what the 3D consultancy covered — stage, trophy, key art props, broadcast elements.',
      'Name the agency or team you worked under.',
      'Confirm what is publishable and what is under NDA before this goes live.',
    ],
  },

  /* ------------------------------------------------------------------ 04 */
  {
    slug: 'cct-winline',
    title: 'CCT / Winline',
    client: 'CCT, Winline',
    role: ['Graphic Designer'],
    categories: ['Esports', 'Tournament graphics', 'Partner branding'],
    summary:
      'Tournament and partner graphics for CCT and Winline. Two logos in the same lockup, both convinced they are the primary one — most of the job is hierarchy.',
    featured: false,
    layout: 'standard',
    scale: 2,
    order: 4,
    cover: {
      src: '/images/work/cct-winline/01-cover.webp',
      alt: 'Co-branded lockup sheet: the mark on its construction grid beside the type specimen and partner palette.',
      ratio: '16:9',
      role: 'cover',
      placeholder: { plate: 'broadcast', palette: 'ice', title: 'CCT Winline', tag: 'CCT', tag2: 'WIN', kicker: 'PARTNER LOCKUP' },
    },
    blocks: [
      {
        kind: 'text',
        body: 'Partner work is a hierarchy problem before it is a design problem. Two marks, a fixed minimum size for each, and a frame that was never drawn with either of them in mind. You solve it once, properly, and then it holds for every asset after.',
      },
      {
        kind: 'image',
        image: {
          src: '/images/work/cct-winline/02-keyart.webp',
          alt: 'Wide tournament key art carrying both partner marks.',
          ratio: '16:9',
          role: 'keyart',
          fullBleed: true,
          placeholder: { plate: 'keyart', palette: 'ice', title: 'CCT Winline', tag: 'CCT', kicker: 'TOURNAMENT' },
        },
      },
      {
        kind: 'imagePair',
        images: [
          {
            src: '/images/work/cct-winline/03-social.webp',
            alt: 'Announcement post built on the co-branded template.',
            ratio: '1:1',
            role: 'social',
            placeholder: { plate: 'social', palette: 'ice', title: 'CCT', tag: 'CCT', kicker: 'ANNOUNCE' },
          },
          {
            src: '/images/work/cct-winline/04-detail.webp',
            alt: 'Module sheet showing the sizes and safe areas the lockup ships at.',
            ratio: '1:1',
            role: 'detail',
            placeholder: { plate: 'system', palette: 'ice', title: 'CCT', tag: 'CCT', kicker: 'SIZES' },
          },
        ],
      },
    ],
    todo: [
      'Confirm whether CCT and Winline were one engagement or two — if two, split into separate entries.',
      'Add the year or years.',
      'Confirm whether this came through SINNERS, freelance, or an agency.',
    ],
  },

  /* ------------------------------------------------------------------ 05 */
  {
    slug: 'stratycs-thumbnails',
    title: 'StratyCS — Thumbnails',
    client: 'StratyCS (Matěj Cihlář)',
    role: ['Graphic Designer, freelance'],
    categories: ['Thumbnails', 'Social media', 'CS2', 'Digital design'],
    summary:
      'Ongoing thumbnails for Matěj Cihlář’s StratyCS. A thumbnail is read in under a second, at the size of a stamp, against a feed of other people’s thumbnails. Everything else is secondary to that.',
    featured: true,
    layout: 'sequence',
    scale: 2,
    order: 5,
    cover: {
      src: '/images/work/stratycs-thumbnails/01-cover.webp',
      alt: 'Thumbnail: two words of heavy type, one solid and one outlined, against a hard diagonal accent slab.',
      ratio: '16:9',
      role: 'cover',
      placeholder: { plate: 'thumbnail', palette: 'amber', title: 'Clutch Round', tag: 'STRATY', kicker: 'STRATYCS' },
    },
    blocks: [
      {
        kind: 'text',
        body: 'The whole brief fits in one line: it has to win at 210 pixels wide, on a phone, next to eleven other thumbnails. That rules out most of what looks good at full size. Big type, one idea, contrast that survives compression.',
      },
      {
        kind: 'imageGrid',
        columns: 3,
        images: [
          {
            src: '/images/work/stratycs-thumbnails/02-thumbnail.webp',
            alt: 'Thumbnail with a two-line headline and chevrons driving the eye right.',
            ratio: '16:9',
            role: 'thumbnail',
            placeholder: { plate: 'thumbnail', palette: 'amber', title: 'Ace Clutch', tag: 'STRATY', kicker: 'STRATYCS' },
          },
          {
            src: '/images/work/stratycs-thumbnails/03-thumbnail.webp',
            alt: 'Thumbnail built on the same grammar with a different headline.',
            ratio: '16:9',
            role: 'thumbnail',
            placeholder: { plate: 'thumbnail', palette: 'ember', title: 'Last Round', tag: 'STRATY', kicker: 'STRATYCS' },
          },
          {
            src: '/images/work/stratycs-thumbnails/04-thumbnail.webp',
            alt: 'Thumbnail in the cooler half of the palette.',
            ratio: '16:9',
            role: 'thumbnail',
            placeholder: { plate: 'thumbnail', palette: 'ice', title: 'New Meta', tag: 'STRATY', kicker: 'STRATYCS' },
          },
          {
            src: '/images/work/stratycs-thumbnails/05-thumbnail.webp',
            alt: 'Thumbnail with the headline broken across two lines.',
            ratio: '16:9',
            role: 'thumbnail',
            placeholder: { plate: 'thumbnail', palette: 'acid', title: 'Full Buy', tag: 'STRATY', kicker: 'STRATYCS' },
          },
          {
            src: '/images/work/stratycs-thumbnails/06-thumbnail.webp',
            alt: 'Thumbnail with a single heavy word and an outlined second line.',
            ratio: '16:9',
            role: 'thumbnail',
            placeholder: { plate: 'thumbnail', palette: 'cobalt', title: 'Eco Round', tag: 'STRATY', kicker: 'STRATYCS' },
          },
          {
            src: '/images/work/stratycs-thumbnails/07-thumbnail.webp',
            alt: 'Thumbnail on a light ground, showing the template inverted.',
            ratio: '16:9',
            role: 'thumbnail',
            placeholder: { plate: 'thumbnail', palette: 'chalk', title: 'Save Round', tag: 'STRATY', kicker: 'STRATYCS' },
          },
        ],
      },
      {
        kind: 'image',
        image: {
          src: '/images/work/stratycs-thumbnails/08-thumbnail.webp',
          alt: 'One thumbnail at full width, so the type weight and the cut-out edge are visible.',
          ratio: '16:9',
          role: 'thumbnail',
          fullBleed: true,
          placeholder: { plate: 'thumbnail', palette: 'amber', title: 'Match Point', tag: 'STRATY', kicker: 'STRATYCS' },
        },
      },
      {
        kind: 'note',
        body: 'Volume is the argument on this one. The individual thumbnail is not interesting; the fact that four hundred of them look like the same channel is.',
      },
    ],
    todo: [
      'Add the start date and roughly how many have shipped.',
      'If performance data exists, add it. If it does not, claim nothing — no invented CTR.',
    ],
  },

  /* ------------------------------------------------------------------ 06 */
  {
    slug: 'sinners-apparel',
    title: 'SINNERS — Jersey & Apparel',
    client: 'SINNERS Esports',
    role: ['Graphic Designer'],
    categories: ['Apparel', 'Jersey design', 'Branding', 'Merchandise'],
    summary:
      'Jersey and apparel design for SINNERS. Screen work forgives a lot; fabric does not. Sponsor placement, seams and print limits decide the layout before you do.',
    featured: false,
    layout: 'standard',
    scale: 2,
    order: 6,
    cover: {
      src: '/images/work/sinners-apparel/01-cover.webp',
      alt: 'Jersey flats, front and back: hooped graphic system, crest centred on the chest, player number on the reverse.',
      ratio: '4:5',
      role: 'cover',
      placeholder: { plate: 'apparel', palette: 'bone', tag: 'SINNERS', kicker: 'APPAREL' },
    },
    blocks: [
      {
        kind: 'text',
        body: 'A jersey has constraints a poster does not. There is a seam where you wanted the graphic to continue, a sponsor block that is contractually a fixed size, and a person who has to wear it on camera under stage lighting. The layout is mostly decided by those three things.',
      },
      {
        kind: 'imagePair',
        images: [
          {
            src: '/images/work/sinners-apparel/02-apparel.webp',
            alt: 'Jersey flat with a sash graphic across the chest and the sponsor block set below it.',
            ratio: '4:5',
            role: 'apparel',
            placeholder: { plate: 'apparel', palette: 'bone', tag: 'SINNERS', kicker: 'SASH' },
          },
          {
            src: '/images/work/sinners-apparel/03-apparel.webp',
            alt: 'Alternate jersey flat using the chevron variant of the same graphic system.',
            ratio: '4:5',
            role: 'apparel',
            placeholder: { plate: 'apparel', palette: 'steel', tag: 'SINNERS', kicker: 'CHEVRON' },
          },
        ],
      },
      {
        kind: 'image',
        image: {
          src: '/images/work/sinners-apparel/04-process.webp',
          alt: 'Production sheet: a construction drawing with dimensions beside three placement crops.',
          ratio: '3:2',
          role: 'process',
          placeholder: { plate: 'spread', palette: 'bone', tag: 'SINNERS', kicker: 'PRODUCTION' },
        },
      },
    ],
    todo: [
      'Add which seasons or drops this covers.',
      'Name the manufacturer and say how much of the production spec was yours.',
      'Confirm whether it went to retail or to players only.',
      'Replace the flats with real photography if any exists — no stock.',
    ],
  },

  /* ------------------------------------------------------------------ 07 */
  {
    slug: 'gmg-hockey',
    title: 'GMG Hockey',
    client: 'GMG Hockey',
    role: ['Graphic Designer'],
    categories: ['Sports', 'Branding', 'Social media'],
    summary:
      'Work for GMG Hockey — the same problems as esports with a different sport underneath. Hockey has a longer visual memory than CS2, so the type sits a bit heavier.',
    featured: false,
    layout: 'standard',
    scale: 1,
    order: 7,
    cover: {
      src: '/images/work/gmg-hockey/01-cover.webp',
      alt: 'Fixture graphic split on a hard diagonal, the two club tags stacked opposite each other.',
      ratio: '1:1',
      role: 'cover',
      placeholder: { plate: 'matchday', palette: 'chalk', title: 'GMG Hockey', tag: 'GMG', tag2: 'AWAY', kicker: 'MATCHDAY' },
    },
    blocks: [
      {
        kind: 'text',
        body: 'Hockey clubs carry more history than esports orgs do, and the audience notices when you ignore it. The structure is the same — fixtures, results, signings — but the type wants more weight and less novelty.',
      },
      {
        kind: 'imagePair',
        align: 'offset',
        images: [
          {
            src: '/images/work/gmg-hockey/02-poster.webp',
            alt: 'Vertical matchday poster in the club palette.',
            ratio: '2:3',
            role: 'poster',
            placeholder: { plate: 'keyart', palette: 'chalk', title: 'GMG Hockey', tag: 'GMG', kicker: 'MATCHDAY' },
          },
          {
            src: '/images/work/gmg-hockey/03-detail.webp',
            alt: 'Mark detail with its construction grid and clear space.',
            ratio: '2:3',
            role: 'detail',
            placeholder: { plate: 'identity', palette: 'chalk', title: 'GMG', tag: 'GMG', kicker: 'IDENTITY' },
          },
        ],
      },
      {
        kind: 'image',
        image: {
          src: '/images/work/gmg-hockey/04-social.webp',
          alt: 'Social set: announcement, matchday and result frames sharing one hierarchy.',
          ratio: '16:9',
          role: 'social',
          fullBleed: true,
          placeholder: { plate: 'social', palette: 'chalk', title: 'GMG', tag: 'GMG', kicker: 'SOCIAL' },
        },
      },
    ],
    todo: [
      'Confirm the scope — branding, social, apparel, or all three.',
      'Add the year or years.',
      'Say whether it is an ongoing relationship.',
    ],
  },
]

/** Authored order, not chronological. */
export const orderedProjects: Project[] = [...projects].sort((a, b) => a.order - b.order)

export const featuredProjects: Project[] = orderedProjects.filter((p) => p.featured)

export function getProject(slug: string): Project | undefined {
  return orderedProjects.find((p) => p.slug === slug)
}

export interface ProjectNeighbour {
  slug: string
  title: string
  client: string
  year?: string
  cover: Project['cover']
}

const toNeighbour = (p: Project): ProjectNeighbour => ({
  slug: p.slug,
  title: p.title,
  client: p.client,
  year: p.year,
  cover: p.cover,
})

/** Wraps at both ends — a portfolio should never dead-end. */
export function getProjectNeighbours(slug: string): {
  prev: ProjectNeighbour | null
  next: ProjectNeighbour | null
} {
  const i = orderedProjects.findIndex((p) => p.slug === slug)
  if (i === -1) return { prev: null, next: null }
  const n = orderedProjects.length
  const prev = orderedProjects[(i - 1 + n) % n]
  const next = orderedProjects[(i + 1) % n]
  return {
    prev: prev ? toNeighbour(prev) : null,
    next: next ? toNeighbour(next) : null,
  }
}

/** Every image a project references, in document order. */
export function projectImages(p: Project) {
  const out = [p.cover]
  for (const b of p.blocks) {
    if (b.kind === 'image') out.push(b.image)
    else if (b.kind === 'imagePair') out.push(...b.images)
    else if (b.kind === 'imageGrid') out.push(...b.images)
  }
  return out
}

export default orderedProjects
