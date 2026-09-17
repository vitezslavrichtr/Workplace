import { orderedProjects } from '@/content/projects'

/** URL-safe key for a discipline, e.g. "Tournament graphics" → "tournament-graphics". */
export const toKey = (label: string) =>
  label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export interface Discipline {
  key: string
  label: string
  count: number
}

/**
 * Every discipline that has at least one published plate, most used first.
 * A discipline with nothing behind it is never rendered.
 */
export function disciplines(): Discipline[] {
  const counts = new Map<string, { label: string; count: number }>()

  for (const project of orderedProjects) {
    for (const label of project.categories) {
      const key = toKey(label)
      const entry = counts.get(key)
      if (entry) entry.count += 1
      else counts.set(key, { label, count: 1 })
    }
  }

  /*
    A filter that matches exactly one plate is a link to that plate, not a
    filter — it makes the row long and tells the reader nothing. Only
    disciplines that actually group work are offered; a discipline with zero
    published plates is never rendered at all.
  */
  return [...counts.entries()]
    .map(([key, { label, count }]) => ({ key, label, count }))
    .filter((d) => d.count > 1)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

export function filterProjects(key?: string) {
  if (!key || key === 'all') return orderedProjects
  return orderedProjects.filter((p) => p.categories.some((c) => toKey(c) === key))
}
