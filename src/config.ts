export const API_BASE = 'https://vblcb.wisseq.eu/VBLCB_WebService/data'

export interface CompetitionConfig {
  pouleGuid: string
  /** real display name from the API's own PouleByGuid response */
  name: string
}

/** The competitions this app follows. Favorites can span all of them. */
export const COMPETITIONS: CompetitionConfig[] = [
  { pouleGuid: 'BVBL26279120LIHSE11A', name: '1e Prov. Heren Limburg' },
  { pouleGuid: 'BVBL26279100LAHSE11A', name: '1e Landelijke Heren' },
  { pouleGuid: 'BVBL26279140VBDSE11A', name: '1e Prov. Dames Vlaams-Brabant' },
]

export const DEFAULT_POULE = COMPETITIONS[0].pouleGuid

export const competitionName = (pouleGuid: string): string =>
  COMPETITIONS.find((c) => c.pouleGuid === pouleGuid)?.name ?? pouleGuid

/** Sample match used only to test a manually entered AuthHeader on the login screen. */
export const PROBE_MATCH = import.meta.env.VITE_SEED_MATCH || 'BVBL26279120LIHSE11AJE'

export const B2C = {
  clientId: (import.meta.env.VITE_B2C_CLIENT_ID as string | undefined) ?? '',
  authority:
    (import.meta.env.VITE_B2C_AUTHORITY as string | undefined) ||
    'https://basketbalvlaanderenvzw.b2clogin.com/basketbalvlaanderenvzw.onmicrosoft.com/b2c_1a_signuporsignin_splitemailverificationandsignup',
  knownAuthority:
    (import.meta.env.VITE_B2C_KNOWN_AUTHORITY as string | undefined) || 'basketbalvlaanderenvzw.b2clogin.com',
}
