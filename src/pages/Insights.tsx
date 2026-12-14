import { useParams } from 'react-router-dom'
import { useData } from '../data'
import { averages, computeInsights, fmt1, formOf } from '../domain'
import { WithCompetition, ordinal, useTeamName } from '../shared'
import { Card, Empty, Form, Header } from '../ui'

export function Insights() {
  const pouleGuid = decodeURIComponent(useParams().poule ?? '')
  const guid = decodeURIComponent(useParams().guid ?? '')
  const { getCompetition } = useData()
  const { series, rows } = getCompetition(pouleGuid)
  const name = useTeamName(pouleGuid)
  const row = rows.find((r) => r.guid === guid)
  const a = series ? averages(series.matches, guid) : null
  const ins = series && row ? computeInsights(series, guid, rows) : null
  const line = (l: string, v: string) => <div className="line"><span>{l}</span><b>{v}</b></div>
  return (
    <>
      <Header back title={`★ ${name(guid)}`} sub={row ? `${ordinal(row.rank)} plaats, ${row.wins} gewonnen, ${row.losses} verloren` : '\u00a0'} />
      <WithCompetition pouleGuid={pouleGuid}>{() => (<>
        {!a || a.games === 0 ? (
          <Empty title="Nog geen inzichten" text="Dit team heeft nog geen gespeelde wedstrijden." />
        ) : (
          <div className="home-grid">
            <Card title="Inzichten">
              {line('Punten voor, gemiddeld', fmt1(a.pf))}
              {line('Punten tegen, gemiddeld', fmt1(a.pa))}
              {a.homePf !== null && line('Thuis gescoord', fmt1(a.homePf))}
              {a.awayPf !== null && line('Uit gescoord', fmt1(a.awayPf))}
              <div className="muted" style={{ paddingTop: 6 }}>{a.games} gespeelde wedstrijden, zonder forfaits</div>
            </Card>
            {ins ? (
              <>
                <Card title="Sterk">{ins.strengths.length ? ins.strengths.map((t) => <div key={t}>{t}</div>) : <div className="muted">Geen opvallende sterke punten.</div>}</Card>
                <Card title="Aandachtspunten">{ins.weaknesses.length ? ins.weaknesses.map((t) => <div key={t}>{t}</div>) : <div className="muted">Geen opvallende aandachtspunten.</div>}</Card>
              </>
            ) : (
              <Card title="Sterk en aandachtspunten"><div className="muted">Beschikbaar na 5 gespeelde wedstrijden (nu {a.games}).</div></Card>
            )}
            <Card title="Laatste 5, oud naar nieuw"><Form results={formOf(series!.matches, guid, 5)} /></Card>
          </div>
        )}
      </>)}</WithCompetition>
    </>
  )
}
