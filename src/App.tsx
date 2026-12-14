import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from './auth'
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

export function App() {
  const auth = useAuth()
  const { offline, loading, series } = useData()
  const nav = useNavigate()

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
        {offline && !loading && series && (
          <div className="banner" role="status">Je bent offline.</div>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/stand" element={<Standings />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/team/:guid" element={<Team />} />
          <Route path="/team/:guid/wedstrijden" element={<TeamGames />} />
          <Route path="/team/:guid/inzichten" element={<Insights />} />
          <Route path="/team/:guid/spelers" element={<Players />} />
          <Route path="/wedstrijd/:guid" element={<Game />} />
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
