import { describe, expect, it } from 'vitest'
import { playerLabel } from '../src/pbp'
import type { RawEvent, Report } from '../src/types'

const report = {
  deel: {
    TtDeel: [{ RelGUID: 'a', Naam: 'Jan Jansen', RugNr: '14', Rol1e5: 'Y', Functie: 'S' }],
    TuDeel: [{ RelGUID: 'b', Naam: 'Piet Pieters', RugNr: '7', Rol1e5: 'N', Functie: 'S' }],
  },
  events: { GebNis: [] },
} as unknown as Report

describe('playerLabel', () => {
  it('uses roster name when allowed', () => {
    expect(playerLabel(report, 'H', 'a', '14', true)).toBe('Jan Jansen')
    expect(playerLabel(report, 'A', 'b', '7', true)).toBe('Piet Pieters')
  })
  it('falls back to number', () => {
    expect(playerLabel(report, 'H', 'a', '14', false)).toBe('nr. 14')
    expect(playerLabel(report, 'H', 'zz', '3', true)).toBe('nr. 3')
    expect(playerLabel(undefined, 'H', 'a', '14', true)).toBe('nr. 14')
  })
})

import { describeEvent } from '../src/describeEvent'
import type { GameEvent } from '../src/pbp'

const ev = (kind: GameEvent['kind'], raw: Partial<RawEvent>): GameEvent =>
  ({ minute: 1, period: 1, side: 'H', number: '4', kind, home: 0, away: 0, raw: { Text: '', ...raw } as RawEvent })

describe('describeEvent', () => {
  it('scores are good with short codes', () => {
    expect(describeEvent(ev('3-punter', {}))).toMatchObject({ short: '3P', tone: 'good', scored: true })
    expect(describeEvent(ev('vrijworp', {})).short).toBe('FT')
  })
  it('technical fouls use FoutCategorie', () => {
    expect(describeEvent(ev('foul', { Text: 'T', FoutCategorie: 2 })).short).toBe('T2')
    expect(describeEvent(ev('foul', { Text: '(T1)', FoutCategorie: 1 })).short).toBe('T1')
    expect(describeEvent(ev('foul', { Text: 'C', FoutCategorie: 0 })).short).toBe('T1')
  })
  it('personal fouls are bad, time-outs neutral', () => {
    expect(describeEvent(ev('foul', { Text: 'P2' }))).toMatchObject({ short: 'P2', tone: 'bad', scored: false })
    expect(describeEvent(ev('time-out', {})).tone).toBe('neutral')
  })
})
