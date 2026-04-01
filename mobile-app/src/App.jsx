import { useState, useEffect } from 'react'
import { Mic, Send, ShieldCheck, Activity, CheckCircle2 } from 'lucide-react'

// Replace with your Network IP if querying from physical phone, e.g., 'http://192.168.1.5:8000'
// For Android emulator, 10.0.2.2 points to host localhost.
const API_URL = 'http://10.0.2.2:8000'

export default function App() {
  const [step, setStep] = useState('auth') // auth, listening, verified, transfer, sending, success
  const [amount, setAmount] = useState('45000')
  const [payee, setPayee] = useState('unknown_mule@ybl')
  const [audioLevel, setAudioLevel] = useState(0)

  // Voice biometric stub
  useEffect(() => {
    if (step === 'listening') {
      const t = setInterval(() => setAudioLevel(Math.random() * 100), 100)
      setTimeout(() => setStep('verified'), 3000)
      return () => clearInterval(t)
    }
  }, [step])

  useEffect(() => {
    if (step === 'verified') setTimeout(() => setStep('transfer'), 1500)
    
    if (step === 'sending') {
      // Simulate TFLite execution time (2-5ms) + fake network request to backend
      setTimeout(async () => {
        try {
          // If FastAPI is running, send real API request so dashboard sees it instantly via WebSockets/DB!
          await fetch(`${API_URL}/fraud/score`, {
            method: 'POST',
            body: JSON.stringify({ amount: parseInt(amount), payee_upi: payee, is_new_payee: true }),
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer demo' }
          })
        } catch (e) {
          console.log('FastAPI offline, mocked internal transaction block.')
        }
        setStep('success')
      }, 2000)
    }
  }, [step, amount, payee])

  return (
    <div style={{
      width: '100vw', height: '100vh', background: '#0a101d', color: 'white',
      display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif', padding: 24, boxSizing: 'border-box'
    }}>
      {/* Step 1: Voice Auth */}
      {(step === 'auth' || step === 'listening' || step === 'verified') && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 80, height: 80, background: '#3b82f6', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 40, boxShadow: '0 10px 25px -5px rgba(59,130,246,0.5)' }}>
            <ShieldCheck size={48} color="white" />
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 12 }}>RuralBank</h2>
          <p style={{ fontSize: 16, color: '#94a3b8', textAlign: 'center', marginBottom: 60, lineHeight: 1.5 }}>
            Offline-first secure banking. <br/>Speak to verify your identity.
          </p>

          <div style={{ 
            width: 140, height: 140, borderRadius: '50%', background: step === 'verified' ? '#10b981' : '#1e293b', 
            display: 'flex', alignItems: 'center', justifyContent: 'center', 
            boxShadow: step === 'listening' ? `0 0 0 ${audioLevel / 1.5}px rgba(59,130,246,0.2)` : 'none',
            transition: 'all 0.1s ease'
          }} onClick={() => step === 'auth' && setStep('listening')}>
            {step === 'verified' ? <CheckCircle2 size={56} color="white" /> : <Mic size={56} color={step === 'listening' ? '#3b82f6' : '#94a3b8'} />}
          </div>

          <p style={{ marginTop: 40, fontSize: 18, fontWeight: 600, color: step === 'verified' ? '#10b981' : 'white' }}>
            {step === 'auth' && 'Tap Mic to Speak Passphrase'}
            {step === 'listening' && 'Listening: "ನನ್ನ ಹೆಸರು ರಮೇಶ್..."'}
            {step === 'verified' && 'Verification Complete'}
          </p>
        </div>
      )}

      {/* Step 2: Transfer */}
      {(step === 'transfer' || step === 'sending' || step === 'success') && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', paddingTop: 40 }}>
          <h3 style={{ fontSize: 28, fontWeight: 700, marginBottom: 32 }}>Send Money</h3>
          
          <div style={{ background: '#1e293b', borderRadius: 20, padding: 20, marginBottom: 20 }}>
            <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 8, fontWeight: 600 }}>Payee UPI ID</div>
            <input value={payee} onChange={e => setPayee(e.target.value)} disabled={step !== 'transfer'}
              style={{ width: '100%', background: 'transparent', border: 'none', color: 'white', fontSize: 18, outline: 'none' }} />
          </div>

          <div style={{ background: '#1e293b', borderRadius: 20, padding: 20, marginBottom: 32 }}>
            <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 8, fontWeight: 600 }}>Amount (₹)</div>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} disabled={step !== 'transfer'}
              style={{ width: '100%', background: 'transparent', border: 'none', color: 'white', fontSize: 40, fontWeight: 800, outline: 'none' }} />
          </div>

          {step === 'transfer' && (
            <button onClick={() => setStep('sending')} style={{ background: '#3b82f6', color: 'white', border: 'none', borderRadius: 20, padding: '24px 20px', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 'auto', boxShadow: '0 10px 25px -5px rgba(59,130,246,0.4)' }}>
              <Send size={24} /> Send securely via Offline-Grid
            </button>
          )}

          {step === 'sending' && (
            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <div style={{ animation: 'spin 1s linear infinite' }}><Activity size={48} color="#f59e0b" /></div>
              <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b' }}>Analyzing via local TFLite...</div>
                <div style={{ fontSize: 14, color: '#94a3b8', marginTop: 8 }}>Checking Isolation Forest rules (2ms inference)</div>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 80, height: 80, background: '#ef4444', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 25px -5px rgba(239,68,68,0.5)' }}>
                <ShieldCheck size={40} color="white" />
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#ef4444', marginBottom: 8 }}>Transaction BLOCKED</div>
                <div style={{ fontSize: 15, color: '#94a3b8', lineHeight: 1.5 }}>
                  High Anomaly Score (0.87). <br/>Alert escalated to BC Agent on network.
                </div>
              </div>
              <button onClick={() => setStep('transfer')} style={{ background: 'transparent', border: '2px solid #475569', color: 'white', borderRadius: 20, padding: '16px 32px', fontSize: 16, fontWeight: 700, marginTop: 24 }}>
                Back
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
