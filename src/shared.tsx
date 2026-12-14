import { Link } from 'react-router-dom'
import { useData } from './data'
import { resultFor } from './domain'
import { time, dayMonth } from './format'
import type { Match } from './types'
import { Loading, ErrorState, Score, Skeletons } from './ui'
import type { ReactNode } from 'react'

export function useTeamName() {
  const { series } = useData()
  return (guid: string) => series?.teams.find((t) => t.guid === guid)?.short ?? guid
}

/** Gate for pages that need the series data. */
export function WithSeries({ children, skeleton = true }: { children: () => ReactNode; skeleton?: boolean }) {
  const { series, loading, error, reload } = useData()
  if (!series) {
    if (error) return <ErrorState title="Gegevens laden mislukt" text={`${error}. Controleer je verbinding.`} onRetry={reload} />
    return loading && skeleton ? <Skeletons /> : <Loading />
  }
  return <>{children()}</>
}

export function GameRow({ m, focus }: { m: Match; focus?: string }) {
  const name = useTeamName()
  const winner = m.homeScore === null ? null : m.homeScore > m.awayScore! ? 'home' : 'away'
  return (
    <Link to={`/wedstrijd/${encodeURIComponent(m.guid)}`} className={`game${focus && m.played ? ` res ${resultFor(m, focus) ?? ''}` : ''}`}>
      <span className={`t ${winner === 'home' ? 'w' : ''}`}>{name(m.homeGuid)}</span>
      <span className="s">{m.played ? <Score m={m} /> : `${dayMonth(m.when)} ${time(m.when)}`}</span>
      <span className={`t r ${winner === 'away' ? 'w' : ''}`}>{name(m.awayGuid)}</span>
      {focus && m.played && resultFor(m, focus) && <span className={`badge ${resultFor(m, focus)}`} aria-label={resultFor(m, focus) === 'W' ? 'Winst' : 'Verlies'}>{resultFor(m, focus)}</span>}
    </Link>
  )
}

export const isSenior = (teamName: string) => /\b(HSE|DSE)\b/i.test(teamName)

/** "3e" style rank label */
export const ordinal = (n: number) => `${n}e`
