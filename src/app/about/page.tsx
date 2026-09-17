import Image from 'next/image'

import { ExperienceTable } from '@/components/ExperienceTable'
import { Fillable } from '@/components/Fillable'
import { Folio } from '@/components/Folio'
import { Rule } from '@/components/Rule'
import { Sheet } from '@/components/Sheet'
import { about, capabilities, site, tools } from '@/content/site'
import { pageMetadata } from '@/lib/seo'

import styles from './about.module.css'
import { Nav } from '@/components/Nav'

export const metadata = pageMetadata({
  title: 'About',
  description: `${site.name} is a graphic designer from the Czech Republic working in esports and sports. Senior Graphic Designer at SINNERS Esports.`,
  path: '/about',
})

export default function AboutPage() {
  return (
    <>
      {/* ---------------------------------------------------- 00 — INFO */}
      <Sheet as="section" className={styles.intro} aria-labelledby="about-heading">
        <Folio num="00" kind="section" label="Info" gloss="About" />

        <div className={styles.statement}>
          <h1 id="about-heading" className={`${styles.heading} d-1`} data-scale={2}>
            About
          </h1>

          {about.paragraphs.map((paragraph, i) => (
            <p key={i} className={i === 0 ? 'lede' : `${styles.paragraph} body`} lang="en">
              {paragraph}
            </p>
          ))}
        </div>

        {/*
          The one break on this route: the portrait plate overhangs the right
          page margin by one gutter, with a spot hairline beneath it.
        */}
        <figure className={`${styles.portrait} break--right`}>
          <div className={styles.portraitWell}>
            <Image
              src={about.portrait.src}
              alt={about.portrait.alt}
              width={1500}
              height={1875}
              sizes="(min-width: 1200px) 30vw, (min-width: 768px) 38vw, 100vw"
              quality={82}
              className={styles.portraitImage}
            />
          </div>
          <span className="rule rule--spot" aria-hidden="true" />
          <figcaption className={`${styles.portraitCaption} mono`}>
            Stand-in plate — replace with a photograph
          </figcaption>
        </figure>
      </Sheet>

      {/* -------------------------------------------- 01 — SCHOPNOSTI */}
      <Sheet as="section" className={styles.capabilities} aria-labelledby="capabilities-heading">
        <Folio num="01" kind="section" label="Schopnosti" gloss="Capabilities" />

        <div className={styles.capabilitiesBody}>
          <h2 id="capabilities-heading" className={`${styles.sectionHeading} d-2`}>
            Capabilities
          </h2>

          <div className={styles.groups}>
            {capabilities.map((group) => (
              <section key={group.title} className={styles.group}>
                <h3 className={`${styles.groupTitle} mono mono--ink`}>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item} className={`${styles.capability} mono`}>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section className={styles.group}>
              <h3 className={`${styles.groupTitle} mono mono--ink`}>Tools</h3>
              <ul>
                {tools.map((tool) => (
                  <li key={tool} className={`${styles.capability} mono`}>
                    {tool}
                  </li>
                ))}
                <li className={styles.capability}>
                  <Fillable label="Add or trim" width="8ch" />
                </li>
              </ul>
            </section>

            <section className={styles.group}>
              <h3 className={`${styles.groupTitle} mono mono--ink`}>Languages</h3>
              <ul>
                <li className={`${styles.capability} mono`} lang="cs">
                  Čeština
                </li>
                <li className={`${styles.capability} mono`}>English</li>
              </ul>
            </section>
          </div>
        </div>
      </Sheet>

      <Sheet>
        <Rule weight="strong" className={styles.closing} draw />
      </Sheet>

      {/* ------------------------------------------------- 02 — PRAXE */}
      <section className={styles.experience} id="experience" aria-labelledby="experience-heading">
        <Sheet className={styles.experienceSheet}>
          <Folio num="02" kind="section" label="Praxe" gloss="Experience" />
          <div className={styles.experienceBody}>
            <h2 id="experience-heading" className={`${styles.sectionHeading} d-2`}>
              Experience
            </h2>
            <ExperienceTable />
          </div>
        </Sheet>
      </section>

      <Sheet as="section" className={styles.tail}>
        <Folio num="03" kind="section" label="Rejstřík" gloss="Index" />
        <div className={styles.tailBody}>
          <Nav href="/work" className={`${styles.tailLink} d-2`}>
            See the work
          </Nav>
        </div>
      </Sheet>
    </>
  )
}
