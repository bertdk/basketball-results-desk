import { BRAND } from '../brand'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { fetchReport } from '../api'
import { useAuth } from '../auth'
import { PROBE_MATCH } from '../config'
import { BrandMark, Card, ErrorState, Header, Loading } from '../ui'

export function Login() {
  const auth = useAuth()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/'
  const { status } = auth
  const showManual = status !== 'init' && status !== 'redirecting' && !auth.processingRedirect
  return (
    <>
      <Header back title={status === 'authenticated' ? 'Account' : 'Inloggen'} sub={BRAND.tagline} />
      <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 16px' }}><BrandMark size={72} /></div>
      {status === 'init' && <Loading text="Even geduld…" />}
      {status === 'redirecting' && <Loading text="Je wordt doorgestuurd naar Basketbal Vlaanderen…" />}
      {status === 'error' && <ErrorState title="Inloggen mislukt" text={auth.error ?? undefined} onRetry={auth.retry} />}
      {status === 'unconfigured' && (
        <Card title="Inloggen niet beschikbaar">
          <p>Inloggen is nog niet ingesteld voor deze versie van de app (client-ID ontbreekt). Je kunt de app wel gebruiken zonder account.</p>
          <Link className="btn" to="/">Terug naar Home</Link>
        </Card>
      )}
      {status === 'anonymous' && (
        <Card title="Log in met je account">
          <p>Met je Basketbal Vlaanderen-account zie je spelersnamen en de spelerslijst van seniorenteams.</p>
          <button className="btn" onClick={() => auth.login(from)}>Inloggen</button>
        </Card>
      )}
      {status === 'authenticated' && (
        <Card title="Je bent ingelogd">
          <p>{auth.account?.name || auth.account?.username || 'Ingelogd'}</p>
          <button className="btn ghost" onClick={() => auth.logout()}>Uitloggen</button>
        </Card>
      )}
      {showManual && <ManualAuthCard />}
    </>
  )
}

function ManualAuthCard() {
  const auth = useAuth()
  const [value, setValue] = useState('')
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'error'>('idle')
  const [testMsg, setTestMsg] = useState('')

  const save = async () => {
    const v = value.trim()
    if (!v) return
    auth.setManualHeader(v)
    setValue('')
    setTestState('testing')
    try {
      await fetchReport(PROBE_MATCH)
      setTestState('ok')
    } catch (e) {
      setTestState('error')
      setTestMsg(e instanceof Error ? e.message : 'Onbekende fout')
    }
  }

  return (
    <Card title="Geavanceerd: AuthHeader handmatig instellen">
      <p className="muted">
        Nog geen eigen inlogmogelijkheid beschikbaar? Plak hier tijdelijk een AuthHeader-waarde om meer gegevens te
        testen, zoals spelersnamen. De waarde blijft alleen op dit toestel bewaard.
      </p>
      {auth.manualHeader ? (
        <>
          <div className="line"><span>AuthHeader</span><b>ingesteld</b></div>
          <button
            className="btn ghost"
            onClick={() => {
              auth.clearManualHeader()
              setTestState('idle')
            }}
          >
            Verwijderen
          </button>
        </>
      ) : (
        <>
          <label className="muted" htmlFor="authheader">AuthHeader</label>
          <input
            id="authheader"
            className="search"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Plak hier de AuthHeader-waarde"
            autoComplete="off"
          />
          <button className="btn" style={{ marginTop: 8 }} onClick={save} disabled={!value.trim() || testState === 'testing'}>
            Gebruiken
          </button>
        </>
      )}
      {testState === 'testing' && <p className="muted">Bezig met testen…</p>}
      {testState === 'ok' && <p style={{ color: '#1C7C3F', fontWeight: 600 }}>Werkt: gegevens konden opgehaald worden.</p>}
      {testState === 'error' && (
        <p style={{ color: '#B03A08' }}>
          Opgeslagen, maar testen lukte niet ({testMsg}). De app gebruikt de waarde toch bij het volgende verzoek.
        </p>
      )}
    </Card>
  )
}
