import { useState } from 'react'
import { useAuth } from '../components/AuthContext'

const S = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #8B0000 0%, #C41E3A 50%, #8B0000 100%)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: "'Segoe UI', sans-serif", padding: '20px'
  },
  card: {
    background: '#fff', borderRadius: '16px', padding: '40px 32px',
    width: '100%', maxWidth: '380px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  },
  logo: { textAlign: 'center', marginBottom: '28px' },
  diya: { fontSize: '48px', display: 'block', marginBottom: '8px' },
  clubName: { color: '#8B0000', fontWeight: 800, fontSize: '18px', lineHeight: 1.2 },
  subTitle: { color: '#888', fontSize: '12px', marginTop: '4px' },
  label: { display: 'block', fontSize: '13px', fontWeight: 600, color: '#444', marginBottom: '6px' },
  input: {
    width: '100%', padding: '12px 14px', border: '2px solid #e5e5e5',
    borderRadius: '8px', fontSize: '15px', outline: 'none', boxSizing: 'border-box',
    transition: 'border-color 0.2s'
  },
  group: { marginBottom: '18px' },
  btn: {
    width: '100%', padding: '14px', background: '#8B0000', color: '#fff',
    border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 700,
    cursor: 'pointer', marginTop: '8px', letterSpacing: '0.5px'
  },
  error: { background: '#fff0f0', color: '#c00', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px' },
  footer: { textAlign: 'center', color: '#bbb', fontSize: '11px', marginTop: '24px' }
}

export default function LoginPage() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await signIn(email, password)
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div style={S.page}>
      <div style={S.card}>
        <div style={S.logo}>
          <span style={S.diya}>🪔</span>
          <div style={S.clubName}>THE DELHI RAMLILA CLUB</div>
          <div style={S.subTitle}>Festival Donation Tracker</div>
        </div>

        {error && <div style={S.error}>⚠️ {error}</div>}

        <form onSubmit={handleLogin}>
          <div style={S.group}>
            <label style={S.label}>Email</label>
            <input
              style={S.input}
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div style={S.group}>
            <label style={S.label}>Password</label>
            <input
              style={S.input}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button style={S.btn} type="submit" disabled={loading}>
            {loading ? 'Logging in...' : '🙏 Login'}
          </button>
        </form>

        <div style={S.footer}>The Delhi Ramlila Club © 2026</div>
      </div>
    </div>
  )
}
