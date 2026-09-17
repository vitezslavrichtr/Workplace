import Link from 'next/link'

import { Break } from '@/components/Break'
import { ExperienceTable } from '@/components/ExperienceTable'
import { Figure } from '@/components/Figure'
import { Folio } from '@/components/Folio'
import { NotchFigure } from '@/components/NotchFigure'
import { Plate, type PlatePlacement } from '@/components/Plate'
import { Rule } from '@/components/Rule'
import { Sheet } from '@/components/Sheet'
import { featuredProjects, orderedProjects } from '@/content/projects'
import { capabilities, intro, site } from '@/content/site'
import { SIZES } from '@/lib/sizes'
import { pageMetadata } from '@/lib/seo'

import styles from './page.module.css'

export const metadata = pageMetadata({
  title: `${site.name} — Graphic Designer`,
  description: site.description,
  path: '/',
})

/** After the first plate, the rest alternate like facing pages. */
const PLACEMENTS: PlatePlacement[] = ['recto', 'verso', 'wide']

const disciplines = capabilities.flatMap((group) => group.items).slice(0, 9)

export default function HomePage() {
  const selected = featuredProjects.slice(0, 4)
  const [first, ...rest] = selected

  return (
    <>
      {/* ========================================= 00 — TITULNÍ STRANA */}
      <Sheet as="section" className={styles.title} aria-labelledby="name">
        <Folio num="00" kind="section" label="Titulní strana" gloss="Title page" />

        <div className={styles.titleBody}>
          <p className={`${styles.edition} mono`}>
            Ročenka — portfolio 2022 / {new Date().getFullYear()}
          </p>

          <div className={styles.nameRow}>
            {/*
              The one break. The name steps one gutter left into the folio rail,
              and the full-bleed hairline beneath it is this route's only spot
              rule. There is never a second break on a route.
            */}
            <Break dir="left" rule={false} className={styles.nameBreak}>
              <h1 id="name" className={`${styles.name} d-display`} lang="cs">
                Vítězslav
                <br />
                Richtr
              </h1>
            </Break>

            <NotchFigure
              src="/images/notch/title.webp"
              alt="Tournament key art: an extruded three-dimensional monogram under studio lighting."
            />
          </div>
        </div>
      </Sheet>

      <Rule weight="spot" span="bleed" />

      <Sheet as="div" className={styles.bandSheet}>
        <ul className={styles.band}>
          <li className="mono mono--ink">Senior Graphic Designer</li>
          <li className="mono mono--ink">SINNERS Esports</li>
          <li className="mono mono--ink">Esports / Sports / Branding</li>
          <li>
            <a className={`${styles.bandLink} mono mono--ink link`} href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </li>
        </ul>
      </Sheet>

      {/* ============================================== 01 — FIRST PLATE */}
      {/* No heading, no "Selected Work" label. The work speaks first. */}
      {first ? (
        <div className={styles.firstPlate}>
          <Sheet as="article" className={styles.firstSheet}>
            <Folio num="01" />
            <Link href={`/work/${first.slug}`} className={`${styles.firstLink} plate-link`}>
              <div className={styles.firstMedia}>
                <Figure image={first.cover} sizes={SIZES.bleed} priority rule={false} bare />
              </div>
              <p className={`${styles.firstCaption} mono`}>
                01 — {first.title} — {first.categories[0]}
                {first.year ? ` — ${first.year}` : ''}
              </p>
            </Link>
          </Sheet>
        </div>
      ) : null}

      {/* ================================================= 02 — VÝBĚR */}
      <section className={styles.selected} aria-labelledby="selected-heading">
        <h2 id="selected-heading" className="sr-only">
          Selected work
        </h2>

        <Sheet className={styles.selectedHead}>
          <Folio num="02" kind="section" label="Výběr" gloss="Selected" />
        </Sheet>

        {rest.map((project, i) => (
          <div key={project.slug} className={styles.plateSlot} data-slot={i}>
            <Rule span="bleed" draw index={i} />
            <Plate project={project} number={i + 2} placement={PLACEMENTS[i] ?? 'recto'} />
          </div>
        ))}
      </section>

      {/* ============================================== 03 — O PRÁCI */}
      <Sheet as="section" className={styles.statement} aria-labelledby="about-heading">
        <Folio num="03" kind="section" label="O práci" gloss="On the work" />

        <div className={styles.statementBody}>
          <h2 id="about-heading" className="sr-only">
            On the work
          </h2>
          <p className="lede" lang="en">
            {intro.lede}
          </p>
          <p className={`${styles.statementText} body`} lang="en">
            {intro.body}
          </p>
          <Link href="/about" className={`${styles.more} mono mono--ink link`}>
            More about the work
          </Link>
        </div>

        <ul className={styles.disciplines} aria-label="Disciplines">
          {disciplines.map((item) => (
            <li key={item} className={`${styles.discipline} mono`}>
              {item}
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet>
        <span className={`${styles.closing} rule rule--strong`} aria-hidden="true" />
      </Sheet>

      {/* =============================================== 04 — PRAXE */}
      <section className={styles.experience} id="experience" aria-labelledby="experience-heading">
        <Sheet className={styles.experienceSheet}>
          <Folio num="04" kind="section" label="Praxe" gloss="Experience" />
          <div className={styles.experienceBody}>
            <h2 id="experience-heading" className={`${styles.heading} d-2`}>
              Experience
            </h2>
            <ExperienceTable />
          </div>
        </Sheet>
      </section>

      {/* ============================================ 05 — REJSTŘÍK */}
      <Sheet as="section" className={styles.tail} aria-labelledby="index-heading">
        <Folio num="05" kind="section" label="Rejstřík" gloss={`${orderedProjects.length} plates`} />
        <div className={styles.tailBody}>
          <h2 id="index-heading" className="sr-only">
            Full index
          </h2>
          <Link href="/work" className={`${styles.tailLink} d-2`}>
            Full index
            <svg
              className={styles.tailArrow}
              width="20"
              height="20"
              viewBox="0 0 13 13"
              fill="none"
              aria-hidden="true"
            >
              <path d="M1 12L12 1M12 1H4M12 1V9" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </Link>
        </div>
      </Sheet>
    </>
  )
}
