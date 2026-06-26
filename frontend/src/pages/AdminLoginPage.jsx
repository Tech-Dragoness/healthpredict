import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { adminLogin } from '../api/auth'
import FieldInput from '../components/ui/FieldInput'
import toast from 'react-hot-toast'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const { saveAuth } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const change = e => { setForm(f => ({ ...f, [e.target.name]: e.target.value })); setApiError('') }

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.email || !form.password) { setApiError('Please enter your admin credentials.'); return }
    setSubmitting(true)
    try {
      const res = await adminLogin({ email: form.email, password: form.password })
      const { access_token, role, user_id, full_name } = res.data
      if (role !== 'admin') { setApiError('This portal is for administrators only.'); return }
      localStorage.setItem('hp_mcp', JSON.stringify(false))
      saveAuth(access_token, { user_id, full_name, role, must_change_password: false })
      toast.success('Admin portal access granted.')
      navigate('/admin/staff')
    } catch (err) {
      setApiError(err.message || 'Login failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(160deg, #0a3320 0%, #16633f 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div className="card" style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔐</div>
          <h2 style={{ marginBottom: '0.25rem' }}>Admin Portal</h2>
          <p style={{ fontSize: '0.875rem' }}>Restricted access — authorised personnel only</p>
        </div>

        {apiError && <div className="alert alert-error mb-2">{apiError}</div>}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <FieldInput label="Admin Email" name="email" type="email" value={form.email}
            onChange={change} placeholder="admin@healthpredict.local" required autoComplete="email" />
          <FieldInput label="Password" name="password" type="password" value={form.password}
            onChange={change} placeholder="Admin password" required autoComplete="current-password" />
          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? <><span className="spinner" /> Authenticating…</> : 'Access Admin Portal'}
          </button>
        </form>
      </div>
    </div>
  )
}