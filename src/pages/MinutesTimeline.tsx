import type { PlayerMinutes, PlayerTime } from '../playerMinutes'

const label = (n: number) => (n <= 4 ? `Q${n}` : n === 5 ? 'OT' : `OT${n - 4}`)
const clock = (t: number, per: PlayerMinutes['periods']) => {
  const p = per.find((x) => t <= x.end) ?? per[per.length - 1]
  return `${label(p.n)} min ${Math.round(t - p.start)}`
}

/** Per-player on-court bars over the full game time; period ends are ticks. */
export function MinutesTimeline({ data, players, nameOf }: {
  data: PlayerMinutes
  players: PlayerTime[]
  nameOf: (p: PlayerTime) => string
}) {
  const total = data.periods[data.periods.length - 1].end
  const pct = (t: number) => `${(t / total) * 100}%`
  return (
    <div className="tl" role="list" aria-label="Speeltijd per speler over de wedstrijd">
      <div className="tl-row tl-head" aria-hidden="true">
        <span />
        <div className="tl-bar">
          {data.periods.map((p) => (
            <span key={p.n} className="tl-q" style={{ left: pct(p.start), width: `${(p.length / total) * 100}%` }}>{label(p.n)}</span>
          ))}
        </div>
      </div>
      {players.map((p) => {
        const text = `${nameOf(p)}: ${p.minutes} min${p.stints.length ? ` (${p.stints.map(([a, b]) => `${clock(a, data.periods)} tot ${clock(b, data.periods)}`).join('; ')})` : ''}`
        return (
          <div key={p.relGuid + p.number} className="tl-row" role="listitem" aria-label={text} title={text}>
            <span className="tl-name">{nameOf(p)}</span>
            <svg className="tl-bar" viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" aria-hidden="true">
              {p.stints.map(([a, b]) => <rect key={a} x={a} y={0} width={b - a} height={1} className="tl-on" />)}
              {data.periods.map((q) => <line key={q.n} x1={q.end} x2={q.end} y1={0} y2={1} className="tl-tick" vectorEffect="non-scaling-stroke" />)}
            </svg>
          </div>
        )
      })}
    </div>
  )
}
