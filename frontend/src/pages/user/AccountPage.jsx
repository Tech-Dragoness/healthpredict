import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getMe, updateEmail, changePassword } from '../../api/auth'
import Navbar from '../../components/shared/Navbar'
import FieldInput from '../../components/ui/FieldInput'
import { validate } from '../../utils/validation'
import { formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function AccountPage() {
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // Email form
  const [emailForm, setEmailForm] = useState({ current_password: '', new_email: '' })
  const [emailErrors, setEmailErrors] = useState({})
  const [emailSubmitting, setEmailSubmitting] = useState(false)

  // Password form
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [pwErrors, setPwErrors] = useState({})
  const [pwSubmitting, setPwSubmitting] = useState(false)

  useEffect(() => {
    getMe().then(res => setProfile(res.data)).finally(() => setLoading(false))
  }, [])

  const handleEmailSubmit = async e => {
    e.preventDefault()
    const errs = {}
    if (!emailForm.current_password) errs.current_password = 'Current password is required.'
    const emailErr = validate({ email: emailForm.new_email }).email
    if (emailErr) errs.new_email = emailErr
    setEmailErrors(errs)
    if (Object.keys(errs).length) return

    setEmailSubmitting(true)
    try {
      await updateEmail(emailForm)
      toast.success('Email updated successfully!')
      const res = await getMe()
      setProfile(res.data)
      setUser(u => ({ ...u, email: res.data.email }))
      setEmailForm({ current_password: '', new_email: '' })
    } catch (err) {
      setEmailErrors({ api: err.message || 'Failed to update email.' })
    } finally {
      setEmailSubmitting(false)
    }
  }

  const handlePwSubmit = async e => {
    e.preventDefault()
    const errs = {}
    if (!pwForm.current_password) errs.current_password = 'Current password is required.'
    const newPwErr = validate({ password: pwForm.new_password }).password
    if (newPwErr) errs.new_password = newPwErr
    if (!pwForm.confirm_password) errs.confirm_password = 'Please confirm your new password.'
    else if (pwForm.new_password !== pwForm.confirm_password) errs.confirm_password = 'Passwords do not match.'
    setPwErrors(errs)
    if (Object.keys(errs).length) return

    setPwSubmitting(true)
    try {
      await changePassword(pwForm)
      toast.success('Password changed successfully!')
      setPwForm({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      setPwErrors({ api: err.message || 'Failed to change password.' })
    } finally {
      setPwSubmitting(false)
    }
  }

  if (loading) return <><Navbar /><div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div></>

  return (
    <>
      <Navbar />
      <div className="page-wrapper container">
        <h2 style={{ marginBottom: '0.5rem' }}>My Account</h2>
        <p style={{ marginBottom: '2rem' }}>Manage your account settings</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
          {/* Profile info (read-only) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>Account Information</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                {[
                  { label: 'User ID', value: profile?.user_id, mono: true },
                  { label: 'Full Name', value: profile?.full_name },
                  { label: 'Email', value: profile?.email, capitalize: false },
                  { label: 'Date of Birth', value: formatDate(profile?.date_of_birth) },
                  { label: 'Gender', value: profile?.gender, capitalize: true },
                  { label: 'Role', value: profile?.role, capitalize: true },
                ].map(({ label, value, mono, capitalize }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.625rem' }}>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
                    <span style={{ fontSize: '0.9rem', fontFamily: mono ? 'monospace' : undefined, textTransform: capitalize ? 'capitalize' : 'none', }}>{value}</span>
                  </div>
                ))}
              </div>
              <div className="alert alert-info mt-2" style={{ marginTop: '1rem', fontSize: '0.8125rem' }}>
                🔒 Your User ID, name, date of birth, and gender cannot be changed.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Change email */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>Update Email Address</h3>
              {emailErrors.api && <div className="alert alert-error mb-2">{emailErrors.api}</div>}
              <form onSubmit={handleEmailSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <FieldInput label="Current Password" name="current_password" type="password"
                  value={emailForm.current_password} onChange={e => setEmailForm(f => ({ ...f, current_password: e.target.value }))}
                  error={emailErrors.current_password} placeholder="Verify your identity" required />
                <FieldInput label="New Email Address" name="new_email" type="email"
                  value={emailForm.new_email} onChange={e => setEmailForm(f => ({ ...f, new_email: e.target.value }))}
                  error={emailErrors.new_email} placeholder="new@example.com" required />
                <button type="submit" className="btn btn-primary" disabled={emailSubmitting}>
                  {emailSubmitting ? <><span className="spinner" /> Saving…</> : 'Update Email'}
                </button>
              </form>
            </div>

            {/* Change password */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>Change Password</h3>
              {pwErrors.api && <div className="alert alert-error mb-2">{pwErrors.api}</div>}
              <form onSubmit={handlePwSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <FieldInput label="Current Password" name="current_password" type="password"
                  value={pwForm.current_password} onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))}
                  error={pwErrors.current_password} placeholder="Enter current password" required />
                <FieldInput label="New Password" name="new_password" type="password"
                  value={pwForm.new_password} onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))}
                  error={pwErrors.new_password} placeholder="Min 8 chars, upper, lower, number, special"
                  hint="Must include uppercase, lowercase, number & special character" required />
                <FieldInput label="Confirm New Password" name="confirm_password" type="password"
                  value={pwForm.confirm_password} onChange={e => setPwForm(f => ({ ...f, confirm_password: e.target.value }))}
                  error={pwErrors.confirm_password} placeholder="Repeat new password" required />
                <button type="submit" className="btn btn-primary" disabled={pwSubmitting}>
                  {pwSubmitting ? <><span className="spinner" /> Saving…</> : 'Change Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}