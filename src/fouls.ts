// Since 2026-27 (FIBA): T = speler, cat. 1 or 2 (from the event's FoutCategorie);
// C/B are always cat. 1; DI (disruptief) no longer counts towards disqualification, FL (flagrant) does; U is the pre-2026 code.
// Codes observed in real GebType 30 events; "(…)" means the foul is not counted as a team foul.
const NAMES: Record<string, string> = {
  P: 'P',
  C: 'Technische fout (coach, cat. 1)',
  B: 'Technische fout (bank, cat. 1)',
  FL: 'Flagrante fout',
  DI: 'Disruptieve fout',
  U: 'Onsportieve fout',
  D: 'Diskwalificerende fout',
  BD: 'Diskwalificerende fout (delegatielid)',
}

/** `category` is the raw event's FoutCategorie (1 or 2); it only applies to player technicals. */
export function foulLabel(text: string, category?: number): string {
  const code = text.trim().replace(/^\((.*)\)$/, '$1')
  const m = /^([A-Z]+)(\d)?$/.exec(code)
  if (m && m[1] === 'T') return `Technische fout (speler, cat. ${category === 2 ? 2 : 1})`
  const name = m && NAMES[m[1]]
  if (!m || !name) return code ? `Fout (${code})` : 'Fout'
  return m[1] === 'P' ? `P${m[2] ?? ''}` : name
}
