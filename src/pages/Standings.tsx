import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '../data'
import { isPast } from '../domain'
import { dayMonth } from '../format'
import { fmtDiff } from './helpers'
import { CompetitionSwitcher, WithCompetition, useTeamName } from '../shared'
import { Header } from '../ui'

export function Standings() {
  const pouleGuid = decodeURIComponent(useParams().poule ?? '')
  const nav = useNavigate()
  const { getCompetition, isFavorite } = useData()
  const { series, rows, standingsFallback } = getCompetition(pouleGuid)
  const name = useTeamName(pouleGuid)
  useEffect(() => {
    try { localStorage.setItem('bb.lastPoule', pouleGuid) } catch { /* ignore */ }
  }, [pouleGuid])
  const played = series?.matches.filter((m) => isPast(m) && !m.noScore) ?? []
  const after = played.length ? dayMonth(played[played.length - 1].when) : ''
  const fullName = (g: string) => series!.teams.find((t) => t.guid === g)?.short ?? g
  return (
    <>
      <Header title="Stand" sub={<><span className="narrow-only">{after ? `Na ${after}. ` : ''}Draai je scherm voor meer cijfers.</span><span className="wide-only">{series?.pouleName}</span></>} />
      <CompetitionSwitcher value={pouleGuid} onChange={(p) => nav(`/stand/${encodeURIComponent(p)}`, { replace: true })} />
      {standingsFallback && rows.length > 0 && (
        <div className="banner" style={{ color: '#55607A' }}>Stand op basis van de gespeelde wedstrijden.</div>
      )}
      <WithCompetition pouleGuid={pouleGuid}>{() => (<>
        <table className="stand narrow-only">
          <thead><tr><th>#</th><th style={{ textAlign: 'left' }}>Team</th><th>W-V</th><th style={{ textAlign: 'right', paddingRight: 12 }}>+/−</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.guid} className={isFavorite(pouleGuid, r.guid) ? 'me' : ''}>
                <td>{r.rank}</td>
                <th scope="row" style={{ textAlign: 'left' }}><Link to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(r.guid)}`}>{fullName(r.guid)} ›</Link></th>
                <td>{r.forfeitTeam ? 'forfait' : `${r.wins}-${r.losses}`}</td>
                <td>{fmtDiff(r.diff)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="stand-wide wide-only">
          <thead><tr>{['#', 'Team', 'M', 'W', 'V', 'Voor', 'Tegen', '+/−', 'Laatste 5'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.guid} className={isFavorite(pouleGuid, r.guid) ? 'me' : ''}>
                <td>{r.rank}</td>
                <th scope="row"><Link to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(r.guid)}`}>{name(r.guid)}</Link></th>
                {r.forfeitTeam ? (
                  <td colSpan={7}>{r.forfeits} keer forfait</td>
                ) : (
                  <>
                    <td>{r.played}</td><td>{r.wins}</td><td>{r.losses}</td><td>{r.pf}</td><td>{r.pa}</td><td>{fmtDiff(r.diff)}</td>
                    <td className="letters">{r.form.join('')}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </>)}</WithCompetition>
    </>
  )
}
