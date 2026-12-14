import { describeEvent } from './describeEvent'
import { playerLabel, type GameEvent } from './pbp'
import type { Report } from './types'

function Row({ x, report, showNames }: { x: GameEvent; report?: Report; showNames: boolean }) {
  const v = describeEvent(x)
  const who = x.kind === 'time-out' ? '' : playerLabel(report, x.side, x.raw.RelGUID, x.number, showNames)
  const cell = (
    <div className={`mo-ev ${v.tone} ${x.side === 'H' ? 'l' : 'r'}`}>
      <span className="mo-badge">{v.short}</span>
      {who && <span className="mo-who">{who}</span>}
    </div>
  )
  return (
    <div className="mo-row">
      {x.side === 'H' ? cell : <div />}
      <div className="mo-mid"><span className="mo-min">{x.minute}′</span>{v.scored && <b>{x.home}–{x.away}</b>}</div>
      {x.side === 'A' ? cell : <div />}
    </div>
  )
}

export function Moments({ events, report, showNames, home, away }: { events: GameEvent[]; report?: Report; showNames: boolean; home: string; away: string }) {
  return (
    <div className="mo">
      <div className="mo-head"><b>{home}</b><span /><b>{away}</b></div>
      {events.map((x) => <Row key={x.raw.Index} x={x} report={report} showNames={showNames} />)}
    </div>
  )
}
