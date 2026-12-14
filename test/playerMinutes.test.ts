import { describe, expect, it } from 'vitest'
import fixture from './fixture-report.json'
import { computePlayerMinutes } from '../src/playerMinutes'
import type { RawEvent, Report } from '../src/types'

let idx = 0
const ev = (Periode: number, Minuut: number, TofU: string, RugNr: string, GebType: number, Text: string): RawEvent =>
  ({ GebType, Index: idx++, Periode, Minuut, TofU, RelGUID: 'P' + RugNr, RugNr, Text })
const report = (GebNis: RawEvent[]): Report => ({ deel: { TtDeel: [], TuDeel: [] }, events: { GebNis } })

describe('player minutes and plus/minus', () => {
  it('computes stints, minutes and +/- from substitutions and running score', () => {
    idx = 0
    const r = report([
      ev(1, 1, 'T', '1', 50, 'in'), ev(1, 1, 'U', '9', 50, 'in'),
      ev(1, 2, 'T', '1', 10, '2 (2-0)'),
      ev(1, 3, 'T', '2', 50, 'in'), ev(1, 3, 'T', '1', 50, 'uit'),
      ev(1, 4, 'U', '9', 10, '3 (2-3)'),
      ev(1, 10, 'T', '2', 50, 'uit'), ev(1, 10, 'U', '9', 50, 'uit'),
      ev(99, 99, 'X', '', 40, 'einde'),
    ])
    const res = computePlayerMinutes(r)
    const h = (n: string) => res.home.find((p) => p.number === n)!
    expect(h('1').stints).toEqual([[0, 3]])
    expect(h('1').minutes).toBe(3)
    expect(h('1').plusMinus).toBe(2)
    expect(h('2').stints).toEqual([[2, 10]])
    expect(h('2').plusMinus).toBe(-3)
    expect(res.away[0].plusMinus).toBe(1)
    expect(res.away[0].minutes).toBe(10)
    expect(res.periods).toHaveLength(4)
  })

  it('closes open stints at period end and supports overtime', () => {
    idx = 0
    const res = computePlayerMinutes(report([
      ev(4, 1, 'T', '1', 50, 'in'),
      ev(5, 1, 'T', '1', 50, 'in'), ev(5, 3, 'T', '1', 50, 'uit'),
    ]))
    expect(res.periods).toHaveLength(5)
    expect(res.home[0].stints).toEqual([[30, 43]])
    expect(res.home[0].minutes).toBe(13)
  })

  it('fixture: about five players on court per team and period (whole-minute log)', () => {
    const res = computePlayerMinutes(fixture as unknown as Report)
    const bad = res.checks.filter((c) => Math.abs(c.playerMinutes - c.expected) > 0.15 * c.expected)
    expect(bad).toEqual([])
  })
})
