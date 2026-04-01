import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import Overview from './pages/Overview.jsx'
import AlertsPage from './pages/AlertsPage.jsx'
import MapPage from './pages/MapPage.jsx'
import MLPipeline from './pages/MLPipeline.jsx'
import AgentsPage from './pages/AgentsPage.jsx'
import RBIReports from './pages/RBIReports.jsx'

const NAV = [
  { to: '/',         icon: '🏠', label: 'Overview',      end: true },
  { to: '/map',      icon: '🗺️', label: 'Village Risk Map' },
  { to: '/alerts',   icon: '🚨', label: 'Live Alerts',   badge: true },
  { to: '/ml',       icon: '🧠', label: 'ML Pipeline' },
  { to: '/agents',   icon: '🤝', label: 'BC Agents' },
  { to: '/reports',  icon: '📄', label: 'RBI Reports' },
]

function Sidebar({ alertCount }) {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon" style={{ fontSize: 28 }}>₹</div>
        <div className="logo-text">
          <div className="logo-title">Gram₹akshak</div>
          <div className="logo-sub">Rural Fraud Intelligence</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {NAV.map(n => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{n.icon}</span>
            {n.label}
            {n.badge && alertCount > 0 && (
              <span className="nav-badge">{alertCount}</span>
            )}
          </NavLink>
        ))}

        <div className="nav-section-label" style={{ marginTop: 12 }}>System</div>
        <div className="nav-item">
          <span className="nav-icon">⚙️</span> Config
        </div>
        <div className="nav-item">
          <span className="nav-icon">📡</span> API Status
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="system-status">
          <div className="status-dot" />
          <div>
            <div className="status-text">All Systems Online</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
              {time.toLocaleTimeString('en-IN')}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

function Topbar() {
  const loc = useLocation()
  const titles = {
    '/':        { title: 'Overview Dashboard',    sub: 'Real-time fraud intelligence for rural Karnataka · Gram₹akshak' },
    '/map':     { title: 'Village Risk Map',       sub: 'Leaflet heatmap — live risk scores by district' },
    '/alerts':  { title: 'Live Alert Feed',        sub: 'WebSocket-powered real-time fraud alerts' },
    '/ml':      { title: 'ML Pipeline',            sub: 'Isolation Forest + Federated Learning (FedAvg)' },
    '/agents':  { title: 'BC Agent Network',       sub: 'Banking Correspondent trust mesh — Karnataka' },
    '/reports': { title: 'RBI Compliance Reports', sub: 'PDF export for RBI & NPCI regulatory filing' },
  }
  const { title, sub } = titles[loc.pathname] || titles['/']

  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{title}</div>
        <div className="topbar-sub">{sub}</div>
      </div>
      <div className="topbar-right">
        <span className="topbar-chip chip-green">🟢 Karnataka Grid</span>
        <span className="topbar-chip chip-blue">⚡ FL Round 7</span>
        <span className="topbar-chip chip-blue">Gram₹akshak v1.2</span>
      </div>
    </header>
  )
}

import PhoneSimulator from './components/PhoneSimulator.jsx'
import { Smartphone } from 'lucide-react'

export default function App() {
  const [alertCount, setAlertCount] = useState(3)
  const [showPhone, setShowPhone] = useState(false)

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar alertCount={alertCount} />
        <Topbar />
        <main className="main-content">
          <Routes>
            <Route path="/"        element={<Overview />} />
            <Route path="/map"     element={<MapPage />} />
            <Route path="/alerts"  element={<AlertsPage onCountChange={setAlertCount} />} />
            <Route path="/ml"      element={<MLPipeline />} />
            <Route path="/agents"  element={<AgentsPage />} />
            <Route path="/reports" element={<RBIReports />} />
          </Routes>
        </main>
        
        {/* Phone Simulator FAB */}
        <button 
          onClick={() => setShowPhone(!showPhone)}
          style={{
            position: 'fixed', right: 40, bottom: 40,
            width: 64, height: 64, borderRadius: '50%',
            background: 'var(--accent-blue)', color: 'white',
            border: 'none', boxShadow: '0 10px 25px -5px rgba(59,130,246,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 9998, transition: 'transform 0.2s',
            transform: showPhone ? 'scale(0)' : 'scale(1)'
          }}
        >
          <Smartphone size={28} />
        </button>

        {showPhone && <PhoneSimulator onClose={() => setShowPhone(false)} />}
      </div>
    </BrowserRouter>
  )
}
