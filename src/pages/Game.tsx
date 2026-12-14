import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { fetchMatch } from '../api'
import { useData } from '../data'
import { formOf } from '../domain'
import { longDate, time } from '../format'
import { Moments } from '../MomentList'
import { buildBoxScore, type BoxScore, type PlayerLine } from '../pbp'
import { WithCompetition, isSenior, ordinal, useTeamName } from '../shared'
import { BackButton, Card, Empty, ErrorState, Form, Header, Loading, Score, VenueLink } from '../ui'
import { useReport } from '../useReport'
import { ScoreChart } from '../ScoreChart'
import { buildAddress } from '../venue'
import type { Match, RawEvent, Report } from '../types'
import { computePlayerMinutes, type PlayerTime } from '../playerMinutes'
import { MinutesTimeline } from './MinutesTimeline'
import { benchPoints, biggestLead, ftAttempts, leadChanges, timeLeading } from '../gameStats'

export function Game() {
  const pouleGuid = decodeURIComponent(useParams().poule ?? '')
  const guid = decodeURIComponent(useParams().guid ?? '')
  const { getCompetition } = useData()
  const { series } = getCompetition(pouleGuid)
  const m = series?.matches.find((x) => x.guid === guid)
  return (
    <WithCompetition pouleGuid={pouleGuid}>{() => (<>
      {m ? <GameInner pouleGuid={pouleGuid} m={m} /> : (<><Header back title="Wedstrijd" /><Empty title="Wedstrijd niet gevonden" to="/" cta="Naar Home" /></>)}
    </>)}</WithCompetition>
  )
}

function GameInner({ pouleGuid, m }: { pouleGuid: string; m: Match }) {
  const name = useTeamName(pouleGuid)
  const { getCompetition } = useData()
  const { rows, series } = getCompetition(pouleGuid)
  const [tab, setTab] = useState<'overzicht' | 'boxscore'>('overzicht')
  const showReport = m.played && !m.noScore && m.forfeit === null
  const rep = useReport(showReport ? m.guid : null)
  const box = useMemo(() => (rep.data?.report ? buildBoxScore(rep.data.report) : null), [rep.data])
  const [address, setAddress] = useState<string | null>(m.venueAddress ?? null)
  useEffect(() => {
    if (!m.venue || address) return
    let live = true
    fetchMatch(m.guid).then((r) => live && setAddress(buildAddress(r.accommodatieDoc))).catch(() => {})
    return () => { live = false }
  }, [m.guid, m.venue, address])
  const rank = (g: string) => rows.find((r) => r.guid === g)
  const sub = `${longDate(m.when)}${m.played ? ', afgelopen' : `, ${time(m.when)}`}`
  const pre = (
    <Card title="Voor de wedstrijd">
      {[m.homeGuid, m.awayGuid].map((g) => {
        const r = rank(g)
        return <div className="line" key={g}><span>Stand {name(g)}</span><b>{r ? (r.forfeitTeam ? 'forfait' : `${ordinal(r.rank)}, ${r.wins}-${r.losses}`) : '–'}</b></div>
      })}
      {!m.played && [m.homeGuid, m.awayGuid].map((g) => (
        <div className="line" key={`f${g}`}><span>Laatste 5 {name(g)}</span><span><Form results={formOf(series!.matches, g, 5)} /></span></div>
      ))}
      {m.venue && <div className="line"><span>Zaal</span><b><VenueLink name={m.venue} address={address} /></b></div>}
      <div className="line"><span>Datum</span><b>{longDate(m.when)}, {time(m.when)}</b></div>
    </Card>
  )
  return (
    <>
      <header className="top" style={{ padding: '14px 16px' }}>
        <BackButton />
        <h1 style={{ margin: '6px 0 0', display: 'flex', alignItems: 'center', fontSize: 22 }}>
          <Link to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.homeGuid)}`} style={{ flex: 1, textAlign: 'center', fontSize: 22 }}>{name(m.homeGuid)}</Link>
          <span style={{ fontSize: 44, padding: '0 8px' }}>{m.played && m.homeScore !== null ? <Score m={m} /> : 'vs'}</span>
          <Link to={`/team/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.awayGuid)}`} style={{ flex: 1, textAlign: 'center', fontSize: 22 }}>{name(m.awayGuid)}</Link>
        </h1>
        <div className="sub" style={{ textAlign: 'center' }}>{sub}</div>
      </header>

      {m.played && m.noScore && <Empty title="Geen uitslag beschikbaar" text="Voor deze wedstrijd is geen score doorgegeven." />}
      {m.forfeit && <div className="banner">Forfait: {name(m.forfeit === 'home' ? m.homeGuid : m.awayGuid)} speelde niet.</div>}

      {showReport && (
        <>
          {rep.loading && <Loading text="Verslag laden…" />}
          {rep.error && <ErrorState title="Verslag laden mislukt" text="Controleer je verbinding." onRetry={rep.retry} />}
          {box && (
            <>
              <div className="seg" role="tablist">
                <button role="tab" aria-selected={tab === 'overzicht'} className={tab === 'overzicht' ? 'on' : ''} onClick={() => setTab('overzicht')}>Overzicht</button>
                <button role="tab" aria-selected={tab === 'boxscore'} className={tab === 'boxscore' ? 'on' : ''} onClick={() => setTab('boxscore')}>Boxscore</button>
              </div>
              {tab === 'overzicht' ? <Overview pouleGuid={pouleGuid} m={m} box={box} report={rep.data?.report ?? undefined} events={rep.data?.report?.events.GebNis ?? []} extra={pre} /> : <BoxTab pouleGuid={pouleGuid} m={m} box={box} report={rep.data?.report ?? undefined} />}
            </>
          )}
          {!rep.loading && !rep.error && !box && (
            <Card title="Geen wedstrijdverslag"><div className="muted">Voor deze wedstrijd is (nog) geen verslag gepubliceerd. Alleen de eindscore is beschikbaar.</div></Card>
          )}
        </>
      )}

      {!(box && tab === 'overzicht') && <div className="home-grid">
        {pre}
      </div>}
    </>
  )
}

function Overview({ pouleGuid, m, box, report, events, extra }: { pouleGuid: string; m: Match; box: BoxScore; report?: Report; events: RawEvent[]; extra: ReactNode }) {
  const auth = useAuth()
  const showNames = auth.isLoggedIn && isSenior(m.homeName) && isSenior(m.awayName)
  const name = useTeamName(pouleGuid)
  const h = name(m.homeGuid)
  const a = name(m.awayGuid)
  const [showAll, setShowAll] = useState(false)
  const sumP = (i: 0 | 1) => box.periods.reduce((s, p) => s + p[i], 0)
  const best = (x: number, y: number, low: boolean) => (x === y ? [false, false] : [low ? x < y : x > y, low ? y < x : y > x])
  const cell = (v: ReactNode, on: boolean) => (on ? <b>{v}</b> : <span className="nb">{v}</span>)
  const stat = (label: string, x: number, y: number, low = false) => {
    const [bx, by] = best(x, y, low)
    return <div className="line">{cell(x, bx)}<span>{label}</span>{cell(y, by)}</div>
  }
  const side = (lines: PlayerLine[], k: 'p2' | 'p3' | 'ft' | 'fouls') => lines.reduce((s, p) => s + p[k], 0)
  const att = ftAttempts(events)
  const ftText = (made: number, tries: number) => (tries > 0 ? `${made}/${tries} (${Math.round((made / tries) * 100)}%)` : `${made}/0`)
  const lead = biggestLead(box.timeline)
  const bench = benchPoints(box)
  const led = timeLeading(box.timeline, Math.max(box.periods.length, 4) * 10)
  const textStat = (label: string, x: string, y: string, nx: number, ny: number) => {
    const [bx, by] = best(nx, ny, false)
    return <div className="line">{cell(x, bx)}<span>{label}</span>{cell(y, by)}</div>
  }
  return (
    <div className="masonry">
      <Card title="Per kwart">
        <table className="tbl">
          <thead><tr className="h"><th></th>{box.periods.map((_, i) => <th key={i}>Q{i + 1}</th>)}<th>T</th></tr></thead>
          <tbody>
            {([[h, 0], [a, 1]] as const).map(([n, i]) => (
              <tr key={n}><td>{n}</td>{box.periods.map((p, j) => <td key={j}>{p[i]}</td>)}<td>{sumP(i)}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Scoreverloop">
        <div className="chart-legend"><span><span style={{ color: '#B03A08' }}>■</span> {h}</span><span><span style={{ color: '#14213D' }}>■</span> {a}</span></div>
        <ScoreChart box={box} home={h} away={a} />
      </Card>
      <Card title="Play-by-play">
        <Moments events={showAll ? [...box.events].reverse() : box.events.slice(-3).reverse()} report={report} showNames={showNames} home={h} away={a} />
        {box.events.length > 3 && (
          <button type="button" className="link-btn" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? 'Toon minder' : 'Toon alles'}</button>
        )}
      </Card>
      <Card title="Vergelijking">
        <div className="line"><b>{h}</b><b>{a}</b></div>
        {stat('FG', side(box.home, 'p2') + side(box.home, 'p3'), side(box.away, 'p2') + side(box.away, 'p3'))}
        {stat('3P', side(box.home, 'p3'), side(box.away, 'p3'))}
        {textStat('FT', ftText(side(box.home, 'ft'), att.home), ftText(side(box.away, 'ft'), att.away), side(box.home, 'ft'), side(box.away, 'ft'))}
        {stat('Fouten', box.teamFouls.home, box.teamFouls.away, true)}
        {stat('Grootste voorsprong', lead.home, lead.away)}
        {stat('Punten bank', bench.home, bench.away)}
        {textStat('Tijd in voorsprong', `${Math.round(led.home)} min`, `${Math.round(led.away)} min`, Math.round(led.home), Math.round(led.away))}
        {stat('Wissels van leiding', leadChanges(box.timeline), leadChanges(box.timeline))}
      </Card>
      {extra}
    </div>
  )
}

function BoxTab({ pouleGuid, m, box, report }: { pouleGuid: string; m: Match; box: BoxScore; report?: Report }) {
  const name = useTeamName(pouleGuid)
  const auth = useAuth()
  const showNames = auth.isLoggedIn && isSenior(m.homeName) && isSenior(m.awayName)
  const pm = useMemo(() => (report ? computePlayerMinutes(report) : null), [report])
  const table = (title: string, lines: PlayerLine[], times: PlayerTime[] = []) => {
    const timeOf = (p: PlayerLine) => times.find((t) => t.relGuid === p.relGuid && t.number === p.number)
    const label = (p: { number: string; name?: string }) => (showNames && p.name ? `${p.number} ${p.name}` : `Nr. ${p.number}`)
    const withTime = pm ? lines.filter(timeOf) : []
    return (
      <Card title={title}>
        <table className="tbl">
          <thead><tr className="h"><th>#</th><th>Speler</th><th>Min</th><th>FG</th><th>3P</th><th>FT</th><th>F</th><th>Ptn</th><th>+/-</th></tr></thead>
          <tbody>
            {lines.map((p) => {
              const t = timeOf(p)
              return (
                <tr key={p.relGuid + p.number}>
                  <td>{p.number}</td><td>{showNames && p.name ? p.name : ''}</td>
                  <td>{t ? t.minutes : '–'}</td>
                  <td>{p.p2 + p.p3}</td><td>{p.p3}</td><td>{p.ft}</td><td>{p.fouls}</td><td><b>{p.points}</b></td>
                  <td>{t ? (t.plusMinus > 0 ? `+${t.plusMinus}` : t.plusMinus) : '–'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {pm && withTime.length > 0 && (
          <MinutesTimeline
            data={pm}
            players={withTime.map((p) => timeOf(p)!)}
            nameOf={(t) => label({ number: t.number, name: lines.find((l) => l.relGuid === t.relGuid && l.number === t.number)?.name })}
          />
        )}
      </Card>
    )
  }
  return (
    <>
      {!showNames && (
        <div className="banner" style={{ color: '#55607A' }}>
          Spelersnamen zie je na <Link to="/login" state={{ from: `/wedstrijd/${encodeURIComponent(pouleGuid)}/${encodeURIComponent(m.guid)}` }} style={{ color: '#B03A08' }}>inloggen</Link>.
        </div>
      )}
      <div className="home-grid">
        {table(name(m.homeGuid), box.home, pm?.home)}
        {table(name(m.awayGuid), box.away, pm?.away)}
      </div>
    </>
  )
}
