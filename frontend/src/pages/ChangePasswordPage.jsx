import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { changePassword, setPasswordForced } from '../api/auth'
import { validate } from '../utils/validation'
import FieldInput from '../components/ui/FieldInput'
import toast from 'react-hot-toast'

export default function ChangePasswordPage() {
  const navigate = useNavigate()
  const { user, setUser, logout } = useAuth()
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isForced = user?.must_change_password

  const change = e => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setErrors(p => ({ ...p, [name]: null }))
    setApiError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = {}
    if (!isForced && !form.current_password) errs.current_password = 'Current password is required.'
    const pwErr = validate({ password: form.new_password }).password
    if (pwErr) errs.new_password = pwErr
    if (!form.confirm_password) errs.confirm_password = 'Please confirm your new password.'
    else if (form.new_password !== form.confirm_password) errs.confirm_password = 'Passwords do not match.'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSubmitting(true)
    try {
      if (isForced) {
        await setPasswordForced({
          current_password: 'forced',   // backend ignores this for forced resets
          new_password: form.new_password,
          confirm_password: form.confirm_password,
        })
      } else {
        await changePassword({
          current_password: form.current_password,
          new_password: form.new_password,
          confirm_password: form.confirm_password,
        })
      }
      toast.success('Password changed successfully!')
      localStorage.setItem('hp_mcp', JSON.stringify(false))
      setUser(u => ({ ...u, must_change_password: false }))
      navigate(user.role === 'staff' ? '/staff/pending' : '/dashboard')
    } catch (err) {
      setApiError(err.message || 'Failed to change password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div className="card" style={{ width: '100%', maxWidth: 440 }}>
        {isForced && (
          <div className="alert alert-warning mb-2" style={{ marginBottom: '1.25rem' }}>
            🔒 You must set a new password before you can access the system.
          </div>
        )}
        <h2 style={{ marginBottom: '0.25rem' }}>{isForced ? 'Set Your Password' : 'Change Password'}</h2>
        <p style={{ fontSize: '0.875rem', marginBottom: '1.5rem' }}>
          {isForced ? 'Your account requires a new password to be set up.' : 'Update your account password below.'}
        </p>

        {apiError && <div className="alert alert-error mb-2">{apiError}</div>}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!isForced && (
            <FieldInput label="Current Password" name="current_password"
              type="password" value={form.current_password} onChange={change} error={errors.current_password}
              placeholder="Enter current password" required autoComplete="current-password" />
          )}
          <FieldInput label="New Password" name="new_password" type="password" value={form.new_password}
            onChange={change} error={errors.new_password} placeholder="Min 8 chars, upper, lower, number, special"
            required autoComplete="new-password"
            hint="Must include uppercase, lowercase, number & special character" />
          <FieldInput label="Confirm New Password" name="confirm_password" type="password" value={form.confirm_password}
            onChange={change} error={errors.confirm_password} placeholder="Repeat new password"
            required autoComplete="new-password" />

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting} style={{ marginTop: '0.25rem' }}>
            {submitting ? <><span className="spinner" /> Saving…</> : 'Change Password'}
          </button>
        </form>

        {!isForced && (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: '1rem' }} onClick={() => navigate(-1)}>
            ← Back
          </button>
        )}
        {isForced && (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: '1rem', color: 'var(--text-muted)' }} onClick={logout}>
            Log out instead
          </button>
        )}
      </div>
    </div>
  )
}