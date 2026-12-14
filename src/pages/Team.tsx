import { Link, useParams } from 'react-router-dom'
import { useData } from '../data'
import { averages, isPast, resultFor } from '../domain'
import { dayMonth, time } from '../format'
import { GameRow, WithSeries, ordinal, useTeamName } from '../shared'
import { Card, Empty, FormLinks, Header, Score, VenueIcon } from '../ui'
import { fmt1 } from '../domain'
import type { Match } from '../types'

export function Team() {
  const guid = decodeURIComponent(useParams().guid ?? '')
  const { series } = useData()
  return series && !series.teams.some((t) => t.guid === guid) ? (
    <><Header title="Team" back /><Empty title="Team niet gevonden" to="/teams" cta="Alle teams" /></>
  ) : <TeamInner guid={guid} />
}

function TeamInner({ guid }: { guid: string }) {
  const { series, rows, favorites, toggleFavorite } = useData()
  const name = useTeamName()
  const fav = favorites.includes(guid)
  const row = rows.find((r) => r.guid === guid)
  const mine = series?.matches.filter((m) => m.homeGuid === guid || m.awayGuid === guid) ?? []
  const played = mine.filter(isPast).reverse()
  const later = mine.filter((m) => !isPast(m))
  const next = later.find((m) => !m.played)
  const opp = (m: Match) => <><VenueIcon home={m.homeGuid === guid} /> {name(m.homeGuid === guid ? m.awayGuid : m.homeGuid)}</>
  const a = series ? averages(series.matches, guid) : null
  const sub = row && (row.forfeitTeam ? 'Forfait' : `${ordinal(row.rank)} plaats, ${row.wins} gewonnen, ${row.losses} verloren`)
  return (
    <>
      <Header
        back
        title={`${fav ? '★ ' : ''}${name(guid)}`}
        sub={sub ?? '\u00a0'}
        right={<button className="star" style={{ color: '#fff' }} aria-pressed={fav} aria-label={fav ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'} onClick={() => toggleFavorite(guid)}>{fav ? '★' : '☆'}</button>}
      />
      <WithSeries>{() => (<>
        <div className="home-grid">
          <div>
            <Card title="Volgende wedstrijd">
              {next ? (
                <Link to={`/wedstrijd/${encodeURIComponent(next.guid)}`} className="fx">
                  <span className="d">{dayMonth(next.when)}</span><span className="n">{opp(next)}</span><b>{time(next.when)}</b>
                </Link>
              ) : <div className="muted">Geen geplande wedstrijden.</div>}
            </Card>
            <Card title="Laatste 5 wedstrijden">
              <FormLinks matches={series!.matches} guid={guid} name={name} />
              {a && a.games > 0 && (
                <div className="line" style={{ marginTop: 6 }}><span>Punten voor / tegen</span><b>{fmt1(a.pf)} / {fmt1(a.pa)}</b></div>
              )}
              <Link className="link" to={`/team/${encodeURIComponent(guid)}/wedstrijden`}>Alle wedstrijden ›</Link>
              <Link className="link" style={{ paddingTop: 6 }} to={`/team/${encodeURIComponent(guid)}/inzichten`}>Alle inzichten ›</Link>
              <Link className="link" style={{ paddingTop: 6 }} to={`/team/${encodeURIComponent(guid)}/spelers`}>Spelers ›</Link>
            </Card>
          </div>
          <div>
            <Card title="Gespeeld">
              {played.length === 0 && <div className="muted">Nog geen gespeelde wedstrijden.</div>}
              {played.map((m) => {
                const r = resultFor(m, guid)
                return (
                  <Link key={m.guid} to={`/wedstrijd/${encodeURIComponent(m.guid)}`} className={`fx res ${r ?? ''}`}>
                    <span className="d">{dayMonth(m.when)}</span><span className="n">{opp(m)}{m.forfeit ? ' (forfait)' : ''}</span>
                    <span style={{ whiteSpace: 'nowrap' }}>{r ? <><span className={`badge ${r}`}>{r}</span> <Score m={m} /></> : 'geen score'}</span>
                  </Link>
                )
              })}
            </Card>
            {later.length > (next ? 1 : 0) && (
              <Card title="Later">
                {later.filter((m) => m !== next).map((m) => (
                  <Link key={m.guid} to={`/wedstrijd/${encodeURIComponent(m.guid)}`} className="fx">
                    <span className="d">{dayMonth(m.when)}</span><span className="n">{opp(m)}</span><b>{m.forfeit ? 'forfait' : time(m.when)}</b>
                  </Link>
                ))}
              </Card>
            )}
          </div>
        </div>
      </>)}</WithSeries>
    </>
  )
}

export function TeamGames() {
  const guid = decodeURIComponent(useParams().guid ?? '')
  const { series } = useData()
  const name = useTeamName()
  const mine = series?.matches.filter((m) => m.homeGuid === guid || m.awayGuid === guid) ?? []
  return (
    <>
      <Header back title={`Wedstrijden ${name(guid)}`} sub={series?.pouleName ?? '\u00a0'} />
      <WithSeries>{() => (
        <Card>
          {mine.length === 0 ? <div className="muted">Geen wedstrijden.</div> : mine.map((m) => <GameRow key={m.guid} m={m} focus={guid} />)}
        </Card>
      )}</WithSeries>
    </>
  )
}
