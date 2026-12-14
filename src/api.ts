import { API_BASE } from './config'
import { readStoredAuthHeader } from './authHeader'
import { buildAddress } from './venue'
import type { Match, RawDeel, RawEvents, RawMatch, RawTeamDetail, Report, Series, Team } from './types'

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

/** Official table (rank, record, points for/against) for the series containing teamGuid. */
export async function fetchTeamDetail(teamGuid: string): Promise<RawTeamDetail> {
  const body = await getJson<RawTeamDetail[]>(`TeamDetailByGuid?teamguid=${encodeURIComponent(teamGuid)}`)
  if (!body[0]?.poules[0]) throw new Error('Geen officiële tabel gevonden')
  return body[0]
}

const CLUB_WORDS = /(?<!\w)(HSE|DSE|BBC|B\.B\.C\.|K\.B\.B\.C\.|KBBC|BCT|BC|B\.C\.|Basket|Hades|Basketbal|Telstar|Optima|Koninklijke|Union|vzw|Croonen|Gems|Miners)(?!\w)/gi
export function shortName(full: string): string {
  const s = full.replace(CLUB_WORDS, ' ').replace(/\s+/g, ' ').trim()
  return s || full
}

/** Start from the seed match, then walk team schedules breadth-first within the same series. */
export async function loadSeries(seedGuid: string): Promise<Series> {
  const seed = await fetchMatch(seedGuid)
  const pouleGuid = seed.pouleGUID
  const queue = [seed.teamThuisGUID ?? '', seed.teamUitGUID ?? ''].filter(Boolean)
  const seen = new Set(queue)
  const names = new Map<string, string>()
  const matches = new Map<string, Match>()
  while (queue.length) {
    const batch = queue.splice(0, 4)
    const lists = await Promise.all(batch.map(fetchTeamMatches))
    for (const list of lists) {
      for (const raw of list) {
        if (raw.pouleGUID !== pouleGuid) continue
        const m = normalizeMatch(raw)
        matches.set(m.guid, m)
        names.set(m.homeGuid, m.homeName)
        names.set(m.awayGuid, m.awayName)
        for (const g of [m.homeGuid, m.awayGuid]) {
          if (g && !seen.has(g)) {
            seen.add(g)
            queue.push(g)
          }
        }
      }
    }
  }
  const teams: Team[] = [...names].map(([guid, name]) => ({ guid, name, short: shortName(name) }))
  return {
    pouleGuid,
    pouleName: seed.pouleNaam,
    teams,
    matches: [...matches.values()].sort((a, b) => a.when.localeCompare(b.when)),
    fetchedAt: Date.now(),
  }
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
