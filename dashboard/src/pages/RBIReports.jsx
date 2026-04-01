import { useState } from 'react'

const REPORT_TEMPLATES = [
  {
    id:'rbi_fraud',
    title:'RBI Fraud Incident Report',
    period:'March 2026',
    status:'Ready',
    size:'2.4 MB',
    stats: { incidents:342, amount_cr:'28.4', districts:8, blocked_pct:'94.2' },
    sections:['Executive Summary','District-wise Fraud Analysis','Transaction Pattern Analysis','ML Model Performance','BC Agent Activity','Recommendations'],
  },
  {
    id:'npci_upi',
    title:'NPCI UPI Suspicious Activity Report',
    period:'March 2026',
    status:'Ready',
    size:'1.1 MB',
    stats: { incidents:187, amount_cr:'16.2', districts:6, blocked_pct:'91.7' },
    sections:['UPI Mule Accounts Identified','SIM Swap Incidents','Fake QR Code Reports','Geographic Heat Analysis'],
  },
  {
    id:'monthly_summary',
    title:'Monthly Fraud Intelligence Summary',
    period:'Q1 2026',
    status:'Ready',
    size:'3.8 MB',
    stats: { incidents:1247, amount_cr:'104.7', districts:12, blocked_pct:'92.8' },
    sections:['Quarterly Overview','Trend Analysis','Village Risk Rankings','Federated Learning Progress','Impact Metrics'],
  },
]

export default function RBIReports() {
  const [selected, setSelected] = useState(REPORT_TEMPLATES[0])
  const [generating, setGenerating] = useState(false)

  const handleGenerate = () => {
    setGenerating(true)
    setTimeout(() => setGenerating(false), 2000)
  }

  return (
    <>
      {/* Impact KPIs */}
      <div className="stats-grid">
        {[
          { label:'Total Fraud Incidents (Q1)', val:'1,247',     sub:'Detected across Karnataka',            color:'var(--accent-red)',    icon:'🚨' },
          { label:'Amount Saved (Q1)',          val:'₹104.7 Cr', sub:'Prevented from rural victims',         color:'var(--accent-green)',  icon:'💰' },
          { label:'Users Protected',            val:'94,831',    sub:'Across 1,847 villages',                 color:'var(--accent-blue)',   icon:'🛡️' },
          { label:'Avg Detection Time',         val:'2ms',       sub:'On-device TFLite inference · offline',  color:'var(--accent-amber)',  icon:'⚡' },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderTop:`2px solid ${s.color}` }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color:s.color, fontSize:22 }}>{s.val}</div>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-6-4">
        {/* Report list */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">📄 RBI / NPCI Compliance Reports</div>
            <button className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={generating}>
              {generating ? '⏳ Generating…' : '+ New Report'}
            </button>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:20 }}>
            {REPORT_TEMPLATES.map(r => (
              <div key={r.id}
                onClick={() => setSelected(r)}
                style={{
                  display:'flex', alignItems:'center', gap:14,
                  padding:'14px 16px', borderRadius:10, cursor:'pointer',
                  border:`1px solid ${selected?.id===r.id ? 'var(--accent-blue)' : 'var(--border)'}`,
                  background: selected?.id===r.id ? 'rgba(59,130,246,0.08)' : 'rgba(255,255,255,0.02)',
                  transition:'all 0.15s'
                }}>
                <div style={{ fontSize:28 }}>📊</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>{r.title}</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{r.period} · {r.size}</div>
                </div>
                <span style={{
                  fontSize:10, fontWeight:700, padding:'3px 8px', borderRadius:4,
                  background:'rgba(16,185,129,0.15)', color:'var(--accent-green)', border:'1px solid rgba(16,185,129,0.3)'
                }}>{r.status}</span>
              </div>
            ))}
          </div>

          {/* Threat intel table */}
          <div style={{ marginTop:8 }}>
            <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)', marginBottom:12 }}>
              🔍 Active Threat Intelligence (RBI/NPCI Feeds)
            </div>
            <table className="threat-table">
              <thead>
                <tr>
                  <th>Pattern</th>
                  <th>District</th>
                  <th>Severity</th>
                  <th>Cases</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { pattern:'UPI Mule Accounts', district:'Raichur',  sev:9, cases:47, status:'Active'   },
                  { pattern:'SIM Swap Attack',    district:'National', sev:9, cases:31, status:'Active'   },
                  { pattern:'Fake QR Codes',      district:'Ballari',  sev:7, cases:23, status:'Active'   },
                  { pattern:'Agent Impersonation',district:'Bidar',    sev:8, cases:12, status:'Monitoring'},
                  { pattern:'Vishing Calls',      district:'Tumkur',   sev:6, cases:19, status:'Resolved' },
                ].map(t => (
                  <tr key={t.pattern}>
                    <td>{t.pattern}</td>
                    <td>{t.district}</td>
                    <td>
                      <span style={{ color: t.sev>=9?'var(--risk-critical)':t.sev>=7?'var(--risk-high)':'var(--risk-medium)', fontWeight:700, fontFamily:'var(--font-mono)' }}>
                        {t.sev}/10
                      </span>
                    </td>
                    <td style={{ fontFamily:'var(--font-mono)' }}>{t.cases}</td>
                    <td>
                      <span style={{
                        fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:4,
                        background: t.status==='Active'?'rgba(239,68,68,0.15)':t.status==='Monitoring'?'rgba(245,158,11,0.15)':'rgba(16,185,129,0.15)',
                        color: t.status==='Active'?'var(--accent-red)':t.status==='Monitoring'?'var(--accent-amber)':'var(--accent-green)',
                      }}>{t.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Report preview */}
        {selected && (
          <div className="card">
            <div className="card-header">
              <div className="card-title">📋 Report Preview</div>
              <button className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={generating}>
                {generating ? '⏳…' : '⬇ Export PDF'}
              </button>
            </div>

            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:15, fontWeight:700, color:'var(--text-primary)', marginBottom:4 }}>{selected.title}</div>
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>Period: {selected.period} · Size: {selected.size}</div>
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:16 }}>
              {[
                { l:'Total Incidents', v:selected.stats.incidents, c:'var(--accent-red)' },
                { l:'Amount (₹ Cr)',   v:selected.stats.amount_cr, c:'var(--accent-green)' },
                { l:'Districts',       v:selected.stats.districts,  c:'var(--accent-blue)' },
                { l:'Block Rate',      v:`${selected.stats.blocked_pct}%`, c:'var(--accent-purple)' },
              ].map(s => (
                <div key={s.l} style={{ background:'rgba(255,255,255,0.03)', border:'1px solid var(--border)', borderRadius:8, padding:10 }}>
                  <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:4 }}>{s.l}</div>
                  <div style={{ fontSize:18, fontWeight:800, color:s.c }}>{s.v}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:12, fontWeight:600, color:'var(--text-secondary)', marginBottom:8 }}>Report Sections:</div>
              {selected.sections.map((s,i) => (
                <div key={s} style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 0', borderBottom:'1px solid var(--border)', fontSize:12, color:'var(--text-secondary)' }}>
                  <span style={{ fontSize:11, color:'var(--text-muted)', fontFamily:'var(--font-mono)', width:18 }}>{i+1}.</span>
                  {s}
                </div>
              ))}
            </div>

            <div style={{ background:'rgba(59,130,246,0.06)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:8, padding:'10px 12px', fontSize:12, color:'var(--text-secondary)' }}>
              📧 Auto-submitted to <strong style={{ color:'var(--accent-blue)' }}>rbi-complaints@rbi.org.in</strong> and <strong style={{ color:'var(--accent-blue)' }}>npci@npci.org.in</strong> on the 1st of each month.
            </div>
          </div>
        )}
      </div>
    </>
  )
}
