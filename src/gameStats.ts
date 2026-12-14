import type { BoxScore } from './pbp'
import type { RawEvent } from './types'

export interface Pair { home: number; away: number }

/** Free throws awarded per team: a foul text ending in a digit (P2, P1, T1) = that many FTs for the opponent; plain "P" awards none. */
export function ftAttempts(events: RawEvent[]): Pair {
  const out = { home: 0, away: 0 }
  for (const e of events) {
    if (e.GebType !== 30 || (e.TofU !== 'T' && e.TofU !== 'U')) continue
    const n = /(\d)\s*$/.exec(e.Text ?? '')
    if (n) out[e.TofU === 'T' ? 'away' : 'home'] += Number(n[1])
  }
  return out
}

export function biggestLead(timeline: BoxScore['timeline']): Pair {
  const out = { home: 0, away: 0 }
  for (const t of timeline) {
    out.home = Math.max(out.home, t.home - t.away)
    out.away = Math.max(out.away, t.away - t.home)
  }
  return out
}

/** Number of times the lead passes from one team to the other (a tie in between does not matter). */
export function leadChanges(timeline: BoxScore['timeline']): number {
  let leader = 0
  let n = 0
  for (const t of timeline) {
    const s = Math.sign(t.home - t.away)
    if (s === 0) continue
    if (leader !== 0 && s !== leader) n++
    leader = s
  }
  return n
}

/** Minutes each team led; the score holds from one scoring event until the next, up to `endMinute`. Ties count for neither. */
export function timeLeading(timeline: BoxScore['timeline'], endMinute: number): Pair {
  const out = { home: 0, away: 0 }
  let prev = 0
  let h = 0
  let a = 0
  const add = (until: number) => {
    const dt = Math.max(0, until - prev)
    if (h > a) out.home += dt
    else if (a > h) out.away += dt
    prev = Math.max(prev, until)
  }
  for (const t of timeline) {
    add(t.minute)
    h = t.home
    a = t.away
  }
  add(endMinute)
  return out
}

export function benchPoints(box: Pick<BoxScore, 'home' | 'away'>): Pair {
  const sum = (l: BoxScore['home']) => l.filter((p) => !p.starter).reduce((s, p) => s + p.points, 0)
  return { home: sum(box.home), away: sum(box.away) }
}
