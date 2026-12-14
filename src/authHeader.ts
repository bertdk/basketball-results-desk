/** A manually pasted AuthHeader value, kept only on this device for testing before a real login is wired up. */
const KEY = 'bb.devAuthHeader'

export function readStoredAuthHeader(): string | null {
  try {
    return localStorage.getItem(KEY) || null
  } catch {
    return null
  }
}

export function storeAuthHeader(value: string) {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    /* storage unavailable: header just won't persist across reloads */
  }
}

export function removeAuthHeader() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

/** Cache scope tag so header and no-header responses never mix. */
export const authScope = (): 'auth' | 'anon' => (readStoredAuthHeader() ? 'auth' : 'anon')
