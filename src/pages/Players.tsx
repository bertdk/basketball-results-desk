import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { useData } from '../data'
import { buildBoxScore } from '../pbp'
import { loadReport } from '../reports'
import { WithCompetition, isSenior, useTeamName } from '../shared'
import { SortState, sortRows, toggleSort } from '../sort'
import { Card, Empty, Header, Loading } from '../ui'

interface Agg { key: string; number: string; name: string; games: number; p2: number; fg: number; p3: number; ft: number; fouls: number; points: number }

const COLS: { key: keyof Agg; label: string }[] = [
  { key: 'number', label: '#' }, { key: 'name', label: 'Naam' }, { key: 'games', label: 'G' }, { key: 'fg', label: 'FG' },
  { key: 'p3', label: '3P' }, { key: 'ft', label: 'FT' }, { key: 'fouls', label: 'F' }, { key: 'points', label: 'Ptn' },
]
const TEXT_KEYS: (keyof Agg)[] = ['number', 'name']

export function Players() {
  const [sort, setSort] = useState<SortState<keyof Agg>>({ key: 'points', dir: 'desc' })
  const pouleGuid = decodeURIComponent(useParams().poule ?? '')
  const guid = decodeURIComponent(useParams().guid ?? '')
  const auth = useAuth()
  const { getCompetition } = useData()
  const { series } = getCompetition(pouleGuid)
  const name = useTeamName(pouleGuid)
  const team = series?.teams.find((t) => t.guid === guid)
  const [state, setState] = useState<{ loading: boolean; players: Agg[]; reports: number }>({ loading: true, players: [], reports: 0 })
  const allowed = auth.isLoggedIn && !!team && isSenior(team.name)

  useEffect(() => {
    if (!allowed || !series) return
    let cancelled = false
    const games = series.matches.filter((m) => m.played && !m.noScore && !m.forfeit && (m.homeGuid === guid || m.awayGuid === guid))
    ;(async () => {
      const agg = new Map<string, Agg>()
      let reports = 0
      for (let i = 0; i < games.length; i += 4) {
        const batch = await Promise.all(games.slice(i, i + 4).map((m) => loadReport(m.guid).then((r) => ({ m, r })).catch(() => null)))
        for (const x of batch) {
          if (!x?.r.report) continue
          reports++
          const box = buildBoxScore(x.r.report)
          for (const p of x.m.homeGuid === guid ? box.home : box.away) {
            const k = p.relGuid
            const a = agg.get(k) ?? { key: k, number: p.number, name: p.name, games: 0, p2: 0, fg: 0, p3: 0, ft: 0, fouls: 0, points: 0 }
            a.games++; a.p2 += p.p2; a.fg += p.p2 + p.p3; a.p3 += p.p3; a.ft += p.ft; a.fouls += p.fouls; a.points += p.points
            agg.set(k, a)
          }
        }
        if (cancelled) return
      }
      setState({ loading: false, reports, players: [...agg.values()].sort((a, b) => b.points - a.points) })
    })()
    return () => { cancelled = true }
  }, [allowed, series, guid])

  return (
    <>
      <Header back title={`Spelers ${name(guid)}`} sub="Alleen voor ingelogde gebruikers" />
      <WithCompetition pouleGuid={pouleGuid}>{() => (<>
        {!auth.isLoggedIn ? (
          <Card title="Inloggen vereist">
            <p>Spelersnamen en -statistieken zijn alleen zichtbaar na inloggen.</p>
            <Link className="btn" to="/login" state={{ from: `/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(guid)}/spelers` }}>Inloggen</Link>
          </Card>
        ) : !allowed ? (
          <Empty title="Niet beschikbaar" text="Spelers worden alleen getoond voor seniorenteams." />
        ) : state.loading ? (
          <Loading text="Verslagen laden…" />
        ) : state.players.length === 0 ? (
          <Empty title="Nog geen spelersgegevens" text="Er zijn geen wedstrijdverslagen gepubliceerd voor dit team." />
        ) : (
          <Card>
            <div className="tbl-scroll">
            <table className="tbl sortable">
              <thead><tr className="h">
                {COLS.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" onClick={() => setSort(toggleSort(sort, c.key, TEXT_KEYS))}>
                      {c.label}<span aria-hidden="true">{sort.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</span>
                    </button>
                  </th>
                ))}
              </tr></thead>
              <tbody>
                {sortRows(state.players, sort, 'name').map((p) => (
                  <tr key={p.key}><td>{p.number}</td><td>{p.name}</td><td>{p.games}</td><td>{p.fg}</td><td>{p.p3}</td><td>{p.ft}</td><td>{p.fouls}</td><td><b>{p.points}</b></td></tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="muted" style={{ paddingTop: 6 }}>Gebaseerd op {state.reports} wedstrijdverslagen.</div>
          </Card>
        )}
      </>)}</WithCompetition>
    </>
  )
}
