import type { Match } from './types'

const DAYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za']
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']

export const parseWhen = (when: string) => {
  const [d, t] = when.split('T')
  const [y, m, day] = d.split('-').map(Number)
  const [h, mi] = t.split(':').map(Number)
  return new Date(y, m - 1, day, h, mi)
}
const p2 = (n: number) => String(n).padStart(2, '0')
export const dayMonth = (when: string) => { const d = parseWhen(when); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}` }
export const time = (when: string) => when.slice(11, 16)
export const longDate = (when: string) => { const d = parseWhen(when); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const shortDay = (when: string) => { const d = parseWhen(when); return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}` }
export const monthName = (m: number) => MONTHS[m]
export const stamp = (ms: number) =>
  new Date(ms).toLocaleString('nl-BE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const score = (m: Match) =>
  m.homeScore === null ? 'n.v.t.' : `${m.homeScore} – ${m.awayScore}`

/** Monday-based week key */
export const weekStart = (when: string) => {
  const d = parseWhen(when)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}
