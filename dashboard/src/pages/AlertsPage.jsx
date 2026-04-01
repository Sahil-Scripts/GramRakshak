import { useState, useEffect, useRef } from 'react'
import { getRecentAlerts, generateMockAlert, scoreTransaction } from '../services/api.js'

const RISK_COLOR = {
  LOW:      'var(--risk-low)',
  MEDIUM:   'var(--risk-medium)',
  HIGH:     'var(--risk-high)',
  CRITICAL: 'var(--risk-critical)',
}

const FRAUD_TYPES = ['upi_mule','sim_swap','fake_qr','night_tx','general']

function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function randomBetween(a, b) { return Math.random() * (b - a) + a }

const NAMES = ['Ramesh K.','Geeta D.','Arjun S.','Lakshmi P.','Suresh M.','Priya R.','Mohan V.','Anitha G.','Ravi B.','Sita D.']
const DISTRICTS = ['Raichur','Ballari','Tumkur','Kolar','Bidar','Mysuru','Hassan','Koppal']

function generateAlert(id) {
  const risk = randomFrom(['LOW','MEDIUM','HIGH','CRITICAL'])
  const type = randomFrom(FRAUD_TYPES)
  const amount = Math.round(randomBetween(
    risk === 'CRITICAL' ? 20000 : risk === 'HIGH' ? 5000 : 500,
    risk === 'CRITICAL' ? 80000 : risk === 'HIGH' ? 20000 : 5000,
  ))
  const now = new Date()
  return {
    id,
    user:     randomFrom(NAMES),
    district: randomFrom(DISTRICTS),
    amount,
    risk,
    type,
    time:     `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`,
    desc: {
      upi_mule: `₹${amount.toLocaleString()} to unknown UPI — mule pattern detected`,
      sim_swap: `New SIM card + large transaction — SIM swap indicator`,
      fake_qr:  `Fake merchant QR — payee ID mismatch`,
      night_tx: `Late-night transaction — outside normal hours`,
      general:  `Transaction within risk thresholds — monitoring`,
    }[type],
    anomaly_score: +(randomBetween(
      risk==='LOW' ? 0.05 : risk==='MEDIUM' ? 0.35 : risk==='HIGH' ? 0.65 : 0.85,
      risk==='LOW' ? 0.35 : risk==='MEDIUM' ? 0.65 : risk==='HIGH' ? 0.85 : 1.0,
    )).toFixed(3),
    blocked: risk === 'CRITICAL' || (risk === 'HIGH' && Math.random() > 0.5),
    kannada: {
      LOW:      'ಈ ವ್ಯವಹಾರ ಸಾಮಾನ್ಯ. ಮುಂದುವರಿಯಿರಿ.',
      MEDIUM:   'ಈ ವ್ಯವಹಾರ ಸ್ವಲ್ಪ ಅನುಮಾನಾಸ್ಪದ.',
      HIGH:     'ಈ ವ್ಯವಹಾರ ಅನುಮಾನಾಸ್ಪದ. OTP ಪರಿಶೀಲಿಸಿ.',
      CRITICAL:  'ಎಚ್ಚರಿಕೆ! ಇದು ವಂಚನೆ ಆಗಿರಬಹುದು!',
    }[risk],
  }
}

const INITIAL = Array.from({ length: 12 }, (_, i) => generateAlert(i + 1))

export default function AlertsPage({ onCountChange }) {
  const [alerts, setAlerts]      = useState([])
  const [filter, setFilter]      = useState('ALL')
  const [selected, setSelected]  = useState(null)
  const [paused, setPaused]      = useState(false)
  const [scoring, setScoring]    = useState(false)
  const [scoreResult, setScoreResult] = useState(null)
  const idRef = useRef(100)

  // Initial load + periodic new alerts
  useEffect(() => {
    getRecentAlerts(12).then(({ alerts: a }) => setAlerts(a))

    const handlePhoneEvent = (e) => {
      const { amount, payee, risk = 'CRITICAL', anomaly_score = 0.874, blocked = true } = e.detail
      const now = new Date()
      const instantAlert = {
        id: Math.random() * 99999,
        user: 'Pooja T.', district: 'Raichur', amount, risk,
        type: risk === 'CRITICAL' ? 'upi_mule' : risk === 'HIGH' ? 'night_tx' : 'general',
        time: now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' }),
        desc: `₹${Number(amount).toLocaleString()} to ${payee} — Gram₹akshak ML scored this transaction`,
        anomaly_score, blocked,
        kannada: risk === 'CRITICAL' ? 'ಎಚ್ಚರಿಕೆ! ಇದು ವಂಚನೆ ಆಗಿರಬಹುದು!' : 'ಈ ವ್ಯವಹಾರ ಸ್ವಲ್ಪ ಅನುಮಾನಾಸ್ಪದ.',
        source: 'phone-simulator'
      }
      // Instant UI update
      setAlerts(prev => [instantAlert, ...prev].slice(0, 99))
    }
    window.addEventListener('phone_tx_event', handlePhoneEvent)
    return () => window.removeEventListener('phone_tx_event', handlePhoneEvent)
  }, [])

  // Inject new alert every 2-5s
  useEffect(() => {
    // Intentionally left blank to stop endless random alerts
    // The feed will now only populate from initial load, or from manual Phone Simulator transactions.
  }, [paused])

  // Handle physical buttons to update the dashboard visually 
  const handleApprove = () => {
    if (!selected) return
    window.dispatchEvent(new CustomEvent('admin_approve', { detail: selected }))
    setAlerts(prev => prev.filter(a => a.id !== selected.id))
    setSelected(null)
  }

  const handleBlock = () => {
    if (!selected) return
    window.dispatchEvent(new CustomEvent('admin_block', { detail: selected }))
    setAlerts(prev => prev.filter(a => a.id !== selected.id))
    setSelected(null)
  }

  // Live fraud scorer demo
  const runScorer = async () => {
    setScoring(true)
    setScoreResult(null)
    const tx = {
      amount:       Math.round(1000 + Math.random() * 49000),
      payee_upi:    Math.random() > 0.5 ? 'unknown_mule@paytm' : 'grocery@okaxis',
      is_new_payee: Math.random() > 0.5,
    }
    const result = await scoreTransaction(tx)
    setScoreResult({ ...result, tx })
    setScoring(false)
  }

  const filtered = filter === 'ALL' ? alerts : alerts.filter(a => a.risk === filter)

  const counts = {
    ALL:      alerts.length,
    CRITICAL: alerts.filter(a => a.risk==='CRITICAL').length,
    HIGH:     alerts.filter(a => a.risk==='HIGH').length,
    MEDIUM:   alerts.filter(a => a.risk==='MEDIUM').length,
    LOW:      alerts.filter(a => a.risk==='LOW').length,
  }

  return (
    <>
      {/* Summary bar */}
      <div className="stats-grid" style={{ gridTemplateColumns:'repeat(5,1fr)' }}>
        {['ALL','CRITICAL','HIGH','MEDIUM','LOW'].map(r => (
          <div
            key={r}
            onClick={() => setFilter(r)}
            className="stat-card"
            style={{
              cursor:'pointer',
              borderColor: filter===r ? 'var(--border-bright)' : 'var(--border)',
              outline: filter===r ? `2px solid ${RISK_COLOR[r] || 'var(--accent-blue)'}33` : 'none',
            }}>
            <div className="stat-label">{r === 'ALL' ? 'Total Alerts' : `${r} Risk`}</div>
            <div className="stat-value" style={{ fontSize:26, color: r==='ALL' ? 'var(--accent-blue)' : RISK_COLOR[r] }}>
              {counts[r]}
            </div>
          </div>
        ))}
      </div>

      <div className="grid-6-4">
        {/* Feed */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <span className="live-label"><span className="live-dot"/>LIVE</span>
                &nbsp;Real-time Alert Feed
              </div>
              <div className="card-subtitle">WebSocket stream · {filtered.length} alerts shown</div>
            </div>
            <button
              className={`btn btn-sm ${paused ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setPaused(p => !p)}>
              {paused ? '▶ Resume' : '⏸ Pause'}
            </button>
          </div>

          <div className="scroll-zone" style={{ maxHeight:520 }}>
            {filtered.map(a => (
              <div
                key={a.id}
                className="alert-item"
                onClick={() => setSelected(a)}
                style={{ borderLeft: `3px solid ${RISK_COLOR[a.risk]}`, paddingLeft:12,
                         background: selected?.id===a.id ? 'rgba(59,130,246,0.06)' : undefined }}>
                <div className="alert-dot" style={{ background: RISK_COLOR[a.risk] }} />
                <div className="alert-body">
                  <div className="alert-top">
                    <span className="alert-user">{a.user}</span>
                    <span className="alert-time">{a.time}</span>
                  </div>
                  <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:3 }}>
                    <span className={`tag tag-${a.type}`}>{a.type}</span>
                    <span className={`risk-badge risk-${a.risk}`}>{a.risk}</span>
                    {a.blocked && <span style={{ fontSize:10, color:'var(--accent-red)', fontWeight:700 }}>🚫 BLOCKED</span>}
                  </div>
                  <div className="alert-desc">{a.desc}</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>📍 {a.district}</div>
                </div>
                <div className="alert-amount" style={{ color:RISK_COLOR[a.risk] }}>
                  ₹{a.amount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="card">
          {selected ? (
            <>
              <div className="card-header">
                <div className="card-title">🔍 Alert Detail</div>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕ Close</button>
              </div>

              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                <div style={{ textAlign:'center', padding:'16px 0' }}>
                  <div style={{ fontSize:36, fontWeight:900, color:RISK_COLOR[selected.risk] }}>
                    ₹{selected.amount.toLocaleString()}
                  </div>
                  <span className={`risk-badge risk-${selected.risk}`} style={{ marginTop:8, display:'inline-flex' }}>
                    {selected.risk} RISK
                  </span>
                </div>

                {[
                  { label:'User',            val: selected.user },
                  { label:'District',        val: selected.district },
                  { label:'Fraud Type',      val: <span className={`tag tag-${selected.type}`}>{selected.type}</span> },
                  { label:'Anomaly Score',   val: <span style={{ fontFamily:'var(--font-mono)', color:RISK_COLOR[selected.risk] }}>{selected.anomaly_score}</span> },
                  { label:'Blocked',         val: selected.blocked ? '🚫 Yes' : '✅ Allowed' },
                  { label:'Time',            val: selected.time },
                ].map(r => (
                  <div key={r.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                    padding:'8px 0', borderBottom:'1px solid var(--border)', fontSize:13 }}>
                    <span style={{ color:'var(--text-muted)', fontWeight:500 }}>{r.label}</span>
                    <span style={{ color:'var(--text-primary)', fontWeight:600 }}>{r.val}</span>
                  </div>
                ))}

                <div style={{
                  background:'rgba(16,185,129,0.06)', border:'1px solid rgba(16,185,129,0.2)',
                  borderRadius:8, padding:'10px 12px', marginTop:4
                }}>
                  <div style={{ fontSize:10, color:'var(--text-muted)', fontWeight:600, marginBottom:4, textTransform:'uppercase' }}>
                    ಕನ್ನಡ ವಿವರಣೆ (Kannada Explanation)
                  </div>
                  <div style={{ fontSize:14, color:'var(--accent-green)', fontWeight:600 }}>
                    {selected.kannada}
                  </div>
                </div>

                <div style={{ display:'flex', gap:8, marginTop:4 }}>
                  <button className="btn btn-success" onClick={handleApprove} style={{ flex:1 }}>✅ Approve</button>
                  <button className="btn btn-primary" onClick={handleBlock} style={{ flex:1, background:'var(--accent-red)' }}>🚫 Block</button>
                </div>
                <button className="btn btn-ghost" style={{ width:'100%' }}>📡 Notify BC Agent</button>
              </div>
            </>
          ) : (
            <div style={{ padding: 20 }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🎯</span> Live Fraud Scorer Demo
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 20 }}>
                Test the Isolation Forest model live. Submits a random transaction to the <code>scoreTransaction</code> API.
              </div>
              
              <button className="btn btn-primary" onClick={runScorer} disabled={scoring} style={{ width: '100%', marginBottom: 20 }}>
                {scoring ? '⏳ Scoring...' : '▶ Score Random Transaction'}
              </button>

              {scoreResult && (
                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 8, padding: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>AMOUNT</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>₹{scoreResult.tx.amount}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>PAYEE</div>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{scoreResult.tx.payee_upi}</div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Anomaly Score:</span>
                      <span style={{ fontSize: 16, fontWeight: 800, color: RISK_COLOR[scoreResult.risk_level], fontFamily: 'var(--font-mono)' }}>
                        {scoreResult.anomaly_score.toFixed(3)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Risk Level:</span>
                      <span className={`risk-badge risk-${scoreResult.risk_level}`}>
                        {scoreResult.risk_level}
                      </span>
                    </div>
                    <div style={{ marginTop: 12, fontSize: 12, color: scoreResult.block_transaction ? 'var(--accent-red)' : 'var(--accent-green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {scoreResult.block_transaction ? '🚫 TRANSACTION BLOCKED' : '✅ TRANSACTION ALLOWED'}
                      <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)', fontWeight: 400 }}>Source: {scoreResult.source}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
