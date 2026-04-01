import { useEffect, useRef, useState, useCallback } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getVillageRisk } from '../services/api.js'

// Village data (static for demo — in prod fed by WebSocket /ws/risk-feed)
const VILLAGES = [
  { lat:13.34, lng:77.10, name:'Tumkur',       risk:0.72, district:'Tumkur',            alerts:14 },
  { lat:13.13, lng:78.13, name:'Kolar',         risk:0.45, district:'Kolar',             alerts:7  },
  { lat:13.00, lng:76.10, name:'Hassan',        risk:0.30, district:'Hassan',            alerts:3  },
  { lat:12.30, lng:76.66, name:'Mysuru',        risk:0.55, district:'Mysuru',            alerts:9  },
  { lat:14.46, lng:75.92, name:'Shivamogga',   risk:0.65, district:'Shivamogga',        alerts:11 },
  { lat:15.35, lng:75.12, name:'Dharwad',       risk:0.40, district:'Dharwad',           alerts:5  },
  { lat:12.86, lng:74.84, name:'Mangaluru',    risk:0.25, district:'Dakshina Kannada',  alerts:2  },
  { lat:15.85, lng:74.50, name:'Belagavi',     risk:0.60, district:'Belagavi',          alerts:10 },
  { lat:16.20, lng:77.36, name:'Raichur',      risk:0.85, district:'Raichur',           alerts:22 },
  { lat:17.34, lng:76.82, name:'Bidar',        risk:0.70, district:'Bidar',             alerts:16 },
  { lat:14.99, lng:76.39, name:'Ballari',      risk:0.80, district:'Ballari',           alerts:19 },
  { lat:12.97, lng:77.59, name:'Bengaluru',   risk:0.50, district:'Bengaluru Urban',   alerts:8  },
  { lat:13.92, lng:75.57, name:'Chikkamagaluru', risk:0.35, district:'Chikkamagaluru', alerts:4 },
  { lat:14.22, lng:76.39, name:'Chitradurga',  risk:0.58, district:'Chitradurga',       alerts:10 },
  { lat:15.14, lng:76.92, name:'Koppal',       risk:0.77, district:'Koppal',            alerts:17 },
]

function riskColor(r) {
  if (r >= 0.8) return '#ef4444'
  if (r >= 0.6) return '#f97316'
  if (r >= 0.4) return '#f59e0b'
  return '#10b981'
}

function riskLabel(r) {
  if (r >= 0.8) return 'CRITICAL'
  if (r >= 0.6) return 'HIGH'
  if (r >= 0.4) return 'MEDIUM'
  return 'LOW'
}

export default function MapPage() {
  const mapRef      = useRef(null)
  const mapInst     = useRef(null)
  const markersRef  = useRef([])
  const [villages, setVillages] = useState(() => getVillageRisk())
  const [selected, setSelected] = useState(null)
  const [filter, setFilter]     = useState('all')

  // Draw / redraw markers whenever villages data changes
  const drawMarkers = useCallback((map, data) => {
    // Remove old markers
    markersRef.current.forEach(m => m.remove())
    markersRef.current = []

    data.forEach(v => {
      const color  = riskColor(v.risk)
      const radius = 20000 + v.risk * 40000

      const circle = L.circle([v.lat, v.lng], {
        radius, color, fillColor: color, fillOpacity: 0.08, weight: 1, opacity: 0.4,
      }).addTo(map)

      const sz   = 10 + v.risk * 18
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:${sz}px;height:${sz}px;border-radius:50%;background:${color};border:2px solid rgba(255,255,255,0.6);box-shadow:0 0 ${8+v.risk*20}px ${color};cursor:pointer;"></div>`,
        iconSize: [sz, sz],
        iconAnchor: [sz/2, sz/2],
      })

      const marker = L.marker([v.lat, v.lng], { icon })
        .addTo(map)
        .on('click', () => setSelected(v))

      markersRef.current.push(circle, marker)
    })
  }, [])

  // Init map once
  useEffect(() => {
    if (mapInst.current) return
    const map = L.map(mapRef.current, { center:[14.5,76.5], zoom:7, zoomControl:true, attributionControl:false })
    mapInst.current = map
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains:'abcd', maxZoom:16,
    }).addTo(map)
    drawMarkers(map, villages)
    return () => { map.remove(); mapInst.current = null }
  }, [])

  // Refresh village risk every 5s → redraw markers
  useEffect(() => {
    const t = setInterval(() => {
      const updated = getVillageRisk()
      setVillages(updated)
      if (mapInst.current) drawMarkers(mapInst.current, updated)
    }, 5000)
    return () => clearInterval(t)
  }, [drawMarkers])

  const filtered = filter === 'all' ? villages : villages.filter(v => riskLabel(v.risk) === filter.toUpperCase())
  const sorted   = [...villages].sort((a, b) => b.risk - a.risk)

  return (
    <>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <div className="card-title">🗺️ Karnataka Village Risk Heatmap</div>
            <div className="card-subtitle" style={{ marginTop:4 }}>
              {VILLAGES.length} districts monitored · Real-time fraud risk overlay · Leaflet.js
            </div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            {['all','critical','high','medium','low'].map(f => (
              <button key={f} className={`btn btn-sm ${filter===f?'btn-primary':'btn-ghost'}`}
                onClick={() => setFilter(f)} style={{ textTransform:'capitalize' }}>
                {f}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', height:460 }}>
          {/* Map */}
          <div ref={mapRef} style={{ height:'100%', background:'#0a1628' }} />

          {/* Sidebar panel */}
          <div style={{ borderLeft:'1px solid var(--border)', display:'flex', flexDirection:'column' }}>
            {selected ? (
              <div style={{ padding:16 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'start', marginBottom:12 }}>
                  <div>
                    <div style={{ fontSize:16, fontWeight:700, color:'var(--text-primary)' }}>{selected.name}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>{selected.district} District</div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:12 }}>
                  <div style={{ background:'rgba(255,255,255,0.03)', borderRadius:8, padding:10, border:'1px solid var(--border)' }}>
                    <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:4 }}>RISK SCORE</div>
                    <div style={{ fontSize:22, fontWeight:800, color:riskColor(selected.risk) }}>
                      {(selected.risk * 100).toFixed(0)}
                    </div>
                  </div>
                  <div style={{ background:'rgba(255,255,255,0.03)', borderRadius:8, padding:10, border:'1px solid var(--border)' }}>
                    <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:4 }}>ALERTS TODAY</div>
                    <div style={{ fontSize:22, fontWeight:800, color:'var(--accent-red)' }}>{selected.alerts}</div>
                  </div>
                </div>
                <span className={`risk-badge risk-${riskLabel(selected.risk)}`} style={{ marginBottom:12, display:'inline-block' }}>
                  {riskLabel(selected.risk)} RISK
                </span>
                <div style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.6 }}>
                  <div>📍 {selected.lat.toFixed(2)}°N, {selected.lng.toFixed(2)}°E</div>
                  <div style={{ marginTop:6 }}>
                    {selected.risk >= 0.8
                      ? '⚠️ BC Agent escalation active. SMS alerts broadcast to village network.'
                      : selected.risk >= 0.6
                      ? '🔶 Elevated monitoring. 2 BC agents covering this district.'
                      : '✅ Normal activity levels. Standard monitoring active.'}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding:'12px 0', fontSize:12, color:'var(--text-muted)', textAlign:'center', paddingTop:16 }}>
                Click a village on the map
              </div>
            )}

            {/* Risk list */}
            <div style={{ flex:1, overflowY:'auto', borderTop:'1px solid var(--border)' }}>
              <div style={{ padding:'10px 16px', fontSize:10, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.08em' }}>
                Top Risk Districts
              </div>
              {sorted.slice(0,10).map(v => (
                <div key={v.name}
                  onClick={() => setSelected(v)}
                  style={{
                    display:'flex', alignItems:'center', gap:10,
                    padding:'8px 16px', cursor:'pointer',
                    borderBottom:'1px solid rgba(99,179,237,0.05)',
                    background: selected?.name===v.name ? 'rgba(59,130,246,0.08)' : 'transparent',
                    transition:'background 0.15s'
                  }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:riskColor(v.risk), flexShrink:0 }} />
                  <span style={{ flex:1, fontSize:12, color:'var(--text-primary)', fontWeight:500 }}>{v.name}</span>
                  <span style={{ fontSize:12, fontWeight:700, color:riskColor(v.risk), fontFamily:'var(--font-mono)' }}>
                    {(v.risk*100).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="card" style={{ padding:'16px 20px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:24, flexWrap:'wrap' }}>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--text-secondary)' }}>Risk Legend:</div>
          {[
            { label:'Critical (80–100)', color:'#ef4444' },
            { label:'High (60–79)',      color:'#f97316' },
            { label:'Medium (40–59)',    color:'#f59e0b' },
            { label:'Low (0–39)',        color:'#10b981' },
          ].map(l => (
            <div key={l.label} style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'var(--text-secondary)' }}>
              <div style={{ width:10, height:10, borderRadius:'50%', background:l.color, boxShadow:`0 0 6px ${l.color}` }} />
              {l.label}
            </div>
          ))}
          <div style={{ marginLeft:'auto', fontSize:12, color:'var(--text-muted)' }}>
            📡 Data fed by RBI/NPCI threat intelligence · Updated every 5 minutes
          </div>
        </div>
      </div>
    </>
  )
}
