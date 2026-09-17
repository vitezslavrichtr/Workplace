import { notFound } from 'next/navigation'

import { CaseBlocks } from '@/components/CaseBlocks'
import { Folio } from '@/components/Folio'
import { NextPlate } from '@/components/NextPlate'
import { Rule } from '@/components/Rule'
import { Sheet } from '@/components/Sheet'
import { SpecList } from '@/components/SpecList'
import { getProject, getProjectNeighbours, orderedProjects } from '@/content/projects'
import { pageMetadata } from '@/lib/seo'

import styles from './case.module.css'

type Params = Promise<{ slug: string }>

/** Every case study is statically rendered at build time. */
export function generateStaticParams() {
  return orderedProjects.map((project) => ({ slug: project.slug }))
}

export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) return {}

  return pageMetadata({
    title: project.title,
    description: project.summary,
    path: `/work/${project.slug}`,
    image: project.cover.src,
    imageAlt: project.cover.alt,
    type: 'article',
  })
}

export default async function CaseStudyPage({ params }: { params: Params }) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) notFound()

  const { prev, next } = getProjectNeighbours(slug)
  const number = orderedProjects.findIndex((p) => p.slug === slug) + 1
  const plate = String(number).padStart(2, '0')

  return (
    <article>
      {/* --------------------------------------------------- plate head */}
      <Sheet as="header" className={styles.head}>
        <Folio num={plate} label={project.categories[0]} mark />

        <div className={styles.headBody}>
          <h1 className={`${styles.title} d-1`} data-scale={project.scale}>
            {project.title}
          </h1>
          <p className={`${styles.byline} mono`}>
            {[project.client, project.year, project.role[0]].filter(Boolean).join(' · ')}
          </p>
        </div>
      </Sheet>

      <Rule weight="strong" />

      {/* -------------------------------------------------- spec + lede */}
      <Sheet className={styles.intro}>
        <div className={styles.lede}>
          <p className="lede" lang="en">
            {project.summary}
          </p>
        </div>

        <div className={styles.spec}>
          <SpecList
            columns={1}
            items={[
              { label: 'Client', value: project.client },
              { label: 'Year', value: project.year },
              { label: 'Role', value: project.role.join(', ') },
              { label: 'Discipline', value: project.categories.join(', ') },
            ]}
          />
        </div>
      </Sheet>

      {/* ------------------------------------------------------- blocks */}
      <Sheet className={styles.blocks}>
        <CaseBlocks project={project} />
      </Sheet>

      {/* -------------------------------------------------- credits */}
      {project.credits?.length ? (
        <Sheet className={styles.credits}>
          <Folio label="Tiráž" gloss="Credits" />
          <div className={styles.creditsBody}>
            <SpecList
              columns={2}
              items={project.credits.map((c) => ({ label: c.role, value: c.name }))}
            />
          </div>
        </Sheet>
      ) : null}

      <NextPlate prev={prev} next={next} />
    </article>
  )
}
