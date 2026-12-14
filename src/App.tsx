import { useEffect, useMemo } from 'react'
import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from './auth'
import { DEFAULT_POULE } from './config'
import { useData } from './data'
import { Home } from './pages/Home'
import { Standings } from './pages/Standings'
import { Teams } from './pages/Teams'
import { Team, TeamGames } from './pages/Team'
import { Insights } from './pages/Insights'
import { Game } from './pages/Game'
import { Players } from './pages/Players'
import { Login } from './pages/Login'
import { Empty, Loading } from './ui'

function StandDefault() {
  const last = (() => { try { return localStorage.getItem('bb.lastPoule') } catch { return null } })()
  return <Navigate to={`/stand/${last || DEFAULT_POULE}`} replace />
}

export function App() {
  const auth = useAuth()
  const { competitions } = useData()
  const nav = useNavigate()
  const anyOffline = useMemo(
    () => Object.values(competitions).some((c) => c.series && c.offline && !c.loading),
    [competitions],
  )

  useEffect(() => {
    if (auth.status === 'error' && location.pathname !== '/login') nav('/login', { replace: true })
  }, [auth.status, nav])

  useEffect(() => {
    if (auth.status === 'authenticated' && auth.returnTo) {
      nav(auth.returnTo, { replace: true })
      auth.consumeReturn()
    }
  }, [auth, nav])

  if (auth.processingRedirect || (auth.status === 'init' && auth.returnTo === null && sessionStorage.getItem('bb.returnTo') && /[#&?]code=/.test(location.hash + location.search))) {
    return <div className="app"><Loading text="Je wordt ingelogd…" /></div>
  }

  return (
    <div className="app">
      <main className="scroll">
        {anyOffline && (
          <div className="banner" role="status">Je bent offline.</div>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/stand" element={<StandDefault />} />
          <Route path="/stand/:poule" element={<Standings />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/team/:poule/:guid" element={<Team />} />
          <Route path="/team/:poule/:guid/wedstrijden" element={<TeamGames />} />
          <Route path="/team/:poule/:guid/inzichten" element={<Insights />} />
          <Route path="/team/:poule/:guid/spelers" element={<Players />} />
          <Route path="/wedstrijd/:poule/:guid" element={<Game />} />
          <Route path="/login" element={<Login />} />
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Empty title="Pagina niet gevonden" to="/" cta="Naar Home" />} />
        </Routes>
      </main>
      <nav className="tabs" aria-label="Hoofdmenu">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'on' : '')}>Home</NavLink>
        <NavLink to="/stand" className={({ isActive }) => (isActive ? 'on' : '')}>Stand</NavLink>
        <NavLink to="/teams" className={({ isActive }) => (isActive ? 'on' : '')}>Teams</NavLink>
      </nav>
    </div>
  )
}
