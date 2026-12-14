export type SortDir = 'asc' | 'desc'
export interface SortState<K extends string> { key: K; dir: SortDir }

const collator = new Intl.Collator('nl', { numeric: true, sensitivity: 'base' })

export function sortRows<T, K extends keyof T & string>(rows: T[], { key, dir }: SortState<K>, tiebreak?: keyof T): T[] {
  const sign = dir === 'asc' ? 1 : -1
  const cmp = (a: unknown, b: unknown) =>
    typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a ?? ''), String(b ?? ''))
  return [...rows].sort((a, b) => sign * cmp(a[key], b[key]) || (tiebreak ? cmp(a[tiebreak], b[tiebreak]) : 0))
}

export function toggleSort<K extends string>(cur: SortState<K>, key: K, textKeys: K[]): SortState<K> {
  if (cur.key === key) return { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' }
  return { key, dir: textKeys.includes(key) ? 'asc' : 'desc' }
}
