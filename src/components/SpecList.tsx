import styles from './SpecList.module.css'

export interface SpecItem {
  label: string
  value?: string
}

/**
 * A definition list of facts.
 *
 * THE OMISSION RULE: an item with no value is absent from the DOM. Not a dash,
 * not "TBD", not a plausible-sounding guess. The table shrinks honestly.
 */
export function SpecList({
  items,
  columns = 2,
  className,
}: {
  items: SpecItem[]
  columns?: 1 | 2 | 4
  className?: string
}) {
  const present = items.filter((item) => item.value && item.value.trim().length > 0)
  if (present.length === 0) return null

  return (
    <dl
      className={[styles.list, className].filter(Boolean).join(' ')}
      data-columns={columns}
    >
      {present.map((item) => (
        <div key={item.label} className={styles.row}>
          <dt className="mono">{item.label}</dt>
          <dd className={`${styles.value} mono mono--ink`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
