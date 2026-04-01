/**
 * RuralShield API Service
 * Tries real FastAPI backend first → falls back to animated mock data.
 * Set VITE_API_URL in .env to override (default: /api via Vite proxy)
 */

const BASE = import.meta.env.VITE_API_URL || '/api'
let _backendAlive = null  // null=untested, true=alive, false=dead

// ── Connectivity check ────────────────────────────────────────────
export async function checkBackend() {
  try {
    const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(2000) })
    _backendAlive = res.ok
  } catch {
    _backendAlive = false
  }
  return _backendAlive
}

async function apiFetch(path, options = {}) {
  if (_backendAlive === false) throw new Error('backend_offline')
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      signal: AbortSignal.timeout(3000),
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  } catch (e) {
    _backendAlive = false
    throw e
  }
}

// ── Helpers ───────────────────────────────────────────────────────
const rand = (a, b) => Math.random() * (b - a) + a
const randInt = (a, b) => Math.floor(rand(a, b))
const pick = arr => arr[randInt(0, arr.length)]

const NAMES     = ['Ramesh K.','Geeta D.','Arjun S.','Lakshmi P.','Suresh M.','Priya R.','Mohan V.','Anitha G.','Ravi B.','Sita D.']
const DISTRICTS = ['Raichur','Ballari','Tumkur','Kolar','Bidar','Mysuru','Hassan','Koppal','Shivamogga','Chitradurga']
const TYPES     = ['upi_mule','sim_swap','fake_qr','night_tx','general']
const RISKS     = ['LOW','MEDIUM','HIGH','CRITICAL']

let _alertIdCounter = 1000
let _injectedAlerts = []

if (typeof window !== 'undefined') {
  window.addEventListener('phone_tx_event', (e) => {
    const { amount, payee, risk, anomaly_score, blocked } = e.detail || {}
    const txRisk = risk || 'CRITICAL'
    const txScore = anomaly_score || 0.874
    const isBlocked = blocked !== undefined ? blocked : true
    const now = new Date()
    
    _injectedAlerts.unshift({
      id: _alertIdCounter++,
      user: 'Pooja T.',
      district: 'Raichur',
      amount,
      risk: txRisk,
      type: 'upi_mule',
      time: now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' }),
      desc: `₹${amount.toLocaleString()} to ${payee} — analyzed by Gram₹akshak ML`,
      anomaly_score: txScore,
      blocked: isBlocked,
      kannada: txRisk === 'CRITICAL' ? 'ಎಚ್ಚರಿಕೆ! ಇದು ವಂಚನೆ ಆಗಿರಬಹುದು!' : 'ಈ ವ್ಯವಹಾರ ಸ್ವಲ್ಪ ಅನುಮಾನಾಸ್ಪದ.',
      source: 'phone-simulator'
    })
  })
}

function mockAlert() {
  const risk   = pick(RISKS)
  const type   = pick(TYPES)
  const amount = randInt(
    risk==='CRITICAL' ? 20000 : risk==='HIGH' ? 5000 : 500,
    risk==='CRITICAL' ? 80000 : risk==='HIGH' ? 20000 : 5000
  )
  const now = new Date()
  return {
    id:       _alertIdCounter++,
    user:     pick(NAMES),
    district: pick(DISTRICTS),
    amount,
    risk,
    type,
    time:     now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' }),
    desc: {
      upi_mule: `₹${amount.toLocaleString()} to unknown UPI — mule pattern`,
      sim_swap: 'New SIM card + large transaction — SIM swap indicator',
      fake_qr:  'Fake merchant QR — payee ID mismatch detected',
      night_tx: 'Late-night transaction — outside normal hours',
      general:  'Transaction flagged for review — monitoring',
    }[type],
    anomaly_score: +(rand(
      risk==='LOW' ? 0.05 : risk==='MEDIUM' ? 0.35 : risk==='HIGH' ? 0.65 : 0.86,
      risk==='LOW' ? 0.34 : risk==='MEDIUM' ? 0.64 : risk==='HIGH' ? 0.85 : 1.0,
    )).toFixed(3),
    blocked: risk === 'CRITICAL' || (risk === 'HIGH' && Math.random() > 0.5),
    kannada: {
      LOW:      'ಈ ವ್ಯವಹಾರ ಸಾಮಾನ್ಯ. ಮುಂದುವರಿಯಿರಿ.',
      MEDIUM:   'ಈ ವ್ಯವಹಾರ ಸ್ವಲ್ಪ ಅನುಮಾನಾಸ್ಪದ.',
      HIGH:     'ಈ ವ್ಯವಹಾರ ಅನುಮಾನಾಸ್ಪದ. OTP ಪರಿಶೀಲಿಸಿ.',
      CRITICAL: 'ಎಚ್ಚರಿಕೆ! ಇದು ವಂಚನೆ ಆಗಿರಬಹುದು!',
    }[risk],
    source: 'mock',
  }
}

// ── Stats ─────────────────────────────────────────────────────────
let _stats = { totalTx:14872, fraudBlocked:342, villagesCovered:1847, agentsOnline:127 }

export async function getStats() {
  try {
    const data = await apiFetch('/fraud/patterns')
    return {
      totalTx:          data.count * 44 + 14800,
      fraudBlocked:     data.count + 330,
      villagesCovered:  1847,
      agentsOnline:     127,
      source: 'live',
    }
  } catch {
    // Animated mock: organically increment
    _stats = {
      ..._stats,
      totalTx:      _stats.totalTx + randInt(1, 5),
      fraudBlocked: _stats.fraudBlocked + (Math.random() > 0.85 ? 1 : 0),
    }
    return { ..._stats, source: 'mock' }
  }
}

// ── Hourly chart data (regenerates with realistic drift) ──────────
let _hourlyBase = null

export function getHourlyData() {
  const now = new Date()
  const hours = Array.from({ length: 24 }, (_, i) => {
    const isPeak   = i >= 9 && i <= 18
    const isNight  = i < 6 || i >= 22
    const isFuture = i > now.getHours()
    return {
      hour:    `${String(i).padStart(2,'0')}:00`,
      normal:  isFuture ? null : randInt(isPeak ? 60 : isNight ? 5 : 25, isPeak ? 130 : isNight ? 20 : 70),
      flagged: isFuture ? null : randInt(isPeak ? 5  : isNight ? 8 : 2,  isPeak ? 20  : isNight ? 25 : 12),
      blocked: isFuture ? null : randInt(0, isNight ? 10 : 6),
    }
  })
  return hours
}

// ── District risk (fluctuates ±3 each call) ───────────────────────
const _districtBase = {
  Raichur:85, Ballari:78, Bidar:71, Tumkur:64,
  Shivamogga:52, Kolar:43, Mysuru:38, Hassan:22,
}
const _districtCurrent = { ..._districtBase }

export function getDistrictRisk() {
  Object.keys(_districtCurrent).forEach(d => {
    _districtCurrent[d] = Math.min(98, Math.max(10,
      _districtCurrent[d] + rand(-2, 2)
    ))
  })
  return Object.entries(_districtCurrent)
    .sort((a, b) => b[1] - a[1])
    .map(([name, val]) => ({
      name, val: Math.round(val),
      color: val>=80?'#ef4444':val>=60?'#f97316':val>=40?'#f59e0b':'#10b981'
    }))
}

let _staticMocks = null
export async function getRecentAlerts(limit = 12) {
  try {
    const data = await apiFetch(`/alerts/recent?limit=${limit}`)
    return { alerts: [..._injectedAlerts, ...(data.alerts || [])].slice(0, limit), source: 'live' }
  } catch {
    if (!_staticMocks) {
      _staticMocks = Array.from({ length: 6 }, mockAlert)
    }
    return {
      alerts: [..._injectedAlerts, ..._staticMocks].slice(0, limit),
      source: 'mock',
    }
  }
}

export function generateMockAlert() {
  return mockAlert()
}

// ── Score a transaction ───────────────────────────────────────────
export async function scoreTransaction(tx) {
  try {
    return await apiFetch('/fraud/score', {
      method: 'POST',
      body: JSON.stringify(tx),
      headers: { Authorization: 'Bearer demo-token' },
    })
  } catch {
    // If backend is offline, simulate the ML logic realistically
    const { amount = 0, is_new_payee = false } = tx
    
    let baseScore = 0.1
    if (amount > 10000) baseScore += 0.3
    if (amount > 40000) baseScore += 0.3
    if (is_new_payee) baseScore += 0.3
    
    // Add some noise
    let score = baseScore + (Math.random() * 0.1)
    score = Math.min(score, 0.99)
    
    const risk = score < 0.3 ? 'LOW' : score < 0.65 ? 'MEDIUM' : score < 0.85 ? 'HIGH' : 'CRITICAL'
    return { 
      anomaly_score: +score.toFixed(3), 
      risk_level: risk, 
      block_transaction: score > 0.85, 
      source: 'Gram₹akshak ML (Offline)' 
    }
  }
}

// ── Village risk map ──────────────────────────────────────────────
const _villageBase = [
  { lat:16.20, lng:77.36, name:'Raichur',       risk:0.85, district:'Raichur',          alerts:22 },
  { lat:14.99, lng:76.39, name:'Ballari',        risk:0.80, district:'Ballari',          alerts:19 },
  { lat:15.14, lng:76.92, name:'Koppal',         risk:0.77, district:'Koppal',           alerts:17 },
  { lat:17.34, lng:76.82, name:'Bidar',          risk:0.70, district:'Bidar',            alerts:16 },
  { lat:13.34, lng:77.10, name:'Tumkur',         risk:0.72, district:'Tumkur',           alerts:14 },
  { lat:14.46, lng:75.92, name:'Shivamogga',    risk:0.65, district:'Shivamogga',       alerts:11 },
  { lat:15.85, lng:74.50, name:'Belagavi',      risk:0.60, district:'Belagavi',         alerts:10 },
  { lat:14.22, lng:76.39, name:'Chitradurga',   risk:0.58, district:'Chitradurga',      alerts:10 },
  { lat:12.97, lng:77.59, name:'Bengaluru',     risk:0.50, district:'Bengaluru Urban',  alerts:8  },
  { lat:13.13, lng:78.13, name:'Kolar',          risk:0.45, district:'Kolar',            alerts:7  },
  { lat:15.35, lng:75.12, name:'Dharwad',        risk:0.40, district:'Dharwad',          alerts:5  },
  { lat:13.92, lng:75.57, name:'Chikkamagaluru', risk:0.35, district:'Chikkamagaluru',  alerts:4  },
  { lat:13.00, lng:76.10, name:'Hassan',         risk:0.30, district:'Hassan',           alerts:3  },
  { lat:12.30, lng:76.66, name:'Mysuru',         risk:0.55, district:'Mysuru',           alerts:9  },
  { lat:12.86, lng:74.84, name:'Mangaluru',     risk:0.25, district:'Dakshina Kannada', alerts:2  },
]

let _villages = _villageBase.map(v => ({ ...v }))

export function getVillageRisk() {
  _villages = _villages.map(v => ({
    ...v,
    risk:   Math.min(0.98, Math.max(0.05, v.risk + rand(-0.03, 0.03))),
    alerts: Math.max(0, v.alerts + (Math.random() > 0.7 ? randInt(-1, 2) : 0)),
  }))
  return _villages
}

// ── Backend status indicator ──────────────────────────────────────
export function isLive() { return _backendAlive === true }
