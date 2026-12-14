import { DEFAULT_POULE } from './config'
import type { Favorite } from './types'

const FAV_KEY = 'bb.favorites'

/** Parses stored favorites, migrating the legacy single-competition format (a plain array of team guids). */
export function parseFavorites(raw: string | null): Favorite[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  if (data.length === 0) return []
  if (typeof data[0] === 'string') {
    // legacy: favorites were plain team guids from the single competition this app used to support
    return (data as string[]).map((guid) => ({ pouleGuid: DEFAULT_POULE, guid }))
  }
  return (data as Favorite[]).filter((f) => f && typeof f.pouleGuid === 'string' && typeof f.guid === 'string')
}

export function readFavorites(): Favorite[] {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    const favorites = parseFavorites(raw)
    // persist the migrated shape so we don't re-migrate every load
    if (raw && favorites.length && typeof JSON.parse(raw)[0] === 'string') writeFavorites(favorites)
    return favorites
  } catch {
    return []
  }
}

export function writeFavorites(favorites: Favorite[]) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites))
  } catch {
    /* storage unavailable: favorites just won't persist */
  }
}

export const isFavorite = (favorites: Favorite[], pouleGuid: string, guid: string): boolean =>
  favorites.some((f) => f.pouleGuid === pouleGuid && f.guid === guid)

export function toggleFavorite(favorites: Favorite[], pouleGuid: string, guid: string): Favorite[] {
  return isFavorite(favorites, pouleGuid, guid)
    ? favorites.filter((f) => !(f.pouleGuid === pouleGuid && f.guid === guid))
    : [...favorites, { pouleGuid, guid }]
}
