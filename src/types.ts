export interface RawMatch {
  guid: string
  tTGUID?: string
  tTNaam?: string
  tUGUID?: string
  tUNaam?: string
  teamThuisGUID?: string
  teamThuisNaam?: string
  teamUitGUID?: string
  teamUitNaam?: string
  datumString: string
  beginTijd: string
  gespeeld: string
  uitslag: string
  accNaam?: string
  accommodatieDoc?: AccommodatieDoc | null
  pouleGUID: string
  pouleNaam: string
  lastUpdated?: string
}

export interface AccommodatieDoc {
  naam?: string
  adres?: { straat?: string; huisNr?: string | number; huisNrToev?: string; postcode?: string; plaats?: string }
}

export type Forfeit = 'home' | 'away' | null

export interface Match {
  guid: string
  /** sortable local time, YYYY-MM-DDTHH:MM */
  when: string
  homeGuid: string
  homeName: string
  awayGuid: string
  awayName: string
  played: boolean
  /** played but the API gives no score (e.g. unreported forfeit) */
  noScore: boolean
  homeScore: number | null
  awayScore: number | null
  /** the side that forfeited */
  forfeit: Forfeit
  venue: string | null
  /** full street address of the venue, when known */
  venueAddress?: string | null
  lastUpdated: string | null
}

export interface RawTeamDetailTeam {
  naam: string
  guid: string
  rangNr: string
  wedAant: string
  wedPunt: string
  ptVoor: string
  ptTegen: string
  wedWinst: string
  wedVerloren: string
  opmerk: string
}
/** Flat response shape of GET PouleByGuid: a competition's official table and team list in one call. */
export interface RawPoule {
  guid: string
  naam: string
  teams: RawTeamDetailTeam[]
}

export interface Team {
  guid: string
  name: string
  short: string
}

export interface Series {
  pouleGuid: string
  pouleName: string
  teams: Team[]
  matches: Match[]
  fetchedAt: number
}

/** A favorited team, qualified by which competition it plays in. */
export interface Favorite {
  pouleGuid: string
  guid: string
}

export interface RawParticipant {
  RelGUID: string
  Naam: string
  RugNr: string
  Rol1e5: string
  Functie: string
  AccountInfo?: string
}
export interface RawDeel {
  TtDeel: RawParticipant[]
  TuDeel: RawParticipant[]
}
export interface RawEvent {
  GebType: number
  Index: number
  Periode: number
  Minuut: number
  TofU: string
  RelGUID: string
  RugNr: string
  Text: string
  FoutCategorie?: number
}
export interface RawEvents {
  GebNis: RawEvent[]
  userList?: unknown
}
export interface Report {
  deel: RawDeel
  events: RawEvents
}
