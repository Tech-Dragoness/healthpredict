import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/shared/Navbar'

export default function UserDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      <Navbar />
      <div className="page-wrapper container">
        <div style={{ marginBottom: '2rem' }}>
          <h2>Welcome back, {user?.full_name?.split(' ')[0]} 👋</h2>
          <p>Your health journey starts here. Submit a blood test application or track existing ones.</p>
        </div>

        <div className="grid-3" style={{ marginBottom: '2rem' }}>
          <div className="card" style={{ borderLeft: '4px solid var(--green-400)', cursor: 'pointer' }}
            onClick={() => navigate('/applications/new')}>
            <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>🩸</div>
            <h4 style={{ marginBottom: '0.25rem' }}>New Application</h4>
            <p style={{ fontSize: '0.875rem' }}>Submit blood test values for an AI-powered health assessment.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }}>Submit Now →</button>
          </div>

          <div className="card" style={{ borderLeft: '4px solid var(--green-300)', cursor: 'pointer' }}
            onClick={() => navigate('/applications')}>
            <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>📋</div>
            <h4 style={{ marginBottom: '0.25rem' }}>My Applications</h4>
            <p style={{ fontSize: '0.875rem' }}>View all your past and current applications with tracking.</p>
            <button className="btn btn-secondary btn-sm" style={{ marginTop: '1rem' }}>View All →</button>
          </div>

          <div className="card" style={{ borderLeft: '4px solid var(--sage-300)', cursor: 'pointer' }}
            onClick={() => navigate('/account')}>
            <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>👤</div>
            <h4 style={{ marginBottom: '0.25rem' }}>My Account</h4>
            <p style={{ fontSize: '0.875rem' }}>Update your email address or change your password.</p>
            <button className="btn btn-secondary btn-sm" style={{ marginTop: '1rem' }}>Manage →</button>
          </div>
        </div>

        <div className="card" style={{ background: 'var(--green-50)', border: '1px solid var(--green-200)' }}>
          <h4 style={{ marginBottom: '0.5rem', color: 'var(--green-700)' }}>ℹ️ How it works</h4>
          <ol style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            <li>Submit your blood test values (glucose, haemoglobin, cholesterol).</li>
            <li>Our AI analyses the values and generates a preliminary health assessment.</li>
            <li>A clinical staff member reviews and finalises your report.</li>
            <li>You receive the completed report and can download it anytime.</li>
          </ol>
        </div>
      </div>
    </>
  )
}