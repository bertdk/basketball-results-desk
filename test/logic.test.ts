import { describe, expect, it } from 'vitest'
import fixture from './fixture-report.json'
import { buildBoxScore } from '../src/pbp'
import { DEFAULT_POULE } from '../src/config'
import { computeStandingsFromMatches, formOf, mapOfficialStandings } from '../src/domain'
import { isFavorite, parseFavorites, toggleFavorite } from '../src/favorites'
import { normalizeMatch } from '../src/api'
import type { Match, RawTeamDetailTeam, Report, Series } from '../src/types'

describe('box score', () => {
  it('player totals equal the official result', () => {
    const [h, a] = fixture.official.split('-').map(Number)
    const box = buildBoxScore(fixture as unknown as Report)
    expect(box.homeTotal).toBe(h)
    expect(box.awayTotal).toBe(a)
    expect(box.home.reduce((s, p) => s + p.points, 0)).toBe(h)
    expect(box.away.reduce((s, p) => s + p.points, 0)).toBe(a)
    expect(box.periods.reduce((s, p) => s + p[0], 0)).toBe(h)
  })
})

const raw = (g: string, h: string, a: string, uitslag: string, d: string) =>
  normalizeMatch({ guid: g, tTGUID: h, tTNaam: h, tUGUID: a, tUNaam: a, datumString: d, beginTijd: '20.00', gespeeld: uitslag ? 'G' : 'N', uitslag, pouleGUID: 'P', pouleNaam: 'P' })

describe('standings', () => {
  const matches: Match[] = [
    raw('1', 'A', 'B', ' 80- 70', '01-10-2026'),
    raw('2', 'B', 'C', ' 60- 65', '08-10-2026'),
    raw('3', 'A', 'C', ' 20-  0  BFOR', '15-10-2026'),
    raw('4', 'C', 'B', '', '22-10-2026'),
    raw('5', 'B', 'A', ' 10- 20', '29-10-2026'),
  ]
  const series: Series = {
    pouleGuid: 'P', pouleName: 'P', fetchedAt: 0, matches,
    teams: ['A', 'B', 'C'].map((g) => ({ guid: g, name: g, short: g })),
  }
  it('parses forfeits and counts them in the table but not in form', () => {
    expect(matches[2].forfeit).toBe('away')
    const rows = computeStandingsFromMatches(series)
    expect(rows.map((r) => r.guid)).toEqual(['A', 'B', 'C'])
    expect(rows[0]).toMatchObject({ wins: 3, losses: 0, points: 6, pf: 120 })
    expect(rows.find((r) => r.guid === 'C')!.points).toBe(2)
    expect(formOf(matches, 'A', 5)).toEqual(['W', 'W'])
  })
})

describe('official standings', () => {
  const matches: Match[] = [raw('1', 'A', 'B', ' 80- 70', '01-10-2026')]
  // shape mirrors the real PouleByGuid/TeamDetailByGuid team entries
  const teams: RawTeamDetailTeam[] = [
    { naam: 'Stevoort BBC HSE C', guid: 'B', rangNr: '  5', wedAant: '13', wedPunt: '21', ptVoor: '825', ptTegen: '867', wedWinst: '7', wedVerloren: '6', opmerk: '' },
    { naam: 'Nieuwerkerken HSE A', guid: 'A', rangNr: '  6', wedAant: '13', wedPunt: '21', ptVoor: '872', ptTegen: '829', wedWinst: '7', wedVerloren: '6', opmerk: '' },
    { naam: 'BC Maasmechelen HSE A', guid: 'C', rangNr: ' 14', wedAant: '26', wedPunt: '0', ptVoor: '0', ptTegen: '520', wedWinst: '0', wedVerloren: '0', opmerk: '' },
  ]
  it('uses the API order directly, including ties the computed table would break differently', () => {
    const rows = mapOfficialStandings(teams, matches)
    expect(rows.map((r) => r.guid)).toEqual(['B', 'A', 'C'])
    expect(rows[0]).toMatchObject({ rank: 5, wins: 7, losses: 6, pf: 825, pa: 867, diff: -42, forfeitTeam: false })
    expect(rows[2]).toMatchObject({ rank: 14, forfeitTeam: true, forfeits: 26, played: 0 })
  })
})

describe('venue address', () => {
  it('builds the full address and maps url', async () => {
    const { buildAddress, mapsUrl } = await import('../src/venue')
    const addr = buildAddress({ naam: 'Sporthal', adres: { straat: 'Dorpsstraat', huisNr: 12, huisNrToev: 'a', postcode: '1234 AB', plaats: 'Zwolle' } })
    expect(addr).toBe('Dorpsstraat 12a, 1234 AB Zwolle')
    expect(buildAddress({ adres: { plaats: 'Zwolle' } })).toBe('Zwolle')
    expect(buildAddress(null)).toBeNull()
    expect(mapsUrl('Sporthal', addr)).toBe('https://www.google.com/maps/search/?api=1&query=Sporthal%2C%20Dorpsstraat%2012a%2C%201234%20AB%20Zwolle')
  })
})

describe('spreadTimes', () => {
  const ev = (Index: number, Minuut: number, text = '2 (2-0)', RugNr = '5', GebType = 10, TofU = 'T', Periode = 1) =>
    ({ GebType, Index, Periode, Minuut, TofU, RelGUID: 'r', RugNr, Text: text })
  it('orders events within a minute inside (minute-1, minute]', async () => {
    const { spreadTimes } = await import('../src/spreadTime')
    const t = spreadTimes([ev(1, 3), ev(2, 3, '3 (2-3)', '7', 10, 'U'), ev(3, 3, '', '7', 30, 'U'), ev(4, 4)])
    expect(t[0]).toBeLessThan(t[1])
    expect(t[1]).toBeLessThan(t[2])
    expect(t[2]).toBe(3)
    expect(t[0]).toBeGreaterThan(2)
    expect(t[3]).toBe(4)
  })
  it('lets two consecutive FTs by one player share a slot, but not with an event between', async () => {
    const { spreadTimes } = await import('../src/spreadTime')
    const ft = (i: number, n: string) => ev(i, 5, '1 (1-0)', n)
    const pair = spreadTimes([ft(1, '5'), ft(2, '5')])
    expect(pair[0]).toBe(pair[1])
    const split = spreadTimes([ft(1, '5'), ev(2, 5, '', '9', 30, 'U'), ft(3, '5')])
    expect(new Set(split).size).toBe(3)
  })
  it('keeps period boundaries', async () => {
    const { spreadTimes } = await import('../src/spreadTime')
    const t = spreadTimes([ev(1, 1, '2 (2-0)', '5', 10, 'T', 2), ev(2, 1, '2 (2-2)', '6', 10, 'U', 2)])
    expect(t[0]).toBeGreaterThan(10)
    expect(t[1]).toBe(11)
  })
})

describe('favorites across competitions', () => {
  it('migrates the legacy single-competition favorites (plain team guids)', () => {
    const migrated = parseFavorites(JSON.stringify(['A', 'B']))
    expect(migrated).toEqual([
      { pouleGuid: DEFAULT_POULE, guid: 'A' },
      { pouleGuid: DEFAULT_POULE, guid: 'B' },
    ])
  })

  it('keeps favorites from different competitions separate', () => {
    let favs = toggleFavorite([], 'P1', 'team-1')
    favs = toggleFavorite(favs, 'P2', 'team-1')
    expect(isFavorite(favs, 'P1', 'team-1')).toBe(true)
    expect(isFavorite(favs, 'P2', 'team-1')).toBe(true)
    // same team guid in a third, unrelated competition is not a favorite
    expect(isFavorite(favs, 'P3', 'team-1')).toBe(false)
    favs = toggleFavorite(favs, 'P1', 'team-1')
    expect(isFavorite(favs, 'P1', 'team-1')).toBe(false)
    expect(isFavorite(favs, 'P2', 'team-1')).toBe(true)
  })

  it('passes already-migrated favorites through unchanged', () => {
    const stored = JSON.stringify([{ pouleGuid: 'P1', guid: 'x' }])
    expect(parseFavorites(stored)).toEqual([{ pouleGuid: 'P1', guid: 'x' }])
  })
})

describe('per-competition standings isolation', () => {
  it('computes rank and strengths within one competition only', () => {
    const seriesA: Series = {
      pouleGuid: 'P1', pouleName: 'A', fetchedAt: 0,
      teams: ['X', 'Y'].map((g) => ({ guid: g, name: g, short: g })),
      matches: [raw('m1', 'X', 'Y', ' 90- 10', '01-10-2026')],
    }
    const seriesB: Series = {
      pouleGuid: 'P2', pouleName: 'B', fetchedAt: 0,
      teams: ['X', 'Z'].map((g) => ({ guid: g, name: g, short: g })),
      matches: [raw('m2', 'X', 'Z', ' 10- 90', '01-10-2026')],
    }
    // the same team guid "X" dominates in P1 but loses heavily in P2; each table only reflects its own matches
    const rowsA = computeStandingsFromMatches(seriesA)
    const rowsB = computeStandingsFromMatches(seriesB)
    expect(rowsA.find((r) => r.guid === 'X')).toMatchObject({ wins: 1, losses: 0, pf: 90, pa: 10 })
    expect(rowsB.find((r) => r.guid === 'X')).toMatchObject({ wins: 0, losses: 1, pf: 10, pa: 90 })
  })
})
