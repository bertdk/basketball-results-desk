import { foulLabel } from './fouls'
import { spreadTimes } from './spreadTime'
import type { RawEvent, RawParticipant, Report } from './types'

export interface PlayerLine {
  relGuid: string
  number: string
  name: string
  starter: boolean
  p2: number
  p3: number
  ft: number
  fouls: number
  points: number
}
export interface GameEvent {
  minute: number
  period: number
  side: 'H' | 'A'
  number: string
  kind: Moment['kind'] | 'time-out' | 'foul'
  detail?: string
  raw: RawEvent
  home: number
  away: number
}
export interface Moment {
  minute: number
  side: 'H' | 'A'
  number: string
  kind: 'vrijworp' | '2-punter' | '3-punter'
  raw: RawEvent
  home: number
  away: number
}
export interface BoxScore {
  home: PlayerLine[]
  away: PlayerLine[]
  homeTotal: number
  awayTotal: number
  /** points per period [home, away] */
  periods: [number, number][]
  /** running score after each scoring event for the score chart: [elapsed fraction, home, away] */
  timeline: { minute: number; t: number; home: number; away: number }[]
  teamFouls: { home: number; away: number }
  timeouts: { home: number; away: number }
  lastMoments: Moment[]
  /** every scoring, foul and time-out event in game order */
  events: GameEvent[]
}

const SCORE = /^(-?\d+)\s*\((\d+)-(\d+)\)/

export function buildBoxScore(report: Report, periodMinutes = 10): BoxScore {
  const events: RawEvent[] = [...report.events.GebNis].sort((a, b) => a.Index - b.Index)
  const lines = new Map<string, PlayerLine>()
  const mk = (p: RawParticipant, side: 'H' | 'A') => {
    lines.set(`${side}:${p.RelGUID}`, {
      relGuid: p.RelGUID, number: p.RugNr, name: p.Naam, starter: p.Rol1e5 === 'Y',
      p2: 0, p3: 0, ft: 0, fouls: 0, points: 0,
    })
  }
  report.deel.TtDeel.filter((p) => p.Functie === 'S').forEach((p) => mk(p, 'H'))
  report.deel.TuDeel?.filter((p) => p.Functie === 'S').forEach((p) => mk(p, 'A'))
  const line = (e: RawEvent) => {
    const key = `${e.TofU === 'T' ? 'H' : 'A'}:${e.RelGUID}`
    if (!lines.has(key)) {
      lines.set(key, { relGuid: e.RelGUID, number: e.RugNr, name: '', starter: false, p2: 0, p3: 0, ft: 0, fouls: 0, points: 0 })
    }
    return lines.get(key)!
  }
  let home = 0
  let away = 0
  const perPeriod = new Map<number, [number, number]>()
  const timeline: BoxScore['timeline'] = []
  const moments: Moment[] = []
  const all: GameEvent[] = []
  const teamFouls = { home: 0, away: 0 }
  const timeouts = { home: 0, away: 0 }
  const times = spreadTimes(events, periodMinutes)
  for (const [idx, e] of events.entries()) {
    const side = e.TofU === 'T' ? 'H' : e.TofU === 'U' ? 'A' : null
    if (!side) continue
    if (e.GebType === 10) {
      const m = SCORE.exec(e.Text)
      if (!m) continue
      const pts = Number(m[1])
      const pl = line(e)
      pl.points += pts
      if (Math.abs(pts) === 1) pl.ft += pts
      else if (Math.abs(pts) === 2) pl.p2 += Math.sign(pts)
      else if (Math.abs(pts) === 3) pl.p3 += Math.sign(pts)
      const pp = perPeriod.get(e.Periode) ?? [0, 0]
      pp[side === 'H' ? 0 : 1] += pts
      perPeriod.set(e.Periode, pp)
      // the log's running score is authoritative
      home = Number(m[2])
      away = Number(m[3])
      const minute = (e.Periode - 1) * periodMinutes + e.Minuut
      timeline.push({ minute, t: times[idx], home, away })
      if (pts !== 0) all.push({ minute, period: e.Periode, side, number: e.RugNr, kind: Math.abs(pts) === 1 ? 'vrijworp' : Math.abs(pts) === 2 ? '2-punter' : '3-punter', raw: e, home, away })
      if (pts > 0) moments.push({ minute, side, number: e.RugNr, kind: pts === 1 ? 'vrijworp' : pts === 2 ? '2-punter' : '3-punter', raw: e, home, away })
    } else if (e.GebType === 30) {
      line(e).fouls++
      all.push({ minute: (e.Periode - 1) * periodMinutes + e.Minuut, period: e.Periode, side, number: e.RugNr, kind: 'foul', detail: foulLabel(e.Text, e.FoutCategorie), raw: e, home, away })
      teamFouls[side === 'H' ? 'home' : 'away']++
    } else if (e.GebType === 20) {
      timeouts[side === 'H' ? 'home' : 'away']++
      all.push({ minute: (e.Periode - 1) * periodMinutes + e.Minuut, period: e.Periode, side, number: e.RugNr, kind: 'time-out', raw: e, home, away })
    }
  }
  const periods = [...perPeriod.keys()].sort((a, b) => a - b).map((k) => perPeriod.get(k)!)
  const side = (s: 'H' | 'A') =>
    [...lines].filter(([k]) => k.startsWith(s)).map(([, v]) => v).filter((p) => p.points || p.fouls || p.starter || p.name)
      .sort((a, b) => b.points - a.points)
  return {
    home: side('H'), away: side('A'), homeTotal: home, awayTotal: away,
    periods, timeline, teamFouls, timeouts, lastMoments: moments.slice(-3).reverse(), events: all,
  }
}

/** Roster name when names are allowed and known, else "nr. N". */
export function playerLabel(report: Report | undefined, side: 'H' | 'A', relGuid: string, number: string, showNames: boolean): string {
  if (showNames && report) {
    const roster = side === 'H' ? report.deel.TtDeel : report.deel.TuDeel
    const p = roster?.find((r) => r.RelGUID === relGuid && r.Naam)
    if (p) return p.Naam
  }
  return `nr. ${number}`
}
