import { experience } from '@/content/site'

import styles from './ExperienceTable.module.css'

/**
 * Experience as a table, because it is tabular data — years, organisation,
 * role. A real <table> with a caption, so it is announced as one. No boxes, no
 * zebra, no vertical rules: the hairlines do all the separating.
 *
 * It remains a <table> at every width; on a phone each row becomes two lines.
 *
 * Three real jobs sit still. They are facts, not effects.
 *
 * The 2024 overlap between Riot Games and SINNERS is real and is not smoothed
 * out. No fourth row may be added without a real job behind it.
 */
export function ExperienceTable() {
  return (
    <table className={styles.table}>
      <caption className="sr-only">Experience, most recent first</caption>
      <thead>
        <tr className={styles.head}>
          <th scope="col" className="mono">
            Years
          </th>
          <th scope="col" className="mono">
            Organisation
          </th>
          <th scope="col" className="mono">
            Role
          </th>
        </tr>
      </thead>
      <tbody>
        {experience.map((entry, i) => (
          <tr key={`${entry.period}-${entry.role}`} className={styles.row}>
            <td className={`${styles.years} mono`}>
              {i === 0 ? <span className={styles.mark} aria-hidden="true" /> : null}
              <span className={styles.period}>{entry.period}</span>
            </td>
            <th scope="row" className={`${styles.org} d-3`}>
              {entry.organisation}
            </th>
            <td className={`${styles.role} mono`}>{entry.role}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
