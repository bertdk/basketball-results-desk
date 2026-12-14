import type { Match, RawTeamDetailTeam, Series } from './types'

export type Result = 'W' | 'V'

export interface Row {
  guid: string
  rank: number
  played: number
  wins: number
  losses: number
  points: number
  pf: number
  pa: number
  diff: number
  forfeits: number
  /** every game of this team was a forfeit */
  forfeitTeam: boolean
  form: Result[]
}

/** Played and already in the past (forfeits are sometimes booked for future dates). */
export const isPast = (m: Match) => m.played && m.when <= new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)

/** A game with a usable score that was not a forfeit. */
export const isRegular = (m: Match) => m.played && !m.noScore && m.forfeit === null

export function resultFor(m: Match, guid: string): Result | null {
  if (!m.played || m.noScore || m.homeScore === null || m.awayScore === null) return null
  const home = m.homeGuid === guid
  if (!home && m.awayGuid !== guid) return null
  return (home ? m.homeScore > m.awayScore : m.awayScore > m.homeScore) ? 'W' : 'V'
}

/** Standings are calculated from matches; forfeits count here but never in averages or form. */
export function computeStandingsFromMatches(series: Series): Row[] {
  const rows = new Map<string, Row>()
  for (const t of series.teams) {
    rows.set(t.guid, {
      guid: t.guid, rank: 0, played: 0, wins: 0, losses: 0, points: 0, pf: 0, pa: 0, diff: 0,
      forfeits: 0, forfeitTeam: false, form: [],
    })
  }
  for (const m of series.matches) {
    if (!m.played || m.noScore || m.homeScore === null || m.awayScore === null) continue
    for (const side of ['home', 'away'] as const) {
      const row = rows.get(side === 'home' ? m.homeGuid : m.awayGuid)
      if (!row) continue
      const pf = side === 'home' ? m.homeScore : m.awayScore
      const pa = side === 'home' ? m.awayScore : m.homeScore
      row.played++
      row.pf += pf
      row.pa += pa
      const won = pf > pa
      if (won) row.wins++
      else row.losses++
      const forfeited = m.forfeit === side
      if (forfeited) row.forfeits++
      row.points += won ? 2 : forfeited ? 0 : 1
    }
  }
  for (const row of rows.values()) {
    row.diff = row.pf - row.pa
    row.form = formOf(series.matches, row.guid, 5)
    row.forfeitTeam = row.played > 0 && row.forfeits === row.played
  }
  const list = [...rows.values()].sort(
    (a, b) =>
      Number(a.forfeitTeam) - Number(b.forfeitTeam) ||
      b.points - a.points ||
      b.diff - a.diff,
  )
  list.forEach((r, i) => (r.rank = i + 1))
  return list
}

/** Table order and points come straight from the API (spec §7); W-L/form are still ours. Scoped to one competition's own teams. */
export function mapOfficialStandings(teams: RawTeamDetailTeam[], matches: Match[]): Row[] {
  if (teams.length === 0) throw new Error('Officiële tabel is leeg')
  return teams.map((t) => {
    const wins = Number(t.wedWinst)
    const losses = Number(t.wedVerloren)
    const forfeitTeam = wins === 0 && losses === 0 && Number(t.wedAant) > 0
    const pf = Number(t.ptVoor)
    const pa = Number(t.ptTegen)
    return {
      guid: t.guid,
      rank: Number(t.rangNr),
      played: forfeitTeam ? 0 : wins + losses,
      wins,
      losses,
      points: Number(t.wedPunt),
      pf,
      pa,
      diff: pf - pa,
      forfeits: forfeitTeam ? Number(t.wedAant) : 0,
      forfeitTeam,
      form: formOf(matches, t.guid, 5),
    }
  })
}

/** Last n results, oldest first, regular games only. */
export function formOf(matches: Match[], guid: string, n: number): Result[] {
  return matches
    .filter((m) => isRegular(m) && (m.homeGuid === guid || m.awayGuid === guid))
    .map((m) => resultFor(m, guid)!)
    .slice(-n)
}

export interface Averages {
  games: number
  pf: number
  pa: number
  homePf: number | null
  awayPf: number | null
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function averages(matches: Match[], guid: string): Averages {
  const mine = matches.filter((m) => isRegular(m) && (m.homeGuid === guid || m.awayGuid === guid))
  const pf = (m: Match) => (m.homeGuid === guid ? m.homeScore! : m.awayScore!)
  const pa = (m: Match) => (m.homeGuid === guid ? m.awayScore! : m.homeScore!)
  return {
    games: mine.length,
    pf: avg(mine.map(pf)) ?? 0,
    pa: avg(mine.map(pa)) ?? 0,
    homePf: avg(mine.filter((m) => m.homeGuid === guid).map(pf)),
    awayPf: avg(mine.filter((m) => m.awayGuid === guid).map(pf)),
  }
}

export interface Insight {
  text: string
  weight: number
}
export interface Insights {
  strengths: string[]
  weaknesses: string[]
}

const f1 = (n: number) => n.toFixed(1).replace('.', ',')

/** Top 2 strengths and weaknesses, only after 5 played regular games. */
export function computeInsights(series: Series, guid: string, rows: Row[]): Insights | null {
  const mine = averages(series.matches, guid)
  if (mine.games < 5) return null
  const all = series.teams
    .map((t) => ({ guid: t.guid, a: averages(series.matches, t.guid) }))
    .filter((x) => x.a.games >= 5)
  const n = all.length
  const rankPf = 1 + all.filter((x) => x.a.pf > mine.pf).length
  const rankPa = 1 + all.filter((x) => x.a.pa < mine.pa).length
  const strengths: Insight[] = []
  const weaknesses: Insight[] = []
  // weight: how far from the middle of the series (0..1)
  const w = (rank: number) => Math.abs((n + 1) / 2 - rank) / ((n - 1) / 2 || 1)
  const place = (rank: number, good: Insight, bad: Insight) => {
    if (rank <= Math.ceil(n / 3)) strengths.push({ ...good, weight: w(rank) })
    else if (rank > n - Math.ceil(n / 3)) weaknesses.push({ ...bad, weight: w(rank) })
  }
  place(
    rankPa,
    { text: `Verdediging: ${Math.round(mine.pa)} punten tegen per wedstrijd (nr. ${rankPa} van ${n}).`, weight: 0 },
    { text: `Verdediging: ${Math.round(mine.pa)} punten tegen per wedstrijd (nr. ${rankPa} van ${n}).`, weight: 0 },
  )
  place(
    rankPf,
    { text: `Aanval: ${Math.round(mine.pf)} punten voor per wedstrijd (nr. ${rankPf} van ${n}).`, weight: 0 },
    { text: `Aanval: ${Math.round(mine.pf)} punten voor per wedstrijd (nr. ${rankPf} van ${n}).`, weight: 0 },
  )
  if (mine.homePf !== null && mine.awayPf !== null) {
    const gap = mine.awayPf - mine.homePf
    if (gap <= -5) weaknesses.push({ text: `Scoort uit ${f1(-gap)} punten minder dan thuis.`, weight: Math.min(1, -gap / 20) })
    else if (gap >= 5) strengths.push({ text: `Scoort uit ${f1(gap)} punten meer dan thuis.`, weight: Math.min(1, gap / 20) })
  }
  const wins = series.matches.filter((m) => isRegular(m) && resultFor(m, guid) === 'W')
  const margin = avg(wins.map((m) => Math.abs(m.homeScore! - m.awayScore!)))
  if (margin !== null && margin >= 15) strengths.push({ text: `Ruime zeges: gemiddeld ${f1(margin)} punten verschil.`, weight: Math.min(1, margin / 30) })
  const top = new Set(rows.slice(0, 2).map((r) => r.guid))
  const lostToTop = series.matches.filter((m) => {
    if (!isRegular(m) || resultFor(m, guid) !== 'V') return false
    return top.has(m.homeGuid === guid ? m.awayGuid : m.homeGuid)
  })
  if (lostToTop.length) {
    const diffs = lostToTop.map((m) => Math.abs(m.homeScore! - m.awayScore!)).join(' en ')
    weaknesses.push({ text: `Verloor van de top 2 (met ${diffs} punten).`, weight: 0.3 })
  }
  const top2 = (xs: Insight[]) => xs.sort((a, b) => b.weight - a.weight).slice(0, 2).map((x) => x.text)
  return { strengths: top2(strengths), weaknesses: top2(weaknesses) }
}

export const fmt1 = f1
