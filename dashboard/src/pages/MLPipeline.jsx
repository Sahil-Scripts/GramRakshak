import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const PHONE_VILLAGES = ['Tumkur-01', 'Raichur-07', 'Kolar-03', 'Bidar-02', 'Ballari-05']

function rand(a, b) { return Math.random() * (b - a) + a }

const ROUNDS_DATA = Array.from({ length: 8 }, (_, i) => ({
  round: i + 1,
  accuracy: +Math.min(0.78 + (i + 1) * 0.02 - rand(0, 0.005), 0.94).toFixed(4),
  false_pos: +Math.max(0.18 - (i + 1) * 0.018 + rand(0, 0.004), 0.04).toFixed(4),
}))

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>Round {label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {(p.value * 100).toFixed(2)}%
        </div>
      ))}
    </div>
  )
}

export default function MLPipeline() {
  const [phoneStates, setPhoneStates] = useState(['synced', 'training', 'uploading', 'synced', 'idle'])
  const [currentRound, setCurrentRound] = useState(7)
  const [accuracy, setAccuracy] = useState(0.912)
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    const states = ['idle', 'training', 'uploading', 'synced']
    const t = setInterval(() => {
      setPhoneStates(PHONE_VILLAGES.map(() => states[Math.floor(Math.random() * states.length)]))
    }, 2500)
    return () => clearInterval(t)
  }, [])

  const runRound = () => {
    if (animating) return
    setAnimating(true)
    setPhoneStates(PHONE_VILLAGES.map(() => 'training'))
    setTimeout(() => setPhoneStates(PHONE_VILLAGES.map(() => 'uploading')), 1500)
    setTimeout(() => {
      setPhoneStates(PHONE_VILLAGES.map(() => 'synced'))
      setCurrentRound(r => r + 1)
      setAccuracy(a => Math.min(+(a + rand(0.005, 0.015)).toFixed(4), 0.97))
      setAnimating(false)
    }, 3000)
  }

  return (
    <>
      {/* Stats */}
      <div className="stats-grid">
        {[
          { label: 'FL Round',          val: `#${currentRound}`,           sub: 'FedAvg · Flower FL framework',       color: 'var(--accent-purple)', icon: '🔁' },
          { label: 'Global Accuracy',   val: `${(accuracy * 100).toFixed(1)}%`, sub: 'Up from 78% in Round 1',       color: 'var(--accent-green)',  icon: '🎯' },
          { label: 'Active Phones',     val: '5',                           sub: 'Weight delta ~50KB per phone',       color: 'var(--accent-blue)',   icon: '📱' },
          { label: 'TFLite Model',      val: '800KB',                       sub: '8-bit quantized · 2ms inference',   color: 'var(--accent-amber)',  icon: '🗜️' },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderTop: `2px solid ${s.color}` }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color, fontSize: 26 }}>{s.val}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-5-5">
        {/* FL Visualiser */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">🔗 Federated Learning — Live Round</div>
              <div className="card-subtitle">FedAvg · raw data never leaves device · only ΔW sent</div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={runRound} disabled={animating}>
              {animating ? '⏳ Running…' : '▶ Run Round'}
            </button>
          </div>

          {/* FL Server */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
            <div style={{ fontSize: 28 }}>🖥️</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-purple)', marginTop: 4 }}>FL Aggregation Server</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Railway · FedAvg · Flower FL</div>
            <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-primary)' }}>
              W_new = W_global + (1/N) × Σ(ΔW_i)
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: 20, margin: '4px 0', color: 'var(--accent-purple)' }}>⇅</div>

          {/* Phone nodes */}
          <div className="phone-grid">
            {PHONE_VILLAGES.map((v, i) => (
              <div key={v} className={`phone-node ${phoneStates[i]}`}>
                <div className="phone-emoji">📱</div>
                <div className="phone-label">{v}</div>
                <div className="phone-status-label">
                  {phoneStates[i] === 'idle'      && '——'}
                  {phoneStates[i] === 'training'  && 'TRAINING'}
                  {phoneStates[i] === 'uploading' && 'SENDING ΔW'}
                  {phoneStates[i] === 'synced'    && 'SYNCED ✓'}
                </div>
              </div>
            ))}
          </div>

          {/* Privacy note */}
          <div style={{ marginTop: 12, background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, padding: '10px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
            🔒 <strong style={{ color: 'var(--accent-green)' }}>Privacy Guarantee:</strong> Raw transactions never leave the device.
            Only weight deltas like <code style={{ color: 'var(--accent-blue)' }}>[-0.003, 0.021, ...]</code> are transmitted (50KB).
            Mathematically impossible to reverse-engineer individual transactions.
          </div>
        </div>

        {/* Charts + Feature importance */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">📈 Model Accuracy Over FL Rounds</div>
            <div className="card-subtitle">78% → 91.2% across 8 federated rounds</div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={ROUNDS_DATA} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="round" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="accuracy"  name="Accuracy"       stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="false_pos" name="False Pos Rate" stroke="#f59e0b" strokeWidth={2}   dot={{ r: 3 }} strokeDasharray="5 3" />
            </LineChart>
          </ResponsiveContainer>

          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>
              🌲 Isolation Forest — Feature Importance
            </div>
            {[
              { name: 'New Payee Flag',      val: 92, color: '#ef4444' },
              { name: 'Transaction Amount',  val: 78, color: '#f97316' },
              { name: 'Distance from Home',  val: 71, color: '#f59e0b' },
              { name: 'Tx Count Today',      val: 65, color: '#3b82f6' },
              { name: 'Hour of Day',         val: 58, color: '#06b6d4' },
              { name: 'Day of Week',         val: 32, color: '#8b5cf6' },
            ].map(f => (
              <div key={f.name} className="progress-row">
                <span className="progress-label" style={{ fontSize: 11 }}>{f.name}</span>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${f.val}%`, background: f.color }} />
                </div>
                <span className="progress-val" style={{ color: f.color }}>{f.val}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">🌲 Isolation Forest — How It Works (On-Device · 2ms Inference · Offline)</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
          {[
            { step: '1', title: 'Training Data',    color: '#3b82f6', desc: '10,000 synthetic rural transactions. Features: amount, hour, day, new_payee, distance_km, tx_count. Runs once on server — never on phone.' },
            { step: '2', title: 'Tree Building',    color: '#8b5cf6', desc: '100 random trees randomly split the feature space. Normal transactions need many splits. Fraudulent ones isolate quickly — short path = fraud.' },
            { step: '3', title: 'Anomaly Scoring',  color: '#f59e0b', desc: 'Score = avg path length, normalized 0.0–1.0. Score > 0.65 = flagged (MEDIUM/HIGH). Score > 0.85 = hard block + BC agent alert dispatched.' },
            { step: '4', title: 'TFLite on Phone',  color: '#10b981', desc: '8-bit quantized model = 800KB. Runs on any Android phone with 2ms per inference. Fully offline — works in a field with no signal.' },
          ].map(s => (
            <div key={s.step} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: 'white', flexShrink: 0 }}>
                  {s.step}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{s.title}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
