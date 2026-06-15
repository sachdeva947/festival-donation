import { AuthProvider, useAuth } from './components/AuthContext'
import LoginPage from './pages/LoginPage'
import VolunteerDashboard from './pages/VolunteerDashboard'
import AdminDashboard from './pages/AdminDashboard'

function AppContent() {
  const { user, volunteer, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFF8EB', fontFamily: 'sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🪔</div>
          <div style={{ color: '#8B0000', fontWeight: 700, fontSize: '16px' }}>Loading...</div>
        </div>
      </div>
    )
  }

  if (!user || !volunteer) return <LoginPage />
  if (volunteer.role === 'admin') return <AdminDashboard />
  return <VolunteerDashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
