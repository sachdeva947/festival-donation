import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../components/AuthContext'
import { generateReceiptPDF } from '../lib/pdfReceipt'

const C = {
  crimson: '#8B0000', gold: '#C8960C', light: '#FFF8EB',
  border: '#e8d5b0', text: '#2c1a00', muted: '#888', white: '#fff'
}

const S = {
  page: { minHeight: '100vh', background: C.light, fontFamily: "'Segoe UI', sans-serif" },
  header: {
    background: C.crimson, color: C.white, padding: '14px 16px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between'
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
  headerTitle: { fontSize: '16px', fontWeight: 700 },
  headerSub: { fontSize: '11px', opacity: 0.8 },
  logoutBtn: {
    background: 'rgba(255,255,255,0.2)', color: C.white, border: 'none',
    padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer'
  },
  festSelect: { padding: '12px 16px', background: '#fff3e0', borderBottom: `2px solid ${C.gold}` },
  festLabel: { fontSize: '12px', color: C.muted, marginBottom: '4px' },
  select: {
    width: '100%', padding: '10px', border: `2px solid ${C.gold}`, borderRadius: '8px',
    fontSize: '14px', background: C.white, color: C.text, outline: 'none'
  },
  body: { padding: '16px' },
  card: {
    background: C.white, borderRadius: '12px', padding: '20px',
    boxShadow: '0 2px 12px rgba(139,0,0,0.08)', marginBottom: '16px',
    border: `1px solid ${C.border}`
  },
  cardTitle: { fontSize: '15px', fontWeight: 700, color: C.crimson, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' },
  row: { marginBottom: '14px' },
  label: { display: 'block', fontSize: '12px', fontWeight: 600, color: '#555', marginBottom: '5px' },
  input: {
    width: '100%', padding: '11px 12px', border: `1.5px solid ${C.border}`,
    borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box', background: C.white
  },
  modeGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' },
  modeBtn: (active) => ({
    padding: '10px', border: `2px solid ${active ? C.crimson : C.border}`,
    borderRadius: '8px', background: active ? '#fff0f0' : C.white,
    color: active ? C.crimson : '#666', fontWeight: active ? 700 : 400,
    cursor: 'pointer', fontSize: '13px', textAlign: 'center'
  }),
  submitBtn: {
    width: '100%', padding: '15px', background: C.crimson, color: C.white,
    border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 700,
    cursor: 'pointer', marginTop: '8px'
  },
  statsRow: { display: 'flex', gap: '10px', marginBottom: '16px' },
  statBox: {
    flex: 1, background: C.white, borderRadius: '10px', padding: '14px',
    border: `1px solid ${C.border}`, textAlign: 'center'
  },
  statNum: { fontSize: '22px', fontWeight: 800, color: C.crimson },
  statLabel: { fontSize: '11px', color: C.muted, marginTop: '2px' },
  histItem: {
    padding: '12px', border: `1px solid ${C.border}`, borderRadius: '8px',
    marginBottom: '8px', background: '#fffdf8'
  },
  histTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' },
  histName: { fontWeight: 600, fontSize: '14px', color: C.text },
  histAmt: { fontWeight: 800, fontSize: '15px', color: C.crimson },
  histMeta: { fontSize: '11px', color: C.muted },
  pdfBtn: {
    background: C.gold, color: C.white, border: 'none', padding: '6px 10px',
    borderRadius: '6px', fontSize: '11px', cursor: 'pointer', marginTop: '6px', fontWeight: 600
  },
  waBtn: {
    background: '#25D366', color: C.white, border: 'none', padding: '6px 10px',
    borderRadius: '6px', fontSize: '11px', cursor: 'pointer', marginTop: '6px', marginLeft: '6px', fontWeight: 600
  },
  error: { background: '#fff0f0', color: '#c00', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' },
  success: { background: '#f0fff4', color: '#007700', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' },
}

const PAYMENT_MODES = ['Cash', 'UPI', 'Cheque', 'Online Transfer']

export default function VolunteerDashboard() {
  const { volunteer, signOut } = useAuth()
  const [festivals, setFestivals] = useState([])
  const [selectedFest, setSelectedFest] = useState('')
  const [myDonations, setMyDonations] = useState([])
  const [form, setForm] = useState({ donor_name: '', donor_phone: '', donor_address: '', amount: '', payment_mode: 'Cash', cheque_no: '', upi_ref: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [lastDonation, setLastDonation] = useState(null)

  useEffect(() => { loadFestivals() }, [])
  useEffect(() => { if (selectedFest) loadMyDonations() }, [selectedFest])

  async function loadFestivals() {
    const { data } = await supabase.from('festivals').select('*').eq('is_active', true).order('created_at', { ascending: false })
    setFestivals(data || [])
    if (data?.length > 0) setSelectedFest(data[0].id)
  }

  async function loadMyDonations() {
    const { data } = await supabase
      .from('donations')
      .select('*')
      .eq('festival_id', selectedFest)
      .eq('volunteer_id', volunteer.id)
      .order('created_at', { ascending: false })
      .limit(20)
    setMyDonations(data || [])
  }

  function resetForm() {
    setForm({ donor_name: '', donor_phone: '', donor_address: '', amount: '', payment_mode: 'Cash', cheque_no: '', upi_ref: '', notes: '' })
  }

  async function handleSubmit() {
    setError(''); setSuccess('')
    if (!selectedFest) return setError('Please select a festival')
    if (!form.donor_name.trim()) return setError('Donor name required')
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) return setError('Valid amount required')

    setSubmitting(true)
    // Generate receipt no on client side (simple)
    const fest = festivals.find(f => f.id === selectedFest)
    const prefix = fest?.name?.substring(0, 3).toUpperCase() || 'FDT'
    const timestamp = Date.now().toString().slice(-6)
    const receipt_no = `${prefix}-${new Date().getFullYear()}-${timestamp}`

    const payload = {
      festival_id: selectedFest,
      volunteer_id: volunteer.id,
      receipt_no,
      donor_name: form.donor_name.trim(),
      donor_phone: form.donor_phone.trim() || null,
      donor_address: form.donor_address.trim() || null,
      amount: Number(form.amount),
      payment_mode: form.payment_mode,
      cheque_no: form.payment_mode === 'Cheque' ? form.cheque_no.trim() : null,
      upi_ref: form.payment_mode === 'UPI' ? form.upi_ref.trim() : null,
      notes: form.notes.trim() || null,
    }

    const { data, error: err } = await supabase.from('donations').insert([payload]).select().single()
    setSubmitting(false)

    if (err) return setError(err.message)

    setLastDonation(data)
    setSuccess(`✅ Receipt ${receipt_no} generated successfully!`)
    resetForm()
    loadMyDonations()
  }

  function downloadPDF(donation) {
    const fest = festivals.find(f => f.id === donation.festival_id)
    const doc = generateReceiptPDF(donation, fest, volunteer.name)
    doc.save(`Receipt-${donation.receipt_no}.pdf`)
  }

  function shareWhatsApp(donation) {
    const fest = festivals.find(f => f.id === donation.festival_id)
    const doc = generateReceiptPDF(donation, fest, volunteer.name)
    const pdfBlob = doc.output('blob')
    const file = new File([pdfBlob], `Receipt-${donation.receipt_no}.pdf`, { type: 'application/pdf' })

    if (navigator.share && navigator.canShare({ files: [file] })) {
      navigator.share({
        title: `Donation Receipt - ${donation.receipt_no}`,
        text: `Dear ${donation.donor_name}, thank you for your donation of Rs. ${donation.amount} to The Delhi Ramlila Club. Please find your receipt attached. 🙏`,
        files: [file]
      }).catch(() => {})
    } else {
      // Fallback: open WhatsApp with text + download PDF
      doc.save(`Receipt-${donation.receipt_no}.pdf`)
      const msg = encodeURIComponent(`Dear ${donation.donor_name}, thank you for your donation of Rs. ${donation.amount} to The Delhi Ramlila Club. Receipt No: ${donation.receipt_no}. 🙏`)
      window.open(`https://wa.me/?text=${msg}`, '_blank')
    }
  }

  const totalAmt = myDonations.reduce((s, d) => s + Number(d.amount), 0)

  const currentFest = festivals.find(f => f.id === selectedFest)

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          <span style={{ fontSize: '24px' }}>🪔</span>
          <div>
            <div style={S.headerTitle}>Donation Entry</div>
            <div style={S.headerSub}>{volunteer?.name}</div>
          </div>
        </div>
        <button style={S.logoutBtn} onClick={signOut}>Logout</button>
      </div>

      {/* Festival selector */}
      <div style={S.festSelect}>
        <div style={S.festLabel}>SELECT FESTIVAL</div>
        <select style={S.select} value={selectedFest} onChange={e => setSelectedFest(e.target.value)}>
          {festivals.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>

      <div style={S.body}>
        {/* My stats */}
        <div style={S.statsRow}>
          <div style={S.statBox}>
            <div style={S.statNum}>{myDonations.length}</div>
            <div style={S.statLabel}>My Receipts</div>
          </div>
          <div style={S.statBox}>
            <div style={S.statNum}>₹{totalAmt.toLocaleString('en-IN')}</div>
            <div style={S.statLabel}>My Collection</div>
          </div>
        </div>

        {/* Last donation quick actions */}
        {lastDonation && (
          <div style={{ ...S.card, borderLeft: `4px solid #25D366` }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#007700', marginBottom: '8px' }}>
              ✅ Last Receipt: {lastDonation.receipt_no}
            </div>
            <div style={{ fontSize: '13px', color: C.text }}>{lastDonation.donor_name} — ₹{Number(lastDonation.amount).toLocaleString('en-IN')}</div>
            <div style={{ marginTop: '8px' }}>
              <button style={S.pdfBtn} onClick={() => downloadPDF(lastDonation)}>⬇️ Download PDF</button>
              <button style={S.waBtn} onClick={() => shareWhatsApp(lastDonation)}>📤 Share WhatsApp</button>
            </div>
          </div>
        )}

        {/* Donation form */}
        <div style={S.card}>
          <div style={S.cardTitle}>➕ New Donation Entry</div>

          {error && <div style={S.error}>{error}</div>}
          {success && <div style={S.success}>{success}</div>}

          <div style={S.row}>
            <label style={S.label}>Donor Name *</label>
            <input style={S.input} placeholder="Full Name" value={form.donor_name} onChange={e => setForm({ ...form, donor_name: e.target.value })} />
          </div>
          <div style={S.row}>
            <label style={S.label}>Phone</label>
            <input style={S.input} type="tel" placeholder="10-digit mobile" value={form.donor_phone} onChange={e => setForm({ ...form, donor_phone: e.target.value })} />
          </div>
          <div style={S.row}>
            <label style={S.label}>Address</label>
            <input style={S.input} placeholder="House/Street/Locality" value={form.donor_address} onChange={e => setForm({ ...form, donor_address: e.target.value })} />
          </div>
          <div style={S.row}>
            <label style={S.label}>Amount (Rs.) *</label>
            <input style={S.input} type="number" placeholder="0" min="1" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div style={S.row}>
            <label style={S.label}>Payment Mode *</label>
            <div style={S.modeGrid}>
              {PAYMENT_MODES.map(m => (
                <button key={m} style={S.modeBtn(form.payment_mode === m)} onClick={() => setForm({ ...form, payment_mode: m })}>
                  {m === 'Cash' ? '💵' : m === 'UPI' ? '📱' : m === 'Cheque' ? '🏦' : '💻'} {m}
                </button>
              ))}
            </div>
          </div>
          {form.payment_mode === 'Cheque' && (
            <div style={S.row}>
              <label style={S.label}>Cheque No</label>
              <input style={S.input} placeholder="Cheque number" value={form.cheque_no} onChange={e => setForm({ ...form, cheque_no: e.target.value })} />
            </div>
          )}
          {form.payment_mode === 'UPI' && (
            <div style={S.row}>
              <label style={S.label}>UPI Reference</label>
              <input style={S.input} placeholder="UPI transaction ID" value={form.upi_ref} onChange={e => setForm({ ...form, upi_ref: e.target.value })} />
            </div>
          )}
          <div style={S.row}>
            <label style={S.label}>Notes (optional)</label>
            <input style={S.input} placeholder="Any remarks" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>

          <button style={S.submitBtn} onClick={handleSubmit} disabled={submitting}>
            {submitting ? '⏳ Saving...' : '🙏 Save & Generate Receipt'}
          </button>
        </div>

        {/* My recent donations */}
        {myDonations.length > 0 && (
          <div style={S.card}>
            <div style={S.cardTitle}>📋 My Recent Entries</div>
            {myDonations.slice(0, 10).map(d => (
              <div key={d.id} style={S.histItem}>
                <div style={S.histTop}>
                  <div style={S.histName}>{d.donor_name}</div>
                  <div style={S.histAmt}>₹{Number(d.amount).toLocaleString('en-IN')}</div>
                </div>
                <div style={S.histMeta}>
                  #{d.receipt_no} · {d.payment_mode} · {new Date(d.created_at).toLocaleDateString('en-IN')}
                </div>
                <div>
                  <button style={S.pdfBtn} onClick={() => downloadPDF(d)}>⬇️ PDF</button>
                  <button style={S.waBtn} onClick={() => shareWhatsApp(d)}>📤 WhatsApp</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
