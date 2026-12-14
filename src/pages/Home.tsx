import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { competitionName } from '../config'
import { useData } from '../data'
import { isPast } from '../domain'
import { shortDay, time, weekStart, monthName, parseWhen } from '../format'
import { GameRow, ordinal, useTeamName } from '../shared'
import { Card, FormLinks, Header, VenueIcon } from '../ui'
import type { Row } from '../domain'
import type { Series } from '../types'

function TeamCard({ pouleGuid, guid, series, rows, name }: { pouleGuid: string; guid: string; series: Series; rows: Row[]; name: (g: string) => string }) {
  const mine = series.matches.filter((m) => m.homeGuid === guid || m.awayGuid === guid)
  const last = [...mine].reverse().find((m) => isPast(m) && !m.noScore)
  const next = mine.find((m) => !m.played)
  const row = rows.find((r) => r.guid === guid)
  return (
    <Card>
      <h2><Link to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(guid)}`} style={{ display: 'block' }}>★ {name(guid)}{row ? ` · ${ordinal(row.rank)}` : ''} ›</Link></h2>
      {last && <GameRow pouleGuid={pouleGuid} m={last} />}
      {next && (
        <div style={{ paddingTop: 8 }}>
          Volgende: {shortDay(next.when)}, {time(next.when)}{' '}
          <VenueIcon home={next.homeGuid === guid} /> {name(next.homeGuid === guid ? next.awayGuid : next.homeGuid)}
        </div>
      )}
      <FormLinks pouleGuid={pouleGuid} matches={series.matches} guid={guid} name={name} />
      <Link className="link" to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(guid)}/wedstrijden`}>Alle wedstrijden ›</Link>
    </Card>
  )
}

function Matchday({ pouleGuid, series }: { pouleGuid: string; series: Series }) {
  const played = series.matches.filter((m) => isPast(m) && !m.noScore)
  if (!played.length) return null
  const last = played[played.length - 1]
  const start = weekStart(last.when)
  const end = new Date(start); end.setDate(end.getDate() + 6)
  const inWeek = series.matches.filter((m) => isPast(m) && !m.noScore && weekStart(m.when).getTime() === start.getTime())
  const days = [...new Set(inWeek.map((m) => parseWhen(m.when).getDate()))].sort((a, b) => a - b)
  const month = monthName(parseWhen(last.when).getMonth())
  return (
    <Card title={`Speeldag ${days.length > 1 ? `${days[0]}–${days[days.length - 1]}` : days[0]} ${month}`}>
      {inWeek.map((m) => <GameRow key={m.guid} pouleGuid={pouleGuid} m={m} />)}
    </Card>
  )
}

function CompetitionGroup({ pouleGuid, guids }: { pouleGuid: string; guids: string[] }) {
  const { getCompetition, ensureLoaded } = useData()
  useEffect(() => { ensureLoaded(pouleGuid) }, [pouleGuid, ensureLoaded])
  const { series, rows, loading, error } = getCompetition(pouleGuid)
  const name = useTeamName(pouleGuid)
  if (!series) {
    if (error) return <div className="muted" style={{ margin: '12px 16px 0' }}>Kon {competitionName(pouleGuid)} niet laden.</div>
    return loading ? <div className="skeleton" /> : null
  }
  const valid = guids.filter((g) => series.teams.some((t) => t.guid === g))
  if (valid.length === 0) return null
  return (
    <>
      <div className="group-title">{competitionName(pouleGuid)}</div>
      {valid.map((g) => <TeamCard key={g} pouleGuid={pouleGuid} guid={g} series={series} rows={rows} name={name} />)}
      <Matchday pouleGuid={pouleGuid} series={series} />
    </>
  )
}

export function Home() {
  const { favorites } = useData()
  const auth = useAuth()
  const groups = useMemo(() => {
    const byPoule = new Map<string, string[]>()
    for (const f of favorites) {
      if (!byPoule.has(f.pouleGuid)) byPoule.set(f.pouleGuid, [])
      byPoule.get(f.pouleGuid)!.push(f.guid)
    }
    return [...byPoule.entries()]
  }, [favorites])
  const right = auth.isLoggedIn
    ? <Link to="/login" className="pill" style={{ marginTop: 6 }}>Account</Link>
    : <Link to="/login" className="pill" style={{ marginTop: 6 }}>Inloggen</Link>
  return (
    <>
      <Header brand title="Mijn teams" sub="Jouw favoriete teams, over alle competities" right={right} />
      <div className="home-grid">
        {groups.length === 0 ? (
          <div style={{ gridColumn: '1 / -1' }}>
            <p className="muted" style={{ margin: '12px 16px 0', fontSize: 13 }}>Markeer een team met ★ om het hier te volgen. <Link to="/teams" style={{ color: 'inherit', textDecoration: 'underline' }}>Teams</Link></p>
          </div>
        ) : (
          groups.map(([pouleGuid, guids]) => <CompetitionGroup key={pouleGuid} pouleGuid={pouleGuid} guids={guids} />)
        )}
      </div>
    </>
  )
}
