import { useState, useRef, useEffect } from 'react'
import { Mic, Send, ShieldCheck, X, Activity, User, Phone, CheckCircle2, QrCode, Building, Wallet, ChevronLeft, Lock } from 'lucide-react'
import { scoreTransaction } from '../services/api.js'

function dispatchPhoneTransaction(amount, payee, risk, anomaly_score, blocked) {
  const event = new CustomEvent('phone_tx_event', { detail: { amount, payee, risk, anomaly_score, blocked } })
  window.dispatchEvent(event)
}

export default function PhoneSimulator({ onClose }) {
  const [step, setStep] = useState('home') // home, number_entry, amount, auth, verifying, sending, success, failed
  const [amount, setAmount] = useState('')
  const [phoneInput, setPhoneInput] = useState('')
  const [payee, setPayee] = useState('grocery_store@okaxis')
  const [isNewPayee, setIsNewPayee] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [pin, setPin] = useState('')
  const [txResult, setTxResult] = useState(null)

  // Voice biometric stub
  useEffect(() => {
    if (step === 'verifying') {
      const t = setInterval(() => setAudioLevel(Math.random() * 100), 100)
      setTimeout(() => {
        clearInterval(t)
        setStep('sending')
      }, 2500)
      return () => clearInterval(t)
    }
  }, [step])

  useEffect(() => {
    if (step === 'sending') {
      const processTx = async () => {
        try {
          // Add realism: big amounts / unknown payees cause higher risk
          const txData = {
            amount: parseInt(amount || '0'),
            payee_upi: payee,
            is_new_payee: isNewPayee
          }
          const result = await scoreTransaction(txData)
          setTxResult(result)
          
          dispatchPhoneTransaction(
            txData.amount, 
            txData.payee_upi, 
            result.risk_level, 
            result.anomaly_score, 
            result.block_transaction
          )
          
          setTimeout(() => {
            if (result.risk_level === 'CRITICAL') {
              setStep('failed')
            } else if (result.risk_level === 'HIGH' || result.risk_level === 'MEDIUM') {
              setStep('waiting_admin')
            } else {
              setStep('success')
            }
          }, 1500)
        } catch (e) {
          console.error("Scoring failed in phone simulator", e)
          setStep('failed')
        }
      }
      processTx()
    }
  }, [step])

  useEffect(() => {
    const handleAdminApprove = () => {
      if (step === 'waiting_admin') setStep('success')
    }
    const handleAdminBlock = () => {
      if (step === 'waiting_admin') setStep('failed')
    }
    window.addEventListener('admin_approve', handleAdminApprove)
    window.addEventListener('admin_block', handleAdminBlock)
    return () => {
      window.removeEventListener('admin_approve', handleAdminApprove)
      window.removeEventListener('admin_block', handleAdminBlock)
    }
  }, [step])

  const handleBackspace = () => {
    if (step === 'amount') setAmount(prev => prev.slice(0, -1))
    else if (step === 'auth') setPin(prev => prev.slice(0, -1))
    else if (step === 'number_entry') setPhoneInput(prev => prev.slice(0, -1))
  }

  const selectPayee = (upi, isNew) => {
    setPayee(upi)
    setIsNewPayee(isNew)
    setAmount('')
    setPhoneInput('')
    setStep('amount')
  }

  const handleNumClick = (num) => {
    if (step === 'number_entry') {
      if (phoneInput.length < 10) setPhoneInput(prev => prev + num)
    } else if (step === 'amount') {
      if (amount.length < 6) setAmount(prev => prev + num)
    } else if (step === 'auth') {
      if (pin.length < 4) setPin(prev => prev + num)
      if (pin.length === 3) {
        setTimeout(() => setStep('verifying'), 300)
      }
    }
  }

  const [pos, setPos] = useState({ x: 0, y: 0 })
  const isDragging = useRef(false)
  const dragStartPos = useRef({ x: 0, y: 0 })

  const handlePointerDown = (e) => {
    isDragging.current = true
    dragStartPos.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
    e.target.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e) => {
    if (isDragging.current) {
      setPos({ x: e.clientX - dragStartPos.current.x, y: e.clientY - dragStartPos.current.y })
    }
  }

  const handlePointerUp = (e) => {
    isDragging.current = false
    try { e.target.releasePointerCapture(e.pointerId) } catch (err) {}
  }

  return (
    <div style={{
      position: 'fixed', right: 20, bottom: 20, width: 320, height: 'min(720px, 85vh)', zIndex: 9999,
      background: '#f8fafc', borderRadius: 32, border: '6px solid #1e293b',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(255,255,255,0.1)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'sans-serif',
      boxSizing: 'border-box', color: '#0f172a',
      transform: `translate(${pos.x}px, ${pos.y}px)`,
      transition: isDragging.current ? 'none' : 'transform 0.1s ease-out',
    }}>
      {/* Top bar (notch) */}
      <div 
        onPointerDown={handlePointerDown} 
        onPointerMove={handlePointerMove} 
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ 
          background: step === 'auth' || step === 'verifying' ? '#1e40af' : '#ffffff', 
          height: 28, display: 'flex', justifyContent: 'space-between', padding: '0 20px', 
          alignItems: 'center', fontSize: 12, fontWeight: 600, 
          color: step === 'auth' || step === 'verifying' ? 'white' : '#64748b', 
          transition: 'background 0.3s', cursor: 'grab', userSelect: 'none', touchAction: 'none'
        }}
      >
        <span>14:25</span>
        <div style={{ width: 100, height: 24, background: 'black', borderRadius: '0 0 12px 12px', marginTop: -10 }} />
        <span>📶 🔋</span>
      </div>

      <button onClick={onClose} onPointerDown={(e)=>e.stopPropagation()} style={{ position: 'absolute', top: 40, right: 16, background: 'rgba(0,0,0,0.1)', border: 'none', borderRadius: '50%', padding: 4, cursor: 'pointer', zIndex: 10, color: step === 'auth' || step === 'verifying' ? 'white' : '#0f172a' }}>
        <X size={18} />
      </button>

      {/* --- STEP: HOME (UPI DASHBOARD) --- */}
      {step === 'home' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
          <div style={{ background: '#1e40af', padding: '24px 20px 40px', color: 'white', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <div style={{ width: 40, height: 40, background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e40af', fontWeight: 800 }}>R</div>
              <div>
                <div style={{ fontSize: 13, opacity: 0.9 }}>Welcome back,</div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>Ramesh Kumar</div>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 48, height: 48, background: 'rgba(255,255,255,0.2)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><QrCode size={24} /></div>
                <span style={{ fontSize: 11, textAlign: 'center' }}>Scan QR</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={() => { setPhoneInput(''); setStep('number_entry') }}>
                <div style={{ width: 48, height: 48, background: 'rgba(255,255,255,0.2)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Phone size={24} /></div>
                <span style={{ fontSize: 11, textAlign: 'center' }}>Pay Contacts</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={() => { setPhoneInput(''); setStep('number_entry') }}>
                <div style={{ width: 48, height: 48, background: 'rgba(255,255,255,0.2)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Building size={24} /></div>
                <span style={{ fontSize: 11, textAlign: 'center' }}>Bank Txn</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 48, height: 48, background: 'rgba(255,255,255,0.2)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Wallet size={24} /></div>
                <span style={{ fontSize: 11, textAlign: 'center' }}>Balance</span>
              </div>
            </div>
          </div>
          
          <div style={{ padding: 20, flex: 1, background: 'white' }}>
            <h4 style={{ margin: '0 0 16px', fontSize: 14, color: '#64748b' }}>Recent & Quick Scan</h4>
            <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 8 }}>
              {[{ n:'Grocery', u:'grocery_store@okaxis', c:'#3b82f6', new: false }, { n:'Mohan', u:'mohan_v@ybl', c:'#10b981', new: false }, { n:'Supplier', u:'supplier1@sbi', c:'#f59e0b', new: false }, { n:'Scammer', u:'unknown_mule@ybl', c:'#ef4444', new: true }].map(p => (
                <div key={p.n} onClick={() => selectPayee(p.u, p.new)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 64, cursor: 'pointer' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: p.c, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700 }}>
                    {p.n[0]}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#334155' }}>{p.n}</div>
                </div>
              ))}
            </div>
            
            <div style={{ marginTop: 24, background: '#f8fafc', padding: 16, borderRadius: 16, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12 }}>
              <ShieldCheck size={28} color="#10b981" />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Gram₹akshak Active</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Your offline payments are protected.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- STEP: ENTER NUMBER --- */}
      {step === 'number_entry' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white' }}>
          <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid #e2e8f0' }}>
            <button onClick={() => setStep('home')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}><ChevronLeft size={24} color="#0f172a" /></button>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Enter Mobile Number or UPI</div>
          </div>
          
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <div style={{ fontSize: 32, letterSpacing: 2, fontWeight: 600, color: phoneInput ? '#0f172a' : '#cbd5e1', minHeight: 40, borderBottom: '2px solid #1e40af', paddingBottom: 8, marginBottom: 10 }}>
              {phoneInput || 'Enter Number'}
            </div>
            <div style={{ fontSize: 13, color: '#64748b' }}>Search any contact or enter UPI ID</div>
          </div>

          <div style={{ padding: '0 20px 30px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
              {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((n, i) => (
                <button key={i} onClick={() => n === '⌫' ? handleBackspace() : n !== '' && handleNumClick(n.toString())} style={{ background: 'none', border: 'none', fontSize: 24, fontWeight: 600, color: n === '' ? 'transparent' : '#0f172a', padding: '16px 0', borderRadius: 12, cursor: n === '' ? 'default' : 'pointer', outline: 'none' }}>
                  {n}
                </button>
              ))}
            </div>
            <button onClick={() => selectPayee(`${phoneInput}@okaxis`, true)} disabled={phoneInput.length < 10} style={{ width: '100%', background: phoneInput.length < 10 ? '#cbd5e1' : '#1e40af', color: 'white', border: 'none', padding: 16, borderRadius: 16, fontSize: 16, fontWeight: 700, cursor: phoneInput.length < 10 ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, transition: 'background 0.3s' }}>
              Verify & Proceed <ChevronLeft size={18} style={{ transform: 'rotate(180deg)' }} />
            </button>
          </div>
        </div>
      )}

      {/* --- STEP: ENTER AMOUNT --- */}
      {step === 'amount' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white' }}>
          <div style={{ padding: '20px 20px 10px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => setStep('home')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}><ChevronLeft size={24} color="#0f172a" /></button>
            <div style={{ width: 40, height: 40, background: '#cbd5e1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: 'white', fontWeight: 700 }}>{payee[0].toUpperCase()}</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{payee.split('@')[0].replace('_', ' ').toUpperCase()}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>{payee}</div>
            </div>
          </div>
          
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <div style={{ fontSize: 48, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', minHeight: 60 }}>
              <span style={{ fontSize: 32, marginRight: 8, color: '#64748b' }}>₹</span>
              {amount || '0'}
            </div>
            {isNewPayee && <div style={{ marginTop: 16, background: '#fffbeb', color: '#b45309', padding: '6px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>New Payee</div>}
          </div>

          <div style={{ padding: '0 20px 30px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
              {[1,2,3,4,5,6,7,8,9,'.',0,'⌫'].map(n => (
                <button key={n} onClick={() => n === '⌫' ? handleBackspace() : handleNumClick(n.toString())} style={{ background: 'none', border: 'none', fontSize: 24, fontWeight: 600, color: '#0f172a', padding: '16px 0', borderRadius: 12, cursor: 'pointer', outline: 'none' }}>
                  {n}
                </button>
              ))}
            </div>
            <button onClick={() => setStep('auth')} disabled={!amount || parseInt(amount) === 0} style={{ width: '100%', background: !amount || parseInt(amount) === 0 ? '#cbd5e1' : '#1e40af', color: 'white', border: 'none', padding: 16, borderRadius: 16, fontSize: 16, fontWeight: 700, cursor: !amount || parseInt(amount) === 0 ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, transition: 'background 0.3s' }}>
              Proceed to Pay <Send size={18} />
            </button>
          </div>
        </div>
      )}

      {/* --- STEP: PIN / AUTH --- */}
      {(step === 'auth' || step === 'verifying') && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1e40af', color: 'white' }}>
          <div style={{ padding: '30px 20px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: 14, opacity: 0.8, marginBottom: 4 }}>Paying</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>{payee}</div>
            <div style={{ fontSize: 36, fontWeight: 800 }}>₹{amount}</div>
          </div>
          
          <div style={{ flex: 1, background: 'white', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: '30px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#0f172a', marginBottom: 24 }}>Enter 4-digit UPI PIN</div>
            <div style={{ display: 'flex', gap: 16, marginBottom: 40 }}>
              {[0,1,2,3].map(i => (
                <div key={i} style={{ width: 16, height: 16, borderRadius: '50%', background: pin.length > i ? '#0f172a' : '#e2e8f0', transition: 'background 0.2s' }} />
              ))}
            </div>

            {step === 'verifying' ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, marginTop: 20 }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 ${audioLevel/4}px rgba(59,130,246,0.2)` }}>
                  <Mic size={36} color="#3b82f6" />
                </div>
                <div style={{ fontSize: 14, color: '#64748b', fontWeight: 500 }}>Optional: Say your Voice PIN</div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px 24px', width: '100%', maxWidth: 260 }}>
                {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((n, i) => (
                  <button key={i} onClick={() => n === '⌫' ? handleBackspace() : n !== '' && handleNumClick(n.toString())} 
                          style={{ background: 'none', border: 'none', fontSize: 24, fontWeight: 600, color: n === '' ? 'transparent' : '#0f172a', padding: '16px 0', borderRadius: 12, cursor: n === '' ? 'default' : 'pointer' }}>
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- STEP: SENDING --- */}
      {step === 'sending' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white', alignItems: 'center', justifyContent: 'center' }}>
          <Activity size={48} color="#3b82f6" className="animate-spin" style={{ marginBottom: 24 }} />
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Processing Payment</div>
          <div style={{ fontSize: 13, color: '#64748b', textAlign: 'center', padding: '0 20px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={16} color="#10b981" /> Running On-Device ML Security Check...
          </div>
        </div>
      )}

      {/* --- STEP: WAITING ADMIN APPROVAL --- */}
      {step === 'waiting_admin' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ position: 'relative', width: 80, height: 80, marginBottom: 24 }}>
            <div style={{ position: 'absolute', inset: 0, border: '4px solid #f59e0b', borderRadius: '50%', borderTopColor: 'transparent', animation: 'spin 1.5s linear infinite' }} />
            <div style={{ position: 'absolute', inset: 4, background: '#fffbeb', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={32} color="#f59e0b" />
            </div>
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 16, textAlign: 'center' }}>Security Review</div>
          
          <div style={{ background: '#f8fafc', padding: '16px 20px', borderRadius: 16, border: '1px solid #e2e8f0', width: '100%' }}>
            <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6, textAlign: 'center' }}>
              Your transaction of <span style={{fontWeight:700, color:'#0f172a'}}>₹{amount}</span> was flagged by Gram₹akshak as unusual.<br/><br/>
              It is currently waiting for Bank Admin approval.
            </div>
          </div>
          <button onClick={() => setStep('home')} style={{ marginTop: 24, padding: '12px 24px', background: 'none', border: '1px solid #e2e8f0', color: '#64748b', borderRadius: 20, fontWeight: 600, cursor: 'pointer' }}>Cancel Payment</button>
        </div>
      )}

      {/* --- STEP: FAILED / BLOCKED --- */}
      {step === 'failed' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: 80, height: 80, background: '#fef2f2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, padding: 8 }}>
            <div style={{ width: '100%', height: '100%', background: '#ef4444', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={36} color="white" />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>Payment Failed</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: '#0f172a', marginBottom: 24 }}>₹{amount}</div>
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', width: '100%', marginBottom: 32 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#ef4444', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={18} /> Gram₹akshak Block
            </div>
            <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
              This transaction was blocked due to high fraud risk (Anomaly Score: {txResult?.anomaly_score?.toFixed(2)}). An agent has been notified.
            </div>
          </div>
          <button onClick={() => { setStep('home'); setAmount(''); setPin(''); }} style={{ width: '100%', background: 'transparent', border: '1px solid #cbd5e1', color: '#0f172a', padding: 16, borderRadius: 16, fontSize: 15, fontWeight: 600, cursor: 'pointer' }}>
            Done
          </button>
        </div>
      )}

      {/* --- STEP: SUCCESS --- */}
      {step === 'success' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'white', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: 80, height: 80, background: '#ecfdf5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, padding: 8 }}>
            <div style={{ width: '100%', height: '100%', background: '#10b981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={40} color="white" />
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>Payment Successful</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: '#0f172a', marginBottom: 24 }}>₹{amount}</div>
          <div style={{ background: '#f8fafc', padding: 12, borderRadius: 12, border: '1px solid #e2e8f0', width: '100%', marginBottom: 32, display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#64748b' }}>To:</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{payee}</span>
          </div>
          <button onClick={() => { setStep('home'); setAmount(''); setPin(''); }} style={{ width: '100%', background: '#1e40af', border: 'none', color: 'white', padding: 16, borderRadius: 16, fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>
            Done
          </button>
        </div>
      )}
    </div>
  )
}
