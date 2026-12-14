import type { RawEvent, Report } from './types'

export interface Period {
  n: number
  length: number
  /** elapsed game minutes at period start / end */
  start: number
  end: number
}
export interface PlayerTime {
  relGuid: string
  number: string
  /** on-court stretches in elapsed game minutes */
  stints: [number, number][]
  minutes: number
  plusMinus: number
}
export interface PeriodCheck {
  side: 'H' | 'A'
  period: number
  /** on-court player-minutes; expected 5 x period length */
  playerMinutes: number
  expected: number
}
export interface PlayerMinutes {
  periods: Period[]
  home: PlayerTime[]
  away: PlayerTime[]
  checks: PeriodCheck[]
}
export interface Options {
  periodMinutes?: number
  overtimeMinutes?: number
  regularPeriods?: number
}

const SCORE = /^(-?\d+)\s*\((\d+)-(\d+)\)/

/**
 * Minuut is a 1-based minute slot: `in` at minute m starts at m-1, `uit` at minute m ends at m.
 * The log is whole-minute, so all times are approximate. Open stints are closed at each period end.
 */
export function computePlayerMinutes(report: Report, opts: Options = {}): PlayerMinutes {
  const { periodMinutes = 10, overtimeMinutes = 5, regularPeriods = 4 } = opts
  const events: RawEvent[] = [...report.events.GebNis].sort((a, b) => a.Index - b.Index)
  // period 99 is the end-of-game marker
  const real = events.filter((e) => e.Periode >= 1 && e.Periode < 99)
  const maxPeriod = Math.max(regularPeriods, ...real.map((e) => e.Periode))
  const periods: Period[] = []
  let t = 0
  for (let n = 1; n <= maxPeriod; n++) {
    const length = n <= regularPeriods ? periodMinutes : overtimeMinutes
    periods.push({ n, length, start: t, end: t + length })
    t += length
  }

  type Side = 'H' | 'A'
  const players = new Map<string, PlayerTime>()
  const lastEnd = new Map<string, number>()
  const open = new Map<string, number>()
  const onCourt: Record<Side, Set<string>> = { H: new Set(), A: new Set() }
  const sideOf = (k: string) => k[0] as Side
  const key = (side: Side, e: { RelGUID: string; RugNr: string }) => `${side}:${e.RelGUID || '#' + e.RugNr}`
  const touch = (k: string, e: { RelGUID: string; RugNr: string }) => {
    if (!players.has(k)) players.set(k, { relGuid: e.RelGUID, number: e.RugNr, stints: [], minutes: 0, plusMinus: 0 })
  }
  const start = (k: string, at: number) => {
    if (open.has(k)) return
    open.set(k, at)
    onCourt[sideOf(k)].add(k)
  }
  const stop = (k: string, at: number) => {
    const from = open.get(k)
    if (from === undefined) return
    open.delete(k)
    lastEnd.set(k, at)
    onCourt[sideOf(k)].delete(k)
    if (at <= from) return
    const st = players.get(k)!.stints
    const prev = st[st.length - 1]
    if (prev && prev[1] === from) prev[1] = at
    else st.push([from, at])
  }

  if (!real.some((e) => e.GebType === 50)) {
    const add = (list: Report['deel']['TtDeel'] | undefined, side: Side) =>
      list?.filter((p) => p.Functie === 'S' && p.Rol1e5 === 'Y').forEach((p) => {
        touch(key(side, p), p)
        start(key(side, p), 0)
      })
    add(report.deel.TtDeel, 'H')
    add(report.deel.TuDeel, 'A')
  }

  let home = 0
  let away = 0
  let current = 0
  const endCurrent = () => {
    const p = periods[current - 1]
    if (p) [...open.keys()].forEach((k) => stop(k, p.end))
  }
  for (const e of real) {
    if (e.Periode !== current) {
      if (current) endCurrent()
      current = e.Periode
    }
    const p = periods[e.Periode - 1]
    const side: Side | null = e.TofU === 'T' ? 'H' : e.TofU === 'U' ? 'A' : null
    if (!side) continue
    if (e.GebType === 50) {
      const k = key(side, e)
      touch(k, e)
      if (e.Text === 'in') start(k, Math.max(p.start + e.Minuut - 1, lastEnd.get(k) ?? 0))
      else if (e.Text === 'uit') {
        start(k, p.start)
        stop(k, p.start + Math.min(p.length, e.Minuut))
      }
    } else if (e.GebType === 10) {
      const m = SCORE.exec(e.Text)
      if (!m) continue
      const diff = Number(m[2]) - home - (Number(m[3]) - away)
      home = Number(m[2])
      away = Number(m[3])
      if (diff === 0) continue
      for (const k of onCourt.H) players.get(k)!.plusMinus += diff
      for (const k of onCourt.A) players.get(k)!.plusMinus -= diff
    }
  }
  if (current) endCurrent()

  const totals = new Map<string, number>()
  for (const [k, p] of players) {
    p.minutes = p.stints.reduce((s, [a, b]) => s + (b - a), 0)
    for (const per of periods)
      for (const [a, b] of p.stints) {
        const o = Math.min(b, per.end) - Math.max(a, per.start)
        if (o > 0) totals.set(`${sideOf(k)}${per.n}`, (totals.get(`${sideOf(k)}${per.n}`) ?? 0) + o)
      }
  }
  const checks: PeriodCheck[] = []
  for (const side of ['H', 'A'] as const)
    for (const per of periods) {
      const playerMinutes = totals.get(`${side}${per.n}`) ?? 0
      if (playerMinutes || per.n <= regularPeriods) checks.push({ side, period: per.n, playerMinutes, expected: 5 * per.length })
    }
  const list = (s: Side) => [...players].filter(([k]) => sideOf(k) === s).map(([, v]) => v)
  return { periods, home: list('H'), away: list('A'), checks }
}
