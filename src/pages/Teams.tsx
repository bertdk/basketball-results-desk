import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data'
import { WithSeries, ordinal } from '../shared'
import { Card, Empty, Header } from '../ui'

export function Teams() {
  const { series, rows, favorites, toggleFavorite } = useData()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = rows
    .map((r) => ({ r, t: series?.teams.find((t) => t.guid === r.guid) }))
    .filter((x) => x.t && (!needle || x.t.name.toLowerCase().includes(needle) || x.t.short.toLowerCase().includes(needle)))
  return (
    <>
      <Header title="Teams" sub={series?.pouleName ?? '\u00a0'} />
      <input className="search" type="search" placeholder="Zoek een team" aria-label="Zoek een team" value={q} onChange={(e) => setQ(e.target.value)} />
      <WithSeries>{() => (<>
        {list.length === 0 ? (
          <Empty title="Geen teams gevonden" text={`Geen team past bij "${q}".`} />
        ) : (
          <Card>
            {list.map(({ r, t }) => (
              <div key={r.guid} className="game" style={{ padding: 0 }}>
                <Link to={`/team/${encodeURIComponent(r.guid)}`} className="t" style={{ flex: 1, padding: '12px 0' }}>
                  <b>{t!.short}</b> <span className="muted">· {ordinal(r.rank)}, {r.forfeitTeam ? 'forfait' : `${r.wins}-${r.losses}`}</span>
                </Link>
                <button className="star" aria-pressed={favorites.includes(r.guid)} aria-label={`${favorites.includes(r.guid) ? 'Verwijder' : 'Voeg toe'}: ${t!.short}`} onClick={() => toggleFavorite(r.guid)}>
                  {favorites.includes(r.guid) ? '★' : '☆'}
                </button>
              </div>
            ))}
          </Card>
        )}
      </>)}</WithSeries>
    </>
  )
}
