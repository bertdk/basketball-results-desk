import { BRAND } from './brand'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { formOf, isRegular, type Result } from './domain'
import type { Match } from './types'
import { mapsUrl, openVenue } from './venue'

export function BackButton({ fallback = '/' }: { fallback?: string }) {
  const nav = useNavigate()
  const loc = useLocation()
  // a direct link has no previous screen in this app: go Home
  const go = () => (loc.key === 'default' ? nav(fallback, { replace: true }) : nav(-1))
  return (
    <button className="back" aria-label="Terug" onClick={go}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
  )
}

export const BrandMark = ({ size = 20 }: { size?: number }) => (
  <img className="brand-mark" src={BRAND.logo} alt="Basketball Results Desk" width={size} height={size} />
)

export function Header({ title, sub, back, right, brand }: { title: ReactNode; sub?: ReactNode; back?: boolean; right?: ReactNode; brand?: boolean }) {
  if (back) {
    return (
      <header className="top row">
        <BackButton />
        <div style={{ flex: 1 }}>
          <h1>{title}</h1>
          {sub && <div className="sub">{sub}</div>}
        </div>
        {right}
      </header>
    )
  }
  return (
    <header className="top" style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <div style={{ flex: 1 }}>
        {brand && <div className="brand"><BrandMark size={20} />{BRAND.name}</div>}
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {right}
    </header>
  )
}

export const Card = ({ title, children }: { title?: string; children: ReactNode }) => (
  <section className="card">{title && <h2>{title}</h2>}{children}</section>
)

export const Form = ({ results }: { results: Result[] }) =>
  results.length ? (
    <div className="dots" aria-label={`Vorm: ${results.join(' ')}`}>
      {results.map((r, i) => <span key={i} className={`dot ${r}`}>{r}</span>)}
    </div>
  ) : <div className="muted">Nog geen gespeelde wedstrijden.</div>

export function FormLinks({ pouleGuid, matches, guid, name }: { pouleGuid: string; matches: Match[]; guid: string; name: (g: string) => string }) {
  const last = matches.filter((m) => isRegular(m) && (m.homeGuid === guid || m.awayGuid === guid)).slice(-5)
  if (!last.length) return <div className="muted">Nog geen gespeelde wedstrijden.</div>
  return (
    <div className="dots">
      {last.map((m) => {
        const r = formOf([m], guid, 1)[0]
        const home = m.homeGuid === guid
        const label = `${r === 'W' ? 'Winst' : 'Verlies'} ${home ? 'thuis tegen' : 'uit bij'} ${name(home ? m.awayGuid : m.homeGuid)}, ${m.homeScore}–${m.awayScore}`
        return <Link key={m.guid} to={`/wedstrijd/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.guid)}`} className={`dot ${r}`} aria-label={label} title={label}>{r}</Link>
      })}
    </div>
  )
}

/** Winning side's number bold; draws, forfeits and unplayed games all normal. */
export function Score({ m }: { m: Match }) {
  if (m.homeScore === null || m.awayScore === null) return <>n.v.t.</>
  const w = isRegular(m) && m.homeScore !== m.awayScore ? (m.homeScore > m.awayScore ? 'home' : 'away') : null
  return <><span style={{ fontWeight: w === 'home' ? 700 : 400 }}>{m.homeScore}</span> – <span style={{ fontWeight: w === 'away' ? 700 : 400 }}>{m.awayScore}</span></>
}

export const VenueIcon = ({ home }: { home: boolean }) => {
  const label = home ? 'Thuis' : 'Uit'
  return (
    <svg className="venue" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label}>
      <title>{label}</title>
      {home ? <path d="M3 11l9-8 9 8M5 10v10h14V10" /> : <><path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>}
    </svg>
  )
}

export const Loading = ({ text = 'Laden…' }: { text?: string }) => (
  <div className="state" role="status"><div className="spin" />{text}</div>
)
export const Skeletons = () => <div role="status" aria-label="Laden"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>

export const ErrorState = ({ title = 'Er ging iets mis', text, onRetry }: { title?: string; text?: string; onRetry?: () => void }) => (
  <div className="state" role="alert">
    <h2>{title}</h2>
    {text && <p>{text}</p>}
    {onRetry && <button className="btn" onClick={onRetry}>Opnieuw proberen</button>}
  </div>
)

export const Empty = ({ title, text, to, cta }: { title: string; text?: string; to?: string; cta?: string }) => (
  <div className="state">
    <h2>{title}</h2>
    {text && <p>{text}</p>}
    {to && <Link className="btn" to={to}>{cta}</Link>}
  </div>
)

export function VenueLink({ name, address }: { name: string; address: string | null }) {
  return (
    <a
      className="venue-link"
      href={mapsUrl(name, address)}
      target="_blank"
      rel="noopener noreferrer"
      title={address ?? name}
      onClick={(e) => { e.preventDefault(); void openVenue(name, address) }}
    >
      <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" style={{ marginRight: 4, verticalAlign: '-2px' }}>
        <path d="M6 0a5 5 0 0 0-5 5c0 3.5 5 9 5 9s5-5.5 5-9a5 5 0 0 0-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" fill="currentColor" />
      </svg>
      {name}{address && <span className="muted" style={{ display: 'block', fontWeight: 400 }}>{address}</span>}
    </a>
  )
}
