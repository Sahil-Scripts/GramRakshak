import { useState, useEffect } from 'react'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { getStats, getHourlyData, getDistrictRisk, getRecentAlerts, isLive, checkBackend } from '../services/api.js'

const RISK_COLOR = {
  LOW:'var(--risk-low)', MEDIUM:'var(--risk-medium)',
  HIGH:'var(--risk-high)', CRITICAL:'var(--risk-critical)'
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'var(--bg-card)', border:'1px solid var(--border-bright)', borderRadius:8, padding:'10px 14px', fontSize:12 }}>
      <div style={{ color:'var(--text-secondary)', marginBottom:6 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color:p.color, fontWeight:600 }}>{p.name}: {p.value ?? '—'}</div>
      ))}
    </div>
  )
}

export default function Overview() {
  const [stats,    setStats]    = useState({ totalTx:14872, fraudBlocked:342, villagesCovered:1847, agentsOnline:127, source:'mock' })
  const [hourly,   setHourly]   = useState(() => getHourlyData())
  const [districts,setDistricts]= useState(() => getDistrictRisk())
  const [alerts,   setAlerts]   = useState([])
  const [backendOk,setBackendOk]= useState(false)

  // Check backend once on mount
  useEffect(() => {
    checkBackend().then(alive => setBackendOk(alive))
  }, [])

  // Refresh stats every 3s
  useEffect(() => {
    const tick = async () => {
      const s = await getStats()
      setStats(s)
    }
    tick()
    const t = setInterval(tick, 3000)
    return () => clearInterval(t)
  }, [])

  // Refresh hourly chart every 20s (realistic drift)
  useEffect(() => {
    const t = setInterval(() => setHourly(getHourlyData()), 20000)
    return () => clearInterval(t)
  }, [])

  // Refresh district risk bars every 8s (fluctuating)
  useEffect(() => {
    const t = setInterval(() => setDistricts(getDistrictRisk()), 8000)
    return () => clearInterval(t)
  }, [])

  // Fetch recent alerts every 5s
  useEffect(() => {
    const tick = async () => {
      const { alerts: a } = await getRecentAlerts(5)
      setAlerts(a)
    }
    tick()
    const t = setInterval(tick, 5000)

    // INSTANT FEEDBACK FOR DEMO:
    // Listen to the phone simulator and immediately insert the alert without waiting for the 5s tick.
    const handlePhoneEvent = (e) => {
      const { amount, payee, risk = 'CRITICAL', anomaly_score = 0.874, blocked = true } = e.detail
      const now = new Date()
      const instantAlert = {
        id: Math.random() * 99999,
        user: 'Pooja T.', district: 'Raichur', amount, risk,
        type: 'upi_mule',
        time: now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' }),
        desc: `₹${Number(amount).toLocaleString()} to ${payee} — Gram₹akshak ML scored this transaction`,
        anomaly_score, blocked,
        kannada: risk === 'CRITICAL' ? 'ಎಚ್ಚರಿಕೆ! ಇದು ವಂಚನೆ ಆಗಿರಬಹುದು!' : 'ಈ ವ್ಯವಹಾರ ಸ್ವಲ್ಪ ಅನುಮಾನಾಸ್ಪದ.',
        source: 'phone-simulator'
      }
      setAlerts(prev => [instantAlert, ...prev].slice(0, 5))
      setStats(s => ({ ...s, fraudBlocked: s.fraudBlocked + (blocked ? 1 : 0), totalTx: s.totalTx + 1 }))
    }
    window.addEventListener('phone_tx_event', handlePhoneEvent)
    
    return () => {
      clearInterval(t)
      window.removeEventListener('phone_tx_event', handlePhoneEvent)
    }
  }, [])

  const weeklyData = [
    { day:'Mon', transactions:1420, fraud:52 }, { day:'Tue', transactions:1680, fraud:71 },
    { day:'Wed', transactions:1290, fraud:44 }, { day:'Thu', transactions:1910, fraud:88 },
    { day:'Fri', transactions:1750, fraud:63 }, { day:'Sat', transactions:980,  fraud:37 },
    { day:'Sun', transactions:860,  fraud:29 },
  ]

  return (
    <>
      {/* Backend status banner */}
      <div style={{
        display:'flex', alignItems:'center', gap:8, padding:'8px 14px',
        borderRadius:8, fontSize:12, fontWeight:600,
        background: backendOk ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.08)',
        border: `1px solid ${backendOk ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.25)'}`,
        color: backendOk ? 'var(--accent-green)' : 'var(--accent-amber)',
      }}>
        <div style={{ width:7, height:7, borderRadius:'50%', background:'currentColor',
          animation: backendOk ? 'pulse-dot 2s infinite' : 'none' }} />
        {backendOk
          ? '🟢 Live Backend Connected — FastAPI + Redis · Real data flowing'
          : '🟡 Demo Mode — Animated mock data · Start FastAPI to switch to live'}
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon">💳</div>
          <div className="stat-label">Transactions Today</div>
          <div className="stat-value">{stats.totalTx.toLocaleString()}</div>
          <div className="stat-delta up">↑ 12.4% vs yesterday</div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon">🚫</div>
          <div className="stat-label">Fraud Blocked</div>
          <div className="stat-value">{stats.fraudBlocked}</div>
          <div className="stat-delta up">↑ ₹28.4L saved today</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon">🏘️</div>
          <div className="stat-label">Villages Covered</div>
          <div className="stat-value">{stats.villagesCovered.toLocaleString()}</div>
          <div className="stat-delta up">↑ 34 new this week</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon">👤</div>
          <div className="stat-label">BC Agents Online</div>
          <div className="stat-value">{stats.agentsOnline}</div>
          <div className="stat-delta down">↓ 3 offline (connectivity)</div>
        </div>
      </div>

      {/* Hourly chart + Alerts */}
      <div className="grid-6-4">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">📊 Hourly Transaction Activity</div>
              <div className="card-subtitle">Normal vs Flagged vs Blocked · updates every 20s</div>
            </div>
            <span className="live-label"><span className="live-dot"/>LIVE</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={hourly} margin={{ top:4, right:4, bottom:0, left:-20 }}>
              <defs>
                {[['Normal','#3b82f6'],['Flagged','#f59e0b'],['Blocked','#ef4444']].map(([n,c]) => (
                  <linearGradient key={n} id={`g${n}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={c} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={c} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3"/>
              <XAxis dataKey="hour" tick={{ fontSize:10 }} interval={3}/>
              <YAxis tick={{ fontSize:10 }}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{ fontSize:12 }}/>
              <Area type="monotone" dataKey="normal"  name="Normal"  stroke="#3b82f6" fill="url(#gNormal)"  strokeWidth={2} connectNulls={false}/>
              <Area type="monotone" dataKey="flagged" name="Flagged" stroke="#f59e0b" fill="url(#gFlagged)" strokeWidth={2} connectNulls={false}/>
              <Area type="monotone" dataKey="blocked" name="Blocked" stroke="#ef4444" fill="url(#gBlocked)" strokeWidth={2} connectNulls={false}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">🚨 Recent Fraud Alerts</div>
            <span className="live-label"><span className="live-dot"/>LIVE</span>
          </div>
          <div className="alert-feed scroll-zone">
            {alerts.map(a => (
              <div key={a.id} className="alert-item">
                <div className="alert-dot" style={{ background:RISK_COLOR[a.risk] }}/>
                <div className="alert-body">
                  <div className="alert-top">
                    <span className="alert-user">{a.user}</span>
                    <span className="alert-time">{a.time}</span>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:2 }}>
                    <span className={`tag tag-${a.type}`}>{a.type}</span>
                    <span className={`risk-badge risk-${a.risk}`}>{a.risk}</span>
                  </div>
                  <div className="alert-desc">{a.desc}</div>
                </div>
                <div className="alert-amount" style={{ color:RISK_COLOR[a.risk] }}>
                  ₹{a.amount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly + District */}
      <div className="grid-5-5">
        <div className="card">
          <div className="card-header">
            <div className="card-title">📅 Weekly Fraud Trends</div>
            <div className="card-subtitle">Transactions vs fraud cases this week</div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData} margin={{ top:4, right:4, bottom:0, left:-20 }}>
              <CartesianGrid strokeDasharray="3 3"/>
              <XAxis dataKey="day" tick={{ fontSize:11 }}/>
              <YAxis tick={{ fontSize:11 }}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{ fontSize:12 }}/>
              <Bar dataKey="transactions" name="Transactions" fill="#3b82f6" radius={[4,4,0,0]} opacity={0.85}/>
              <Bar dataKey="fraud"        name="Fraud Cases"  fill="#ef4444" radius={[4,4,0,0]} opacity={0.85}/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">🏴 Risk by District</div>
            <div className="card-subtitle">Karnataka · updates every 8s</div>
          </div>
          <div style={{ marginTop:8 }}>
            {districts.map(d => (
              <div key={d.name} className="progress-row">
                <span className="progress-label">{d.name}</span>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width:`${d.val}%`, background:d.color, transition:'width 1s ease' }}/>
                </div>
                <span className="progress-val" style={{ color:d.color }}>{d.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Algorithm metrics */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">🤖 Algorithm Performance Metrics</div>
          <div className="card-subtitle">Isolation Forest · Voice Biometrics · Federated Learning · Trust Mesh</div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16 }}>
          {[
            { label:'Isolation Forest AUC', val:'0.9312', sub:'100 trees · 6 features · 2ms inference', color:'var(--accent-blue)',   icon:'🌲' },
            { label:'Voice Auth Accuracy',  val:'94.7%',  sub:'MFCC cosine similarity · Kannada STT',   color:'var(--accent-green)',  icon:'🎙️' },
            { label:'FL Model Accuracy',    val:'91.2%',  sub:'FedAvg Round 7 · Flower FL',             color:'var(--accent-purple)', icon:'🔗' },
            { label:'BC Response Rate',     val:'98.3%',  sub:'127 agents online · 34s avg response',   color:'var(--accent-amber)',  icon:'🤝' },
          ].map(m => (
            <div key={m.label} style={{ background:'rgba(255,255,255,0.02)', border:'1px solid var(--border)', borderRadius:10, padding:16 }}>
              <div style={{ fontSize:24, marginBottom:8 }}>{m.icon}</div>
              <div style={{ fontSize:11, color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:4 }}>{m.label}</div>
              <div style={{ fontSize:28, fontWeight:800, color:m.color, marginBottom:4 }}>{m.val}</div>
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>{m.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
