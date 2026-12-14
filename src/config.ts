export const API_BASE = 'https://vblcb.wisseq.eu/VBLCB_WebService/data'
export const SEED_MATCH = import.meta.env.VITE_SEED_MATCH || 'BVBL26279120LIHSE11AJE'
export const B2C = {
  clientId: (import.meta.env.VITE_B2C_CLIENT_ID as string | undefined) ?? '',
  authority:
    (import.meta.env.VITE_B2C_AUTHORITY as string | undefined) ||
    'https://basketbalvlaanderenvzw.b2clogin.com/basketbalvlaanderenvzw.onmicrosoft.com/b2c_1a_signuporsignin_splitemailverificationandsignup',
  knownAuthority:
    (import.meta.env.VITE_B2C_KNOWN_AUTHORITY as string | undefined) || 'basketbalvlaanderenvzw.b2clogin.com',
}
