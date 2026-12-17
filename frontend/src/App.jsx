import { useEffect, useState } from 'react'
import { Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Folders,
  ListChecks,
  UserRoundCheck,
  SquarePlus,
  ChartColumn,
  Users,
  LogOut,
  Menu,
} from 'lucide-react'
import { Logo, Auth, useAuth } from './components/common'
import api from './services/api'
import { Login, Profile } from './features/auth/Account'
import { Projects, Project, Team } from './features/projects/Projects'
import { lazy, Suspense } from 'react'
const Overview = lazy(() =>
  import('./features/dashboard/Overview').then((m) => ({ default: m.Overview })),
)
import { List } from './features/issues/List'
import { Report } from './features/issues/Report'
import { Details } from './features/issues/Details'
export function Guard({ allowed, children }) {
  return allowed ? children : <Navigate to="/unauthorized" replace />
}
function Shell() {
  const { user, admin, report, setUser } = useAuth(),
    [open, toggle] = useState(false),
    { pathname } = useLocation()
  const links = [
    ['/', 'Overview', LayoutDashboard],
    ['/projects', 'Projects', Folders],
    ['/issues', 'All Issues', ListChecks],
    ['/mine', 'My Issues', UserRoundCheck],
    ['/report', 'Report Bug', SquarePlus, report],
    ['/reports', 'Reports', ChartColumn],
    ['/team', 'Team', Users, admin],
  ]
  const title = pathname.endsWith('/edit')
    ? 'Edit ' + (pathname.startsWith('/issues') ? 'issue' : 'project')
    : pathname === '/projects/new'
      ? 'New project'
      : pathname.startsWith('/issues/')
        ? 'Issue details'
        : pathname.startsWith('/projects/')
          ? 'Project details'
          : links.find(([path]) => path === pathname)?.[1] || 'Account'
  const [error, setError] = useState('')
  return (
    <>
      <aside className={open ? 'show' : ''}>
        <Logo />
        <nav>
          {links.map(
            ([path, label, Icon, show = true]) =>
              show && (
                <NavLink key={path} to={path} onClick={() => toggle(false)}>
                  <Icon size={18} />
                  {label}
                </NavLink>
              ),
          )}
        </nav>
        <button
          className="logout"
          onClick={async () => {
            try {
              await api.post('/auth/logout', {})
              setUser(null)
            } catch (e) {
              setError(e.message)
            }
          }}
        >
          <LogOut size={18} />
          Logout
        </button>
        {error}
      </aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            <Menu />
          </button>
          <h1>{title}</h1>
          <details>
            <summary>
              {user.name} · {user.role}
            </summary>
            <Link to="/profile" onClick={(e) => (e.currentTarget.parentElement.open = false)}>
              Profile settings
            </Link>
          </details>
        </header>
        <div className="content">
          <Suspense fallback={<p>Loading…</p>}>
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/reports" element={<Overview reports />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<Project />} />
              {['/projects/new', '/projects/:id/edit'].map((path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <Guard allowed={admin}>
                      <Project edit />
                    </Guard>
                  }
                />
              ))}
              <Route
                path="/team"
                element={
                  <Guard allowed={admin}>
                    <Team />
                  </Guard>
                }
              />
              <Route path="/issues" element={<List />} />
              <Route path="/mine" element={<List mine />} />
              <Route path="/issues/:id" element={<Details />} />
              <Route
                path="/report"
                element={
                  <Guard allowed={report}>
                    <Report />
                  </Guard>
                }
              />
              <Route
                path="/issues/:id/edit"
                element={
                  <Guard allowed={admin}>
                    <Report />
                  </Guard>
                }
              />
              <Route path="/profile" element={<Profile />} />
              <Route
                path="/unauthorized"
                element={
                  <section>
                    Access denied. <Link to="/">Return home</Link>
                  </section>
                }
              />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route
                path="*"
                element={
                  <section>
                    Page not found. <Link to="/">Return home</Link>
                  </section>
                }
              />
            </Routes>
          </Suspense>
        </div>
      </main>
    </>
  )
}
export default function App() {
  const [user, setUser] = useState(),
    [notice, setNotice] = useState('')
  useEffect(() => {
    function expire() {
      setNotice('Session expired. Sign in again.')
      setUser(null)
    }
    window.addEventListener('expired', expire)
    api
      .get('/auth/me')
      .then(setUser)
      .catch((e) => {
        if (e.message !== 'Sign in again') setNotice(e.message)
        setUser(null)
      })
    return () => window.removeEventListener('expired', expire)
  }, [])
  if (user === undefined) return <p>Loading…</p>
  return (
    <Auth.Provider
      value={{
        user,
        setUser,
        notice,
        admin: user?.role === 'Admin',
        report: user?.role !== 'Developer',
      }}
    >
      {user ? (
        <Shell />
      ) : (
        <Routes>
          <Route path="/register" element={<Login register />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}
    </Auth.Provider>
  )
}
