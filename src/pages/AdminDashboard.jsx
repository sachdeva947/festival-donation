import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../components/AuthContext'
import { generateReceiptPDF } from '../lib/pdfReceipt'

const C = { crimson: '#8B0000', gold: '#C8960C', light: '#FFF8EB', border: '#e8d5b0', text: '#2c1a00', muted: '#888', white: '#fff' }

const S = {
  page: { minHeight: '100vh', background: C.light, fontFamily: "'Segoe UI', sans-serif" },
  header: { background: C.crimson, color: C.white, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: '16px', fontWeight: 700 },
  headerSub: { fontSize: '11px', opacity: 0.8 },
  logoutBtn: { background: 'rgba(255,255,255,0.2)', color: C.white, border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' },
  tabs: { display: 'flex', background: '#6B0000', overflowX: 'auto' },
  tab: (active) => ({ padding: '12px 18px', color: active ? C.gold : 'rgba(255,255,255,0.7)', fontWeight: active ? 700 : 400, fontSize: '13px', cursor: 'pointer', borderBottom: active ? `3px solid ${C.gold}` : '3px solid transparent', whiteSpace: 'nowrap', background: 'none', border: 'none', borderBottom: active ? `3px solid ${C.gold}` : '3px solid transparent' }),
  body: { padding: '16px' },
  card: { background: C.white, borderRadius: '12px', padding: '18px', boxShadow: '0 2px 12px rgba(139,0,0,0.08)', marginBottom: '16px', border: `1px solid ${C.border}` },
  cardTitle: { fontSize: '15px', fontWeight: 700, color: C.crimson, marginBottom: '14px' },
  statsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' },
  statBox: { background: C.white, borderRadius: '10px', padding: '16px', border: `1px solid ${C.border}`, textAlign: 'center' },
  statNum: { fontSize: '24px', fontWeight: 800, color: C.crimson },
  statLabel: { fontSize: '11px', color: C.muted, marginTop: '2px' },
  input: { width: '100%', padding: '11px 12px', border: `1.5px solid ${C.border}`, borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' },
  row: { marginBottom: '12px' },
  label: { display: 'block', fontSize: '12px', fontWeight: 600, color: '#555', marginBottom: '5px' },
  btn: (color) => ({ padding: '11px 16px', background: color || C.crimson, color: C.white, border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }),
  fullBtn: (color) => ({ width: '100%', padding: '13px', background: color || C.crimson, color: C.white, border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 700, cursor: 'pointer', marginTop: '8px' }),
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' },
  th: { background: '#fdf0d5', padding: '10px 8px', textAlign: 'left', fontWeight: 700, color: C.text, borderBottom: `2px solid ${C.gold}` },
  td: { padding: '10px 8px', borderBottom: `1px solid ${C.border}`, verticalAlign: 'middle' },
  badge: (m) => ({ display: 'inline-block', padding: '2px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 700, background: m === 'Cash' ? '#e8f5e9' : m === 'UPI' ? '#e3f2fd' : m === 'Cheque' ? '#fff3e0' : '#f3e5f5', color: m === 'Cash' ? '#2e7d32' : m === 'UPI' ? '#1565c0' : m === 'Cheque' ? '#e65100' : '#6a1b9a' }),
  festItem: { padding: '12px', border: `1px solid ${C.border}`, borderRadius: '8px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  toggleBtn: (active) => ({ padding: '5px 10px', background: active ? '#e8f5e9' : '#ffebee', color: active ? '#2e7d32' : '#c62828', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }),
  volItem: { padding: '12px', border: `1px solid ${C.border}`, borderRadius: '8px', marginBottom: '8px' },
  pdfBtn: { background: C.gold, color: C.white, border: 'none', padding: '4px 8px', borderRadius: '5px', fontSize: '10px', cursor: 'pointer', fontWeight: 600 },
  waBtn: { background: '#25D366', color: C.white, border: 'none', padding: '4px 8px', borderRadius: '5px', fontSize: '10px', cursor: 'pointer', fontWeight: 600, marginLeft: '4px' },
  error: { background: '#fff0f0', color: '#c00', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' },
  success: { background: '#f0fff4', color: '#007700', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' },
  select: { width: '100%', padding: '11px 12px', border: `1.5px solid ${C.border}`, borderRadius: '8px', fontSize: '14px', outline: 'none', boxSizing: 'border-box' },
}

const TABS = ['📊 Overview', '💰 Donations', '🎪 Festivals', '👥 Volunteers']

export default function AdminDashboard() {
  const { volunteer, signOut } = useAuth()
  const [tab, setTab] = useState(0)
  const [festivals, setFestivals] = useState([])
  const [selectedFest, setSelectedFest] = useState('')
  const [donations, setDonations] = useState([])
  const [volunteers, setVolunteers] = useState([])
  const [stats, setStats] = useState({ total: 0, count: 0, byMode: {}, byVol: [] })
  const [msg, setMsg] = useState({ type: '', text: '' })

  // Festival form
  const [festForm, setFestForm] = useState({ name: '', year: new Date().getFullYear(), description: '', start_date: '', end_date: '' })

  // Volunteer form
  const [volForm, setVolForm] = useState({ name: '', phone: '', email: '', password: '', role: 'volunteer' })

  useEffect(() => { loadAll() }, [])
  useEffect(() => { if (selectedFest) loadDonations() }, [selectedFest])

  async function loadAll() {
    const [{ data: fests }, { data: vols }] = await Promise.all([
      supabase.from('festivals').select('*').order('created_at', { ascending: false }),
      supabase.from('volunteers').select('*').order('name')
    ])
    setFestivals(fests || [])
    setVolunteers(vols || [])
    if (fests?.length > 0) {
      setSelectedFest(fests[0].id)
    }
  }

  async function loadDonations() {
    const { data } = await supabase
      .from('donations')
      .select('*, volunteers(name)')
      .eq('festival_id', selectedFest)
      .order('created_at', { ascending: false })
    const list = data || []
    setDonations(list)

    // Compute stats
    const total = list.reduce((s, d) => s + Number(d.amount), 0)
    const byMode = {}
    const byVol = {}
    list.forEach(d => {
      byMode[d.payment_mode] = (byMode[d.payment_mode] || 0) + Number(d.amount)
      const vn = d.volunteers?.name || 'Unknown'
      if (!byVol[vn]) byVol[vn] = { count: 0, amount: 0 }
      byVol[vn].count++
      byVol[vn].amount += Number(d.amount)
    })
    setStats({ total, count: list.length, byMode, byVol: Object.entries(byVol).sort((a, b) => b[1].amount - a[1].amount) })
  }

  async function createFestival() {
    if (!festForm.name.trim()) return setMsg({ type: 'error', text: 'Festival name required' })
    const { error } = await supabase.from('festivals').insert([{ ...festForm, year: Number(festForm.year) }])
    if (error) return setMsg({ type: 'error', text: error.message })
    setMsg({ type: 'success', text: '✅ Festival created!' })
    setFestForm({ name: '', year: new Date().getFullYear(), description: '', start_date: '', end_date: '' })
    loadAll()
  }

  async function toggleFestival(id, current) {
    await supabase.from('festivals').update({ is_active: !current }).eq('id', id)
    loadAll()
  }

  async function createVolunteer() {
    if (!volForm.name.trim() || !volForm.email.trim() || !volForm.password.trim()) return setMsg({ type: 'error', text: 'Name, email, password required' })
    // Create auth user via supabase admin (using signUp - will need email confirmation disabled)
    const { data: authData, error: authErr } = await supabase.auth.admin?.createUser({
      email: volForm.email,
      password: volForm.password,
      email_confirm: true
    }) || {}

    // Fallback: signUp (user gets email confirmation)
    if (!authData) {
      const { data: su, error: suErr } = await supabase.auth.signUp({ email: volForm.email, password: volForm.password })
      if (suErr) return setMsg({ type: 'error', text: suErr.message })
      // Insert volunteer record
      const { error: vErr } = await supabase.from('volunteers').insert([{
        auth_user_id: su.user.id,
        name: volForm.name.trim(),
        phone: volForm.phone.trim() || null,
        role: volForm.role
      }])
      if (vErr) return setMsg({ type: 'error', text: vErr.message })
    } else {
      const { error: vErr } = await supabase.from('volunteers').insert([{
        auth_user_id: authData.user.id,
        name: volForm.name.trim(),
        phone: volForm.phone.trim() || null,
        role: volForm.role
      }])
      if (vErr) return setMsg({ type: 'error', text: vErr.message })
    }
    setMsg({ type: 'success', text: `✅ Volunteer ${volForm.name} created! They will get a confirmation email.` })
    setVolForm({ name: '', phone: '', email: '', password: '', role: 'volunteer' })
    loadAll()
  }

  function downloadPDF(donation) {
    const fest = festivals.find(f => f.id === donation.festival_id)
    const doc = generateReceiptPDF(donation, fest, donation.volunteers?.name)
    doc.save(`Receipt-${donation.receipt_no}.pdf`)
  }

  function shareWhatsApp(donation) {
    const fest = festivals.find(f => f.id === donation.festival_id)
    const doc = generateReceiptPDF(donation, fest, donation.volunteers?.name)
    const pdfBlob = doc.output('blob')
    const file = new File([pdfBlob], `Receipt-${donation.receipt_no}.pdf`, { type: 'application/pdf' })
    if (navigator.share && navigator.canShare({ files: [file] })) {
      navigator.share({ title: `Receipt ${donation.receipt_no}`, files: [file] }).catch(() => {})
    } else {
      doc.save(`Receipt-${donation.receipt_no}.pdf`)
    }
  }

  const festObj = festivals.find(f => f.id === selectedFest)

  return (
    <div style={S.page}>
      <div style={S.header}>
        <div>
          <div style={S.headerTitle}>🪔 Admin — {volunteer?.name}</div>
          <div style={S.headerSub}>The Delhi Ramlila Club</div>
        </div>
        <button style={S.logoutBtn} onClick={signOut}>Logout</button>
      </div>

      {/* Tabs */}
      <div style={S.tabs}>
        {TABS.map((t, i) => (
          <button key={i} style={S.tab(tab === i)} onClick={() => { setTab(i); setMsg({ type: '', text: '' }) }}>{t}</button>
        ))}
      </div>

      <div style={S.body}>
        {msg.text && <div style={msg.type === 'error' ? S.error : S.success}>{msg.text}</div>}

        {/* Festival selector (shown on overview + donations) */}
        {(tab === 0 || tab === 1) && (
          <div style={{ marginBottom: '14px' }}>
            <label style={S.label}>Festival</label>
            <select style={S.select} value={selectedFest} onChange={e => setSelectedFest(e.target.value)}>
              {festivals.map(f => <option key={f.id} value={f.id}>{f.name} {f.is_active ? '🟢' : '🔴'}</option>)}
            </select>
          </div>
        )}

        {/* TAB 0: OVERVIEW */}
        {tab === 0 && (
          <>
            <div style={S.statsGrid}>
              <div style={S.statBox}>
                <div style={S.statNum}>₹{stats.total.toLocaleString('en-IN')}</div>
                <div style={S.statLabel}>Total Collected</div>
              </div>
              <div style={S.statBox}>
                <div style={S.statNum}>{stats.count}</div>
                <div style={S.statLabel}>Total Donations</div>
              </div>
            </div>

            {/* By Payment Mode */}
            <div style={S.card}>
              <div style={S.cardTitle}>💳 By Payment Mode</div>
              {Object.entries(stats.byMode).map(([mode, amt]) => (
                <div key={mode} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
                  <span style={S.badge(mode)}>{mode}</span>
                  <span style={{ fontWeight: 700, color: C.crimson }}>₹{amt.toLocaleString('en-IN')}</span>
                </div>
              ))}
              {Object.keys(stats.byMode).length === 0 && <div style={{ color: C.muted, fontSize: '13px' }}>No donations yet</div>}
            </div>

            {/* By Volunteer */}
            <div style={S.card}>
              <div style={S.cardTitle}>👥 Volunteer Performance</div>
              {stats.byVol.map(([name, data]) => (
                <div key={name} style={{ padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 600, color: C.text }}>{name}</span>
                    <span style={{ fontWeight: 800, color: C.crimson }}>₹{data.amount.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ fontSize: '11px', color: C.muted }}>{data.count} donation{data.count !== 1 ? 's' : ''}</div>
                </div>
              ))}
              {stats.byVol.length === 0 && <div style={{ color: C.muted, fontSize: '13px' }}>No donations yet</div>}
            </div>
          </>
        )}

        {/* TAB 1: ALL DONATIONS */}
        {tab === 1 && (
          <div style={S.card}>
            <div style={S.cardTitle}>💰 All Donations — {festObj?.name}</div>
            {donations.length === 0 && <div style={{ color: C.muted, fontSize: '13px' }}>No donations yet</div>}
            {donations.map(d => (
              <div key={d.id} style={{ padding: '12px 0', borderBottom: `1px solid ${C.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: C.text }}>{d.donor_name}</div>
                    <div style={{ fontSize: '11px', color: C.muted }}>
                      #{d.receipt_no} · {d.volunteers?.name || '-'} · {new Date(d.created_at).toLocaleDateString('en-IN')}
                    </div>
                    <div style={{ marginTop: '3px' }}>
                      <span style={S.badge(d.payment_mode)}>{d.payment_mode}</span>
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '15px', color: C.crimson, marginLeft: '10px' }}>
                    ₹{Number(d.amount).toLocaleString('en-IN')}
                  </div>
                </div>
                <div style={{ marginTop: '6px' }}>
                  <button style={S.pdfBtn} onClick={() => downloadPDF(d)}>⬇️ PDF</button>
                  <button style={S.waBtn} onClick={() => shareWhatsApp(d)}>📤 WhatsApp</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: FESTIVALS */}
        {tab === 2 && (
          <>
            <div style={S.card}>
              <div style={S.cardTitle}>➕ Create New Festival</div>
              <div style={S.row}>
                <label style={S.label}>Festival Name *</label>
                <input style={S.input} placeholder="e.g. Ramlila 2027" value={festForm.name} onChange={e => setFestForm({ ...festForm, name: e.target.value })} />
              </div>
              <div style={S.row}>
                <label style={S.label}>Year</label>
                <input style={S.input} type="number" value={festForm.year} onChange={e => setFestForm({ ...festForm, year: e.target.value })} />
              </div>
              <div style={S.row}>
                <label style={S.label}>Description</label>
                <input style={S.input} placeholder="Brief description" value={festForm.description} onChange={e => setFestForm({ ...festForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label style={S.label}>Start Date</label>
                  <input style={S.input} type="date" value={festForm.start_date} onChange={e => setFestForm({ ...festForm, start_date: e.target.value })} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={S.label}>End Date</label>
                  <input style={S.input} type="date" value={festForm.end_date} onChange={e => setFestForm({ ...festForm, end_date: e.target.value })} />
                </div>
              </div>
              <button style={S.fullBtn()} onClick={createFestival}>🎪 Create Festival</button>
            </div>

            <div style={S.card}>
              <div style={S.cardTitle}>All Festivals</div>
              {festivals.map(f => (
                <div key={f.id} style={S.festItem}>
                  <div>
                    <div style={{ fontWeight: 700, color: C.text }}>{f.name}</div>
                    <div style={{ fontSize: '11px', color: C.muted }}>{f.description || ''} {f.start_date ? `· ${f.start_date}` : ''}</div>
                  </div>
                  <button style={S.toggleBtn(f.is_active)} onClick={() => toggleFestival(f.id, f.is_active)}>
                    {f.is_active ? '🟢 Active' : '🔴 Inactive'}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* TAB 3: VOLUNTEERS */}
        {tab === 3 && (
          <>
            <div style={S.card}>
              <div style={S.cardTitle}>➕ Add Volunteer</div>
              <div style={S.row}>
                <label style={S.label}>Full Name *</label>
                <input style={S.input} placeholder="Volunteer name" value={volForm.name} onChange={e => setVolForm({ ...volForm, name: e.target.value })} />
              </div>
              <div style={S.row}>
                <label style={S.label}>Phone</label>
                <input style={S.input} type="tel" placeholder="Mobile number" value={volForm.phone} onChange={e => setVolForm({ ...volForm, phone: e.target.value })} />
              </div>
              <div style={S.row}>
                <label style={S.label}>Email *</label>
                <input style={S.input} type="email" placeholder="Login email" value={volForm.email} onChange={e => setVolForm({ ...volForm, email: e.target.value })} />
              </div>
              <div style={S.row}>
                <label style={S.label}>Password *</label>
                <input style={S.input} type="password" placeholder="Set login password" value={volForm.password} onChange={e => setVolForm({ ...volForm, password: e.target.value })} />
              </div>
              <div style={S.row}>
                <label style={S.label}>Role</label>
                <select style={S.select} value={volForm.role} onChange={e => setVolForm({ ...volForm, role: e.target.value })}>
                  <option value="volunteer">Volunteer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button style={S.fullBtn()} onClick={createVolunteer}>👤 Add Volunteer</button>
              <div style={{ fontSize: '11px', color: C.muted, marginTop: '8px' }}>
                ⚠️ Volunteer will receive a confirmation email. Disable email confirmation in Supabase Auth settings for instant access.
              </div>
            </div>

            <div style={S.card}>
              <div style={S.cardTitle}>All Volunteers ({volunteers.length})</div>
              {volunteers.map(v => (
                <div key={v.id} style={S.volItem}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: C.text }}>{v.name}</div>
                      <div style={{ fontSize: '11px', color: C.muted }}>{v.phone || ''}</div>
                    </div>
                    <span style={{ padding: '3px 10px', borderRadius: '10px', fontSize: '11px', fontWeight: 700, background: v.role === 'admin' ? '#fff3e0' : '#e8f5e9', color: v.role === 'admin' ? '#e65100' : '#2e7d32' }}>
                      {v.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
