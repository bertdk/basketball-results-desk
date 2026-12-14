import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { loadSeries } from './api'
import { getSeries, putSeries } from './cache'
import { isFavorite as checkFavorite, readFavorites, toggleFavorite as toggleFav, writeFavorites } from './favorites'
import { computeStandingsFromMatches, mapOfficialStandings, type Row } from './domain'
import type { Favorite, Series } from './types'

export interface CompetitionData {
  series: Series | null
  rows: Row[]
  loading: boolean
  error: string | null
  offline: boolean
  /** true when the official table (PouleByGuid) could not be mapped and the table was computed from matches instead */
  standingsFallback: boolean
}

const EMPTY_COMPETITION: CompetitionData = {
  series: null, rows: [], loading: true, error: null, offline: false, standingsFallback: false,
}

interface DataState {
  competitions: Record<string, CompetitionData>
  getCompetition: (pouleGuid: string) => CompetitionData
  /** Starts loading a competition if it hasn't been requested yet; cheap to call from every page that needs it. */
  ensureLoaded: (pouleGuid: string) => void
  reload: (pouleGuid: string) => void
  favorites: Favorite[]
  isFavorite: (pouleGuid: string, guid: string) => boolean
  toggleFavorite: (pouleGuid: string, guid: string) => void
}
const Ctx = createContext<DataState>(null as unknown as DataState)
export const useData = () => useContext(Ctx)

export function DataProvider({ children }: { children: ReactNode }) {
  const [competitions, setCompetitions] = useState<Record<string, CompetitionData>>({})
  const requested = useRef(new Set<string>())
  const [favorites, setFavorites] = useState<Favorite[]>(readFavorites)

  const patch = useCallback((pouleGuid: string, patch: Partial<CompetitionData>) => {
    setCompetitions((prev) => ({ ...prev, [pouleGuid]: { ...(prev[pouleGuid] ?? EMPTY_COMPETITION), ...patch } }))
  }, [])

  const load = useCallback(async (pouleGuid: string) => {
    patch(pouleGuid, { loading: true, error: null })
    const cached = await getSeries(pouleGuid)
    if (cached) patch(pouleGuid, { series: cached, offline: true, rows: computeStandingsFromMatches(cached) })
    try {
      const { series, poule } = await loadSeries(pouleGuid)
      let rows: Row[]
      let standingsFallback = false
      try {
        rows = mapOfficialStandings(poule.teams, series.matches)
      } catch {
        rows = computeStandingsFromMatches(series)
        standingsFallback = true
      }
      patch(pouleGuid, { series, rows, offline: false, loading: false, standingsFallback })
      void putSeries(series)
    } catch (e) {
      if (!cached) patch(pouleGuid, { error: e instanceof Error ? e.message : 'Laden mislukt' })
      patch(pouleGuid, { loading: false })
    }
  }, [patch])

  const ensureLoaded = useCallback((pouleGuid: string) => {
    if (requested.current.has(pouleGuid)) return
    requested.current.add(pouleGuid)
    void load(pouleGuid)
  }, [load])

  const reload = useCallback((pouleGuid: string) => {
    void load(pouleGuid)
  }, [load])

  const getCompetition = useCallback((pouleGuid: string) => competitions[pouleGuid] ?? EMPTY_COMPETITION, [competitions])

  const toggleFavorite = useCallback((pouleGuid: string, guid: string) => {
    setFavorites((f) => {
      const next = toggleFav(f, pouleGuid, guid)
      writeFavorites(next)
      return next
    })
  }, [])
  const isFavorite = useCallback((pouleGuid: string, guid: string) => checkFavorite(favorites, pouleGuid, guid), [favorites])

  const value = useMemo(
    () => ({ competitions, getCompetition, ensureLoaded, reload, favorites, isFavorite, toggleFavorite }),
    [competitions, getCompetition, ensureLoaded, reload, favorites, isFavorite, toggleFavorite],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

