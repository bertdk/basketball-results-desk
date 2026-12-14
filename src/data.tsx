import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchTeamDetail, loadSeries } from './api'
import { getSeries, putSeries } from './cache'
import { SEED_MATCH } from './config'
import { computeStandingsFromMatches, mapOfficialStandings, type Row } from './domain'
import type { Series } from './types'

interface DataState {
  series: Series | null
  rows: Row[]
  loading: boolean
  error: string | null
  offline: boolean
  /** true when the official table (TeamDetailByGuid) could not be reached and the table was computed from matches instead */
  standingsFallback: boolean
  reload: () => void
  favorites: string[]
  toggleFavorite: (guid: string) => void
}
const Ctx = createContext<DataState>(null as unknown as DataState)
export const useData = () => useContext(Ctx)

const FAV_KEY = 'bb.favorites'
const readFavs = (): string[] => {
  try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]') } catch { return [] }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [series, setSeries] = useState<Series | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [tick, setTick] = useState(0)
  const [favorites, setFavorites] = useState<string[]>(readFavs)
  const [rows, setRows] = useState<Row[]>([])
  const [standingsFallback, setStandingsFallback] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      const cached = await getSeries()
      if (cached && !cancelled) { setSeries(cached); setOffline(true) }
      try {
        const fresh = await loadSeries(SEED_MATCH)
        if (cancelled) return
        setSeries(fresh)
        setOffline(false)
        void putSeries(fresh)
      } catch (e) {
        if (cancelled) return
        if (!cached) setError(e instanceof Error ? e.message : 'Laden mislukt')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [tick])

  // Table order and points come from the API (spec §7); fall back to computing from matches if that call fails.
  useEffect(() => {
    if (!series || series.teams.length === 0) return
    let cancelled = false
    ;(async () => {
      try {
        const detail = await fetchTeamDetail(series.teams[0].guid)
        if (cancelled) return
        setRows(mapOfficialStandings(detail, series.matches))
        setStandingsFallback(false)
      } catch {
        if (cancelled) return
        setRows(computeStandingsFromMatches(series))
        setStandingsFallback(true)
      }
    })()
    return () => { cancelled = true }
  }, [series])

  const toggleFavorite = useCallback((guid: string) => {
    setFavorites((f) => {
      const next = f.includes(guid) ? f.filter((g) => g !== guid) : [...f, guid]
      localStorage.setItem(FAV_KEY, JSON.stringify(next))
      return next
    })
  }, [])
  const reload = useCallback(() => setTick((t) => t + 1), [])

  const value = useMemo(
    () => ({ series, rows, loading, error, offline, standingsFallback, reload, favorites, toggleFavorite }),
    [series, rows, loading, error, offline, standingsFallback, reload, favorites, toggleFavorite],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
