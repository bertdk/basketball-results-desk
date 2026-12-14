import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { useData } from '../data'
import { isPast } from '../domain'
import { shortDay, time, weekStart, monthName, parseWhen } from '../format'
import { GameRow, WithSeries, ordinal, useTeamName } from '../shared'
import { Card, FormLinks, Header, VenueIcon } from '../ui'

function TeamCard({ guid }: { guid: string }) {
  const { series, rows } = useData()
  const name = useTeamName()
  const mine = series!.matches.filter((m) => m.homeGuid === guid || m.awayGuid === guid)
  const last = [...mine].reverse().find((m) => isPast(m) && !m.noScore)
  const next = mine.find((m) => !m.played)
  const row = rows.find((r) => r.guid === guid)
  return (
    <Card>
      <h2><Link to={`/team/${encodeURIComponent(guid)}`} style={{ display: 'block' }}>★ {name(guid)}{row ? ` · ${ordinal(row.rank)}` : ''} ›</Link></h2>
      {last && <GameRow m={last} />}
      {next && (
        <div style={{ paddingTop: 8 }}>
          Volgende: {shortDay(next.when)}, {time(next.when)}{' '}
          <VenueIcon home={next.homeGuid === guid} /> {name(next.homeGuid === guid ? next.awayGuid : next.homeGuid)}
        </div>
      )}
      <FormLinks matches={series!.matches} guid={guid} name={name} />
      <Link className="link" to={`/team/${encodeURIComponent(guid)}/wedstrijden`}>Alle wedstrijden ›</Link>
    </Card>
  )
}

function Matchday() {
  const { series } = useData()
  const played = series!.matches.filter((m) => isPast(m) && !m.noScore)
  if (!played.length) return null
  const last = played[played.length - 1]
  const start = weekStart(last.when)
  const end = new Date(start); end.setDate(end.getDate() + 6)
  const inWeek = series!.matches.filter((m) => isPast(m) && !m.noScore && weekStart(m.when).getTime() === start.getTime())
  const days = [...new Set(inWeek.map((m) => parseWhen(m.when).getDate()))].sort((a, b) => a - b)
  const month = monthName(parseWhen(last.when).getMonth())
  return (
    <Card title={`Speeldag ${days.length > 1 ? `${days[0]}–${days[days.length - 1]}` : days[0]} ${month}`}>
      {inWeek.map((m) => <GameRow key={m.guid} m={m} />)}
    </Card>
  )
}

export function Home() {
  const { series, favorites } = useData()
  const auth = useAuth()
  const right = auth.isLoggedIn
    ? <Link to="/login" className="pill" style={{ marginTop: 6 }}>Account</Link>
    : <Link to="/login" className="pill" style={{ marginTop: 6 }}>Inloggen</Link>
  return (
    <>
      <Header brand title="Mijn teams" sub={series?.pouleName ?? '\u00a0'} right={right} />
      <WithSeries>{() => (<>
        <div className="home-grid">
          {favorites.length === 0 ? (
            <div style={{ gridColumn: '1 / -1' }}>
              <p className="muted" style={{ margin: '12px 16px 0', fontSize: 13 }}>Markeer een team met ★ om het hier te volgen. <Link to="/teams" style={{ color: 'inherit', textDecoration: 'underline' }}>Teams</Link></p>
            </div>
          ) : (
            favorites.filter((g) => series!.teams.some((t) => t.guid === g)).map((g) => <TeamCard key={g} guid={g} />)
          )}
          <Matchday />
        </div>
      </>)}</WithSeries>
    </>
  )
}
