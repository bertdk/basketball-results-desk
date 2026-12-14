import type { GameEvent } from './pbp'

export interface MomentView {
  short: string
  full: string
  tone: 'good' | 'bad' | 'neutral'
  /** the event changed the score */
  scored: boolean
}

const FOULS: Record<string, string> = {
  FL: 'Flagrante fout – telt mee voor diskwalificatie',
  DI: 'Disruptieve fout – telt niet mee voor diskwalificatie',
  U: 'Onsportieve fout',
  D: 'Diskwalificerende fout',
  BD: 'Diskwalificerende fout (delegatielid)',
}

const CAT = (n: number) =>
  n === 2 ? 'categorie 2 – telt niet mee voor diskwalificatie' : 'categorie 1 – telt mee voor diskwalificatie'

/** Short code, tone and full Dutch explanation of a play-by-play event. */
export function describeEvent(e: GameEvent): MomentView {
  switch (e.kind) {
    case 'vrijworp': return { short: 'FT', full: 'Vrije worp raak (+1)', tone: 'good', scored: true }
    case '2-punter': return { short: 'FG', full: 'Velddoelpunt (+2)', tone: 'good', scored: true }
    case '3-punter': return { short: '3P', full: 'Driepunter (+3)', tone: 'good', scored: true }
    case 'time-out': return { short: 'TO', full: 'Time-out', tone: 'neutral', scored: false }
  }
  const code = e.raw.Text.trim().replace(/^\((.*)\)$/, '$1')
  const m = /^([A-Z]+)(\d)?$/.exec(code)
  const kind = m?.[1]
  if (kind === 'P') return { short: `P${m![2] ?? ''}`, full: `Persoonlijke fout${m![2] ? ` (${m![2]}e)` : ''}`, tone: 'bad', scored: false }
  if (kind === 'T' || kind === 'C' || kind === 'B') {
    // coach/bank technicals are always category 1
    const cat = kind === 'T' && e.raw.FoutCategorie === 2 ? 2 : kind === 'T' ? (e.raw.FoutCategorie || 1) : 1
    const who = kind === 'T' ? 'speler' : kind === 'C' ? 'coach' : 'bank'
    return { short: `T${cat}`, full: `Technische fout (${who}), ${CAT(cat)}`, tone: 'bad', scored: false }
  }
  if (kind && FOULS[kind]) return { short: kind, full: FOULS[kind], tone: 'bad', scored: false }
  return { short: code || 'F', full: code ? `Fout (${code})` : 'Fout', tone: 'bad', scored: false }
}
