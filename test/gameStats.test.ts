import { describe, expect, it } from 'vitest'
import fixture from './fixture-report.json'
import { buildBoxScore } from '../src/pbp'
import { benchPoints, biggestLead, ftAttempts, leadChanges, timeLeading } from '../src/gameStats'
import type { RawEvent, Report } from '../src/types'

const foul = (TofU: string, Text: string) => ({ GebType: 30, TofU, Text }) as RawEvent
const tl = (...s: [number, number, number][]) => s.map(([minute, home, away]) => ({ minute, home, away }))

describe('game stats', () => {
  it('credits free throws to the opponent of the fouling team', () => {
    const a = ftAttempts([foul('T', 'P2'), foul('U', 'P1'), foul('T', 'P'), foul('U', 'T1'), { GebType: 10, TofU: 'T', Text: '1 (1-0)' } as RawEvent])
    expect(a).toEqual({ home: 2, away: 2 })
  })
  it('computes lead metrics', () => {
    const t = tl([1, 2, 0], [3, 2, 3], [5, 5, 3], [6, 5, 5], [8, 5, 7])
    expect(biggestLead(t)).toEqual({ home: 2, away: 2 })
    expect(leadChanges(t)).toBe(3)
    expect(timeLeading(t, 10)).toEqual({ home: 3, away: 4 })
  })
  it('counts only non-starters as bench', () => {
    const p = (starter: boolean, points: number) => ({ starter, points }) as never
    expect(benchPoints({ home: [p(true, 10), p(false, 4)], away: [p(false, 7)] })).toEqual({ home: 4, away: 7 })
  })
  it('fixture: attempts cover made free throws', () => {
    const r = fixture as unknown as Report
    const box = buildBoxScore(r)
    const att = ftAttempts(r.events.GebNis)
    const made = (l: typeof box.home) => l.reduce((s, p) => s + p.ft, 0)
    expect(att.home).toBeGreaterThanOrEqual(made(box.home))
    expect(att.away).toBeGreaterThanOrEqual(made(box.away))
    const led = timeLeading(box.timeline, 40)
    expect(led.home + led.away).toBeLessThanOrEqual(40)
  })
})
