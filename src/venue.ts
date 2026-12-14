import type { AccommodatieDoc } from './types'

/** "Straat 12a, 1234 AB Plaats"; missing parts are skipped. */
export function buildAddress(doc?: AccommodatieDoc | null): string | null {
  const a = doc?.adres
  if (!a) return null
  const street = [a.straat, a.huisNr, a.huisNrToev].map((p) => String(p ?? '').trim()).filter(Boolean)
  const streetLine = street.length > 1 && /^\d/.test(street[1]) ? [street[0], street.slice(1).join('')].join(' ') : street.join(' ')
  const city = [a.postcode, a.plaats].map((p) => (p ?? '').trim()).filter(Boolean).join(' ')
  return [streetLine, city].filter(Boolean).join(', ') || null
}

export function mapsUrl(name: string, address: string | null): string {
  const query = [name, address].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

/** Touch devices share via the native sheet; desktop (or failure) opens Google Maps. */
export async function openVenue(name: string, address: string | null): Promise<void> {
  const url = mapsUrl(name, address)
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  if (touch && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: name, text: [name, address].filter(Boolean).join('\n'), url })
      return
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}
