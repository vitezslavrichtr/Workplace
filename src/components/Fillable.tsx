import styles from './Fillable.module.css'

/**
 * A ruled blank.
 *
 * The only permitted representation of something the designer must supply
 * himself — a social handle, a tools list. It renders the label followed by a
 * ruled underscore, exactly like a blank on a printed form, so the gap reads
 * as a slot rather than as a bug.
 *
 * This is NOT the same as the omission rule: an unknown *fact* (a client, a
 * year) is absent from the DOM entirely. A Fillable is a slot the designer
 * owns and has not filled in yet.
 */
export function Fillable({ label, width = '6ch' }: { label: string; width?: string }) {
  return (
    <span className={styles.fillable}>
      <span className="mono">{label}</span>
      <span className={styles.blank} style={{ inlineSize: width }} aria-hidden="true" />
    </span>
  )
}
