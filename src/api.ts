import { API_BASE } from './config'
import { readStoredAuthHeader } from './authHeader'
import { buildAddress } from './venue'
import type { Match, RawDeel, RawEvents, RawMatch, RawPoule, Report, Series, Team } from './types'

async function getJson<T>(path: string): Promise<T> {
  const manual = readStoredAuthHeader()
  const res = await fetch(`${API_BASE}/${path}`, manual ? { headers: { authorization: manual } } : undefined)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return (await res.json()) as T
}

async function putJson<T>(endpoint: string, guid: string): Promise<T> {
  const authHeader = readStoredAuthHeader() || 'na'
  const res = await fetch(`${API_BASE}/${endpoint}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json; charset=utf-8', authorization: authHeader },
    body: JSON.stringify({ AuthHeader: authHeader, WQVer: 'sso:ddc1.1', WedGUID: guid, CRUD: 'R' }),
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return (await res.json()) as T
}

const SCORE = /^\s*(\d+)\s*-\s*(\d+)\s*(AFOR|BFOR)?\s*$/

export function normalizeMatch(r: RawMatch): Match {
  const played = r.gespeeld === 'G'
  const m = SCORE.exec(r.uitslag ?? '')
  const [d, mo, y] = r.datumString.split('-')
  const time = (r.beginTijd || '00.00').replace('.', ':')
  return {
    guid: r.guid,
    when: `${y}-${mo}-${d}T${time}`,
    homeGuid: r.tTGUID ?? r.teamThuisGUID ?? '',
    homeName: r.tTNaam ?? r.teamThuisNaam ?? '',
    awayGuid: r.tUGUID ?? r.teamUitGUID ?? '',
    awayName: r.tUNaam ?? r.teamUitNaam ?? '',
    played,
    noScore: played && !m,
    homeScore: played && m ? Number(m[1]) : null,
    awayScore: played && m ? Number(m[2]) : null,
    forfeit: m?.[3] === 'AFOR' ? 'home' : m?.[3] === 'BFOR' ? 'away' : null,
    venue: r.accNaam ?? r.accommodatieDoc?.naam ?? null,
    venueAddress: buildAddress(r.accommodatieDoc),
    lastUpdated: r.lastUpdated ?? null,
  }
}

export async function fetchMatch(guid: string): Promise<RawMatch & { guid: string }> {
  const body = await getJson<RawMatch[]>(`MatchByWedGuid?issguid=${encodeURIComponent(guid)}`)
  if (!body[0]) throw new Error('Wedstrijd niet gevonden')
  return body[0]
}

/** Team GUIDs contain spaces; encode them. */
export async function fetchTeamMatches(teamGuid: string): Promise<RawMatch[]> {
  return (await getJson<RawMatch[] | null>(`TeamMatchesByGuid?teamguid=${encodeURIComponent(teamGuid)}`)) ?? []
}

/** Official table and team list for one competition, in a single call. */
export async function fetchPoule(pouleGuid: string): Promise<RawPoule> {
  const body = await getJson<RawPoule[]>(`PouleByGuid?pouleguid=${encodeURIComponent(pouleGuid)}`)
  if (!body[0]?.teams?.length) throw new Error('Competitie niet gevonden')
  return body[0]
}

const CLUB_WORDS = /(?<!\w)(HSE|DSE|BBC|B\.B\.C\.|K\.B\.B\.C\.|KBBC|BCT|BC|B\.C\.|Basket|Hades|Basketbal|Telstar|Optima|Koninklijke|Union|vzw|Croonen|Gems|Miners)(?!\w)/gi
export function shortName(full: string): string {
  const s = full.replace(CLUB_WORDS, ' ').replace(/\s+/g, ' ').trim()
  return s || full
}

/** Loads one competition: its official table gives the team list directly, then each team's schedule is fetched in parallel. */
export async function loadSeries(pouleGuid: string): Promise<{ series: Series; poule: RawPoule }> {
  const poule = await fetchPoule(pouleGuid)
  const names = new Map(poule.teams.map((t) => [t.guid, t.naam]))
  const matches = new Map<string, Match>()
  const teamGuids = poule.teams.map((t) => t.guid)
  for (let i = 0; i < teamGuids.length; i += 4) {
    const batch = teamGuids.slice(i, i + 4)
    const lists = await Promise.all(batch.map(fetchTeamMatches))
    for (const list of lists) {
      for (const raw of list) {
        if (raw.pouleGUID !== pouleGuid) continue
        const m = normalizeMatch(raw)
        matches.set(m.guid, m)
        if (!names.has(m.homeGuid)) names.set(m.homeGuid, m.homeName)
        if (!names.has(m.awayGuid)) names.set(m.awayGuid, m.awayName)
      }
    }
  }
  const teams: Team[] = [...names].map(([guid, name]) => ({ guid, name, short: shortName(name) }))
  const series: Series = {
    pouleGuid,
    pouleName: poule.naam.trim(),
    teams,
    matches: [...matches.values()].sort((a, b) => a.when.localeCompare(b.when)),
    fetchedAt: Date.now(),
  }
  return { series, poule }
}

/** Fetches a match report; null when none is published. Personal data is discarded. */
export async function fetchReport(guid: string): Promise<Report | null> {
  const [deel, events] = await Promise.all([
    putJson<RawDeel | null>('DwfDeelByWedGuid', guid),
    putJson<RawEvents | null>('DwfVgngByWedGuid', guid),
  ])
  if (!deel?.TtDeel || !Array.isArray(events?.GebNis) || events.GebNis.length === 0) return null
  for (const p of [...deel.TtDeel, ...(deel.TuDeel ?? [])]) delete p.AccountInfo
  delete events.userList
  return { deel, events }
}
