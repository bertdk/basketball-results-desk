import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { COMPETITIONS } from './config'
import { useData } from './data'
import { resultFor } from './domain'
import { time, dayMonth } from './format'
import type { Match } from './types'
import { Loading, ErrorState, Score, Skeletons } from './ui'

export function useTeamName(pouleGuid: string) {
  const { getCompetition } = useData()
  const series = getCompetition(pouleGuid).series
  return (guid: string) => series?.teams.find((t) => t.guid === guid)?.short ?? guid
}

/** Gate for pages that need one competition's series data. */
export function WithCompetition({ pouleGuid, children, skeleton = true }: { pouleGuid: string; children: () => ReactNode; skeleton?: boolean }) {
  const { getCompetition, ensureLoaded, reload } = useData()
  useEffect(() => { ensureLoaded(pouleGuid) }, [pouleGuid, ensureLoaded])
  const { series, loading, error } = getCompetition(pouleGuid)
  if (!series) {
    if (error) return <ErrorState title="Gegevens laden mislukt" text={`${error}. Controleer je verbinding.`} onRetry={() => reload(pouleGuid)} />
    return loading && skeleton ? <Skeletons /> : <Loading />
  }
  return <>{children()}</>
}

export function GameRow({ pouleGuid, m, focus }: { pouleGuid: string; m: Match; focus?: string }) {
  const name = useTeamName(pouleGuid)
  const winner = m.homeScore === null ? null : m.homeScore > m.awayScore! ? 'home' : 'away'
  return (
    <Link to={`/wedstrijd/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.guid)}`} className={`game${focus && m.played ? ` res ${resultFor(m, focus) ?? ''}` : ''}`}>
      <span className={`t ${winner === 'home' ? 'w' : ''}`}>{name(m.homeGuid)}</span>
      <span className="s">{m.played ? <Score m={m} /> : `${dayMonth(m.when)} ${time(m.when)}`}</span>
      <span className={`t r ${winner === 'away' ? 'w' : ''}`}>{name(m.awayGuid)}</span>
      {focus && m.played && resultFor(m, focus) && <span className={`badge ${resultFor(m, focus)}`} aria-label={resultFor(m, focus) === 'W' ? 'Winst' : 'Verlies'}>{resultFor(m, focus)}</span>}
    </Link>
  )
}

/** Tabs to switch between the configured competitions, reused by Stand and Teams. */
export function CompetitionSwitcher({ value, onChange }: { value: string; onChange: (pouleGuid: string) => void }) {
  return (
    <div className="seg" role="tablist" aria-label="Competitie">
      {COMPETITIONS.map((c) => (
        <button key={c.pouleGuid} type="button" role="tab" aria-selected={value === c.pouleGuid} className={value === c.pouleGuid ? 'on' : ''} onClick={() => onChange(c.pouleGuid)}>
          {c.name}
        </button>
      ))}
    </div>
  )
}

export const isSenior = (teamName: string) => /\b(HSE|DSE)\b/i.test(teamName)

/** "3e" style rank label */
export const ordinal = (n: number) => `${n}e`
