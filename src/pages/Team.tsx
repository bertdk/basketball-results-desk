import { Link, useParams } from 'react-router-dom'
import { useData } from '../data'
import { averages, isPast, resultFor } from '../domain'
import { dayMonth, time } from '../format'
import { GameRow, WithCompetition, ordinal, useTeamName } from '../shared'
import { Card, Empty, FormLinks, Header, Score, VenueIcon } from '../ui'
import { fmt1 } from '../domain'
import type { Match } from '../types'

export function Team() {
  const pouleGuid = decodeURIComponent(useParams().poule ?? '')
  const guid = decodeURIComponent(useParams().guid ?? '')
  const { getCompetition } = useData()
  const { series } = getCompetition(pouleGuid)
  return series && !series.teams.some((t) => t.guid === guid) ? (
    <><Header title="Team" back /><Empty title="Team niet gevonden" to="/teams" cta="Alle teams" /></>
  ) : <TeamInner pouleGuid={pouleGuid} guid={guid} />
}

function TeamInner({ pouleGuid, guid }: { pouleGuid: string; guid: string }) {
  const { getCompetition, isFavorite, toggleFavorite } = useData()
  const { series, rows } = getCompetition(pouleGuid)
  const name = useTeamName(pouleGuid)
  const fav = isFavorite(pouleGuid, guid)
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
        right={<button className="star" style={{ color: '#fff' }} aria-pressed={fav} aria-label={fav ? 'Verwijder uit favorieten' : 'Voeg toe aan favorieten'} onClick={() => toggleFavorite(pouleGuid, guid)}>{fav ? '★' : '☆'}</button>}
      />
      <WithCompetition pouleGuid={pouleGuid}>{() => (<>
        <div className="home-grid">
          <div>
            <Card title="Volgende wedstrijd">
              {next ? (
                <Link to={`/wedstrijd/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(next.guid)}`} className="fx">
                  <span className="d">{dayMonth(next.when)}</span><span className="n">{opp(next)}</span><b>{time(next.when)}</b>
                </Link>
              ) : <div className="muted">Geen geplande wedstrijden.</div>}
            </Card>
            <Card title="Laatste 5 wedstrijden">
              <FormLinks pouleGuid={pouleGuid} matches={series!.matches} guid={guid} name={name} />
              {a && a.games > 0 && (
                <div className="line" style={{ marginTop: 6 }}><span>Punten voor / tegen</span><b>{fmt1(a.pf)} / {fmt1(a.pa)}</b></div>
              )}
              <Link className="link" to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(guid)}/wedstrijden`}>Alle wedstrijden ›</Link>
              <Link className="link" style={{ paddingTop: 6 }} to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(guid)}/inzichten`}>Alle inzichten ›</Link>
              <Link className="link" style={{ paddingTop: 6 }} to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(guid)}/spelers`}>Spelers ›</Link>
            </Card>
          </div>
          <div>
            <Card title="Gespeeld">
              {played.length === 0 && <div className="muted">Nog geen gespeelde wedstrijden.</div>}
              {played.map((m) => {
                const r = resultFor(m, guid)
                return (
                  <Link key={m.guid} to={`/wedstrijd/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.guid)}`} className={`fx res ${r ?? ''}`}>
                    <span className="d">{dayMonth(m.when)}</span><span className="n">{opp(m)}{m.forfeit ? ' (forfait)' : ''}</span>
                    <span style={{ whiteSpace: 'nowrap' }}>{r ? <><span className={`badge ${r}`}>{r}</span> <Score m={m} /></> : 'geen score'}</span>
                  </Link>
                )
              })}
            </Card>
            {later.length > (next ? 1 : 0) && (
              <Card title="Later">
                {later.filter((m) => m !== next).map((m) => (
                  <Link key={m.guid} to={`/wedstrijd/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.guid)}`} className="fx">
                    <span className="d">{dayMonth(m.when)}</span><span className="n">{opp(m)}</span><b>{m.forfeit ? 'forfait' : time(m.when)}</b>
                  </Link>
                ))}
              </Card>
            )}
          </div>
        </div>
      </>)}</WithCompetition>
    </>
  )
}

export function TeamGames() {
  const pouleGuid = decodeURIComponent(useParams().poule ?? '')
  const guid = decodeURIComponent(useParams().guid ?? '')
  const { getCompetition } = useData()
  const { series } = getCompetition(pouleGuid)
  const name = useTeamName(pouleGuid)
  const mine = series?.matches.filter((m) => m.homeGuid === guid || m.awayGuid === guid) ?? []
  return (
    <>
      <Header back title={`Wedstrijden ${name(guid)}`} sub={series?.pouleName ?? '\u00a0'} />
      <WithCompetition pouleGuid={pouleGuid}>{() => (
        <Card>
          {mine.length === 0 ? <div className="muted">Geen wedstrijden.</div> : mine.map((m) => <GameRow key={m.guid} pouleGuid={pouleGuid} m={m} focus={guid} />)}
        </Card>
      )}</WithCompetition>
    </>
  )
}
