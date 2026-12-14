import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { COMPETITIONS, competitionName, DEFAULT_POULE } from '../config'
import { useData } from '../data'
import { CompetitionSwitcher, ordinal } from '../shared'
import { Card, Empty, Header } from '../ui'

const LAST_POULE_KEY = 'bb.lastPoule'

export function Teams() {
  const { competitions, ensureLoaded, toggleFavorite, isFavorite } = useData()
  const [selected, setSelected] = useState(() => {
    try { return localStorage.getItem(LAST_POULE_KEY) || DEFAULT_POULE } catch { return DEFAULT_POULE }
  })
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const searching = needle.length > 0

  useEffect(() => {
    if (searching) {
      for (const c of COMPETITIONS) ensureLoaded(c.pouleGuid)
    } else {
      ensureLoaded(selected)
    }
  }, [searching, selected, ensureLoaded])

  useEffect(() => {
    try { localStorage.setItem(LAST_POULE_KEY, selected) } catch { /* ignore */ }
  }, [selected])

  if (searching) {
    const stillLoading = COMPETITIONS.some((c) => competitions[c.pouleGuid]?.loading && !competitions[c.pouleGuid]?.series)
    const results = COMPETITIONS.flatMap((c) => {
      const comp = competitions[c.pouleGuid]
      if (!comp?.series) return []
      const { series, rows } = comp
      return rows
        .map((r) => ({ r, t: series.teams.find((t) => t.guid === r.guid), pouleGuid: c.pouleGuid }))
        .filter((x): x is typeof x & { t: NonNullable<typeof x.t> } => !!x.t && (x.t.name.toLowerCase().includes(needle) || x.t.short.toLowerCase().includes(needle)))
    })
    return (
      <>
        <Header title="Teams" sub="Zoeken over alle competities" />
        <input className="search" type="search" placeholder="Zoek een team" aria-label="Zoek een team" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        {results.length === 0 ? (
          <Empty title="Geen teams gevonden" text={stillLoading ? `Nog aan het zoeken…` : `Geen team past bij "${q}".`} />
        ) : (
          <Card>
            {results.map(({ r, t, pouleGuid }) => (
              <div key={`${pouleGuid}:${r.guid}`} className="game" style={{ padding: 0 }}>
                <Link to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(r.guid)}`} className="t" style={{ flex: 1, padding: '12px 0' }}>
                  <b>{t.short}</b> <span className="muted">· {competitionName(pouleGuid)} · {ordinal(r.rank)}, {r.forfeitTeam ? 'forfait' : `${r.wins}-${r.losses}`}</span>
                </Link>
                <button className="star" aria-pressed={isFavorite(pouleGuid, r.guid)} aria-label={`${isFavorite(pouleGuid, r.guid) ? 'Verwijder' : 'Voeg toe'}: ${t.short}`} onClick={() => toggleFavorite(pouleGuid, r.guid)}>
                  {isFavorite(pouleGuid, r.guid) ? '★' : '☆'}
                </button>
              </div>
            ))}
          </Card>
        )}
      </>
    )
  }

  const comp = competitions[selected]
  const list = (comp?.rows ?? [])
    .map((r) => ({ r, t: comp!.series?.teams.find((t) => t.guid === r.guid) }))
    .filter((x): x is typeof x & { t: NonNullable<typeof x.t> } => !!x.t)

  return (
    <>
      <Header title="Teams" sub={comp?.series?.pouleName ?? '\u00a0'} />
      <CompetitionSwitcher value={selected} onChange={setSelected} />
      <input className="search" type="search" placeholder="Zoek een team (alle competities)" aria-label="Zoek een team" value={q} onChange={(e) => setQ(e.target.value)} />
      {!comp?.series ? (
        comp?.error ? <Empty title="Laden mislukt" text={comp.error} /> : <div className="skeleton" />
      ) : list.length === 0 ? (
        <Empty title="Geen teams gevonden" />
      ) : (
        <Card>
          {list.map(({ r, t }) => (
            <div key={r.guid} className="game" style={{ padding: 0 }}>
              <Link to={`/team/${encodeURIComponent(selected)}/${encodeURIComponent(r.guid)}`} className="t" style={{ flex: 1, padding: '12px 0' }}>
                <b>{t.short}</b> <span className="muted">· {ordinal(r.rank)}, {r.forfeitTeam ? 'forfait' : `${r.wins}-${r.losses}`}</span>
              </Link>
              <button className="star" aria-pressed={isFavorite(selected, r.guid)} aria-label={`${isFavorite(selected, r.guid) ? 'Verwijder' : 'Voeg toe'}: ${t.short}`} onClick={() => toggleFavorite(selected, r.guid)}>
                {isFavorite(selected, r.guid) ? '★' : '☆'}
              </button>
            </div>
          ))}
        </Card>
      )}
    </>
  )
}
