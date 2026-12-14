import type { RawEvent } from './types'

const FT = /^1\s*\(/

const isFt = (e: RawEvent) => e.GebType === 10 && FT.test(e.Text)

/**
 * The log has whole-minute resolution. Spread the events of each minute (given in
 * play order) evenly over (minute-1, minute]; the last one lands on the minute.
 * Two consecutive free throws by the same player share one slot.
 * Returns a fractional game time (minutes) per event.
 */
export function spreadTimes(events: RawEvent[], periodMinutes = 10): number[] {
  const out = new Array<number>(events.length)
  let i = 0
  while (i < events.length) {
    let j = i
    while (j < events.length && events[j].Periode === events[i].Periode && events[j].Minuut === events[i].Minuut) j++
    const slots: number[][] = []
    for (let k = i; k < j; k++) {
      const prev = events[k - 1]
      const pair = k > i && isFt(events[k]) && isFt(prev) && prev.TofU === events[k].TofU && prev.RugNr === events[k].RugNr
      if (pair) slots[slots.length - 1].push(k)
      else slots.push([k])
    }
    const start = (events[i].Periode - 1) * periodMinutes
    const end = start + events[i].Minuut
    const lo = Math.max(end - 1, start)
    slots.forEach((s, n) => s.forEach((k) => (out[k] = lo + ((end - lo) * (n + 1)) / slots.length)))
    i = j
  }
  return out
}
