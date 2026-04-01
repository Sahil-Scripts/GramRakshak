import { useState, useEffect } from 'react'

const AGENTS = [
  { id:'a1', name:'Ramesh Kumar',  village:'Tumkur',      district:'Tumkur',      phone:'+919876543210', online:true,  txToday:47, fraudStopped:3, lat:13.34, lng:77.10 },
  { id:'a2', name:'Lakshmi Devi', village:'Kolar',        district:'Kolar',       phone:'+919876543211', online:true,  txToday:31, fraudStopped:1, lat:13.13, lng:78.13 },
  { id:'a3', name:'Suresh Reddy', village:'Hassan',       district:'Hassan',      phone:'+919876543212', online:false, txToday:12, fraudStopped:0, lat:13.00, lng:76.10 },
  { id:'a4', name:'Anitha Gowda', village:'Mysuru',       district:'Mysuru',      phone:'+919876543213', online:true,  txToday:58, fraudStopped:4, lat:12.30, lng:76.66 },
  { id:'a5', name:'Mohan Das',    village:'Raichur',      district:'Raichur',     phone:'+919876543214', online:true,  txToday:89, fraudStopped:11,lat:16.20, lng:77.36 },
  { id:'a6', name:'Priya Bai',    village:'Ballari',      district:'Ballari',     phone:'+919876543215', online:true,  txToday:63, fraudStopped:7, lat:14.99, lng:76.39 },
  { id:'a7', name:'Ravi Kumar',   village:'Shivamogga',   district:'Shivamogga',  phone:'+919876543216', online:false, txToday:8,  fraudStopped:0, lat:14.46, lng:75.92 },
  { id:'a8', name:'Geeta Patil',  village:'Bidar',        district:'Bidar',       phone:'+919876543217', online:true,  txToday:74, fraudStopped:9, lat:17.34, lng:76.82 },
]

function initials(name) { return name.split(' ').map(w => w[0]).join('') }

export default function AgentsPage() {
  const [selected, setSelected] = useState(null)
  const [filter, setFilter]     = useState('all')
  const [pendingReqs, setPendingReqs] = useState([
    { id:'req1', agent:'Ramesh Kumar', user:'Arjun S.', amount:48500, district:'Tumkur',  created:'13:28', expires:90 },
    { id:'req2', agent:'Anitha Gowda', user:'Geeta D.', amount:32000, district:'Mysuru',  created:'13:31', expires:60 },
    { id:'req3', agent:'Mohan Das',    user:'Ravi B.',  amount:74000, district:'Raichur', created:'13:33', expires:45 },
  ])

  // Countdown timers
  useEffect(() => {
    const t = setInterval(() => {
      setPendingReqs(prev => prev
        .map(r => ({ ...r, expires: r.expires - 1 }))
        .filter(r => r.expires > 0)
      )
    }, 1000)
    return () => clearInterval(t)
  }, [])

  const handleDecision = (id, decision) => {
    setPendingReqs(prev => prev.filter(r => r.id !== id))
  }

  const filtered = filter === 'all' ? AGENTS
    : filter === 'online'  ? AGENTS.filter(a => a.online)
    : AGENTS.filter(a => !a.online)

  const onlineCount = AGENTS.filter(a => a.online).length

  return (
    <>
      {/* Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns:'repeat(4,1fr)' }}>
        <div className="stat-card green">
          <div className="stat-icon">🟢</div>
          <div className="stat-label">Agents Online</div>
          <div className="stat-value">{onlineCount}</div>
          <div className="stat-delta up">Village network active</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon">👥</div>
          <div className="stat-label">Total Agents</div>
          <div className="stat-value">{AGENTS.length}</div>
          <div className="stat-delta up">Karnataka grid</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon">⏳</div>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{pendingReqs.length}</div>
          <div className="stat-delta down">Require action</div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon">🛡️</div>
          <div className="stat-label">Fraud Stopped Today</div>
          <div className="stat-value">{AGENTS.reduce((s,a) => s + a.fraudStopped, 0)}</div>
          <div className="stat-delta up">By BC agent network</div>
        </div>
      </div>

      <div className="grid-6-4">
        {/* Agent list */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">🤝 BC Agent Network — Karnataka</div>
            <div style={{ display:'flex', gap:6 }}>
              {['all','online','offline'].map(f => (
                <button key={f} className={`btn btn-sm ${filter===f?'btn-primary':'btn-ghost'}`}
                  onClick={() => setFilter(f)} style={{ textTransform:'capitalize' }}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="agent-list scroll-zone" style={{ maxHeight:440 }}>
            {filtered.map(a => (
              <div key={a.id} className="agent-item" onClick={() => setSelected(a)}
                style={{ cursor:'pointer', outline: selected?.id===a.id ? '2px solid var(--accent-blue)40' : 'none' }}>
                <div className="agent-avatar">{initials(a.name)}</div>
                <div className="agent-info">
                  <div className="agent-name">{a.name}</div>
                  <div className="agent-location">📍 {a.village}, {a.district}</div>
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4 }}>
                  <div className={`agent-status ${a.online ? 'online' : 'offline'}`}>
                    <div style={{ width:7, height:7, borderRadius:'50%', background:a.online?'var(--accent-green)':'var(--text-muted)', flexShrink:0 }} />
                    {a.online ? 'Online' : 'Offline'}
                  </div>
                  <div style={{ fontSize:11, color:'var(--text-muted)' }}>{a.txToday} tx · {a.fraudStopped} blocked</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right panel: detail + pending */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Agent detail */}
          {selected && (
            <div className="card">
              <div className="card-header">
                <div className="card-title">👤 {selected.name}</div>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {[
                  { l:'Village',    v: selected.village },
                  { l:'District',   v: selected.district },
                  { l:'Phone',      v: selected.phone },
                  { l:'Status',     v: <span style={{ color:selected.online?'var(--accent-green)':'var(--text-muted)', fontWeight:700 }}>{selected.online?'🟢 Online':'⚫ Offline'}</span> },
                  { l:'Tx Today',   v: selected.txToday },
                  { l:'Fraud Stopped', v: <span style={{ color:'var(--accent-red)', fontWeight:700 }}>{selected.fraudStopped}</span> },
                ].map(r => (
                  <div key={r.l} style={{ display:'flex', justifyContent:'space-between', fontSize:12,
                    padding:'6px 0', borderBottom:'1px solid var(--border)' }}>
                    <span style={{ color:'var(--text-muted)' }}>{r.l}</span>
                    <span style={{ color:'var(--text-primary)', fontWeight:600 }}>{r.v}</span>
                  </div>
                ))}
                <button className="btn btn-primary" style={{ marginTop:4 }}>📞 Send Alert SMS</button>
              </div>
            </div>
          )}

          {/* Pending approvals */}
          <div className="card" style={{ flex:1 }}>
            <div className="card-header">
              <div className="card-title">⏳ Pending Approvals</div>
              {pendingReqs.length > 0 && <span className="nav-badge">{pendingReqs.length}</span>}
            </div>
            {pendingReqs.length === 0 ? (
              <div className="empty-state"><span className="icon">✅</span><span>No pending approvals</span></div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {pendingReqs.map(r => (
                  <div key={r.id} style={{
                    background:'rgba(239,68,68,0.06)', border:'1px solid rgba(239,68,68,0.2)',
                    borderRadius:10, padding:'12px'
                  }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                      <span style={{ fontSize:13, fontWeight:700, color:'var(--text-primary)' }}>₹{r.amount.toLocaleString()}</span>
                      <span style={{ fontSize:11, color:r.expires<30?'var(--accent-red)':'var(--text-muted)', fontFamily:'var(--font-mono)', fontWeight:700 }}>
                        ⏱ {r.expires}s
                      </span>
                    </div>
                    <div style={{ fontSize:11, color:'var(--text-secondary)', marginBottom:8 }}>
                      {r.user} · {r.district} · Agent: {r.agent}
                    </div>
                    <div style={{ display:'flex', gap:6 }}>
                      <button className="btn btn-success btn-sm" style={{ flex:1 }} onClick={() => handleDecision(r.id,'approve')}>✅ Approve</button>
                      <button className="btn btn-sm" style={{ flex:1, background:'var(--accent-red)', color:'white', border:'none' }}
                        onClick={() => handleDecision(r.id,'decline')}>🚫 Decline</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
