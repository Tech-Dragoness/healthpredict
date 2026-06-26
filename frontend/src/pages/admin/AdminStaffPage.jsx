import { useState, useEffect } from 'react'
import { listStaff, createStaff, updateStaff, deactivateStaff, activateStaff, hardDeleteStaff } from '../../api/admin'
import Navbar from '../../components/shared/Navbar'
import FieldInput from '../../components/ui/FieldInput'
import { validate } from '../../utils/validation'
import { formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

const GENDER_OPTIONS = ['male', 'female', 'other']
const today = new Date().toISOString().split('T')[0]

function StaffModal({ staff, onClose, onSave }) {
  const isEdit = !!staff
  const [form, setForm] = useState(
    isEdit
      ? { full_name: staff.full_name, email: staff.email }
      : { full_name: '', date_of_birth: '', gender: '', email: '', password: '' }
  )
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const change = e => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setErrors(p => ({ ...p, [name]: null, api: null }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = {}
    const nameErr = validate({ fullName: form.full_name }).fullName
    if (nameErr) errs.full_name = nameErr
    const emailErr = validate({ email: form.email }).email
    if (emailErr) errs.email = emailErr
    if (!isEdit) {
      if (!form.date_of_birth) errs.date_of_birth = 'Date of birth is required.'
      else if (new Date(form.date_of_birth) >= new Date()) errs.date_of_birth = 'Date of birth cannot be today or future.'
      if (!form.gender) errs.gender = 'Please select a gender.'
      const pwErr = validate({ password: form.password }).password
      if (pwErr) errs.password = pwErr
    }
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSubmitting(true)
    try {
      if (isEdit) {
        await updateStaff(staff.id, { full_name: form.full_name, email: form.email })
        toast.success('Staff member updated.')
      } else {
        await createStaff(form)
        toast.success('Staff member created. They will be prompted to change their password on first login.')
      }
      onSave()
      onClose()
    } catch (err) {
      setErrors(p => ({ ...p, api: err.message || 'Operation failed.' }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h3 className="modal-title">{isEdit ? 'Edit Staff Member' : 'Add Staff Member'}</h3>
        {errors.api && <div className="alert alert-error mb-2">{errors.api}</div>}
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <FieldInput label="Full Name" name="full_name" value={form.full_name} onChange={change}
            error={errors.full_name} placeholder="e.g. Dr. Jane Doe" required />
          {!isEdit && (
            <>
              <div className="form-group">
                <label htmlFor="date_of_birth">Date of Birth <span style={{ color: 'var(--error)' }}>*</span></label>
                <input id="date_of_birth" type="date" name="date_of_birth" max={today}
                  value={form.date_of_birth} onChange={change}
                  className={errors.date_of_birth ? 'error' : ''} />
                {errors.date_of_birth && <span className="error-msg">⚠ {errors.date_of_birth}</span>}
              </div>
              <div className="form-group">
                <label>Gender <span style={{ color: 'var(--error)' }}>*</span></label>
                <select name="gender" value={form.gender} onChange={change} className={errors.gender ? 'error' : ''}>
                  <option value="">Select…</option>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                </select>
                {errors.gender && <span className="error-msg">⚠ {errors.gender}</span>}
              </div>
            </>
          )}
          <FieldInput label="Email Address" name="email" type="email" value={form.email}
            onChange={change} error={errors.email} placeholder="staff@healthpredict.local" required />
          {!isEdit && (
            <FieldInput label="Initial Password" name="password" type="password" value={form.password}
              onChange={change} error={errors.password}
              placeholder="Staff will change this on first login"
              hint="Staff must change this password on their first login." required />
          )}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <><span className="spinner" /> Saving…</> : (isEdit ? 'Save Changes' : 'Create Staff')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DeactivateModal({ onConfirm, onClose, loading }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">Deactivate Staff Member?</h3>
        <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>They will no longer be able to log in. You can reactivate them at any time.</p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <><span className="spinner" /> Deactivating…</> : 'Deactivate'}
          </button>
        </div>
      </div>
    </div>
  )
}

function HardDeleteModal({ staff, onClose, onDeleted }) {
  const [emailInput, setEmailInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const matches = emailInput.trim().toLowerCase() === staff.email.toLowerCase()

  const handleDelete = async () => {
    if (!matches) { setError('Email does not match.'); return }
    setLoading(true)
    try {
      await hardDeleteStaff(staff.id)
      onDeleted()
    } catch (err) {
      setError(err.message || 'Failed to delete staff member.')
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">Permanently Delete Staff Member?</h3>
        <div className="alert alert-error mb-2" style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>
          ⚠ This is irreversible. The staff account and all associated data will be permanently removed.
        </div>
        <p style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
          To confirm, type the staff member's email address: <strong>{staff.email}</strong>
        </p>
        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
          <input
            type="email"
            placeholder="Enter staff email to confirm"
            value={emailInput}
            onChange={e => { setEmailInput(e.target.value); setError('') }}
            className={error ? 'error' : ''}
          />
          {error && <span className="error-msg">⚠ {error}</span>}
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete} disabled={!matches || loading}>
            {loading ? <><span className="spinner" /> Deleting…</> : 'Delete permanently'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)     // null | 'create' | staffObj (edit)
  const [deactivateTarget, setDeactivateTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const loadStaff = () => {
    setLoading(true)
    listStaff()
      .then(res => setStaff(res.data))
      .catch(err => setError(err.message || 'Failed to load staff.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadStaff() }, [])

  const handleDeactivate = async () => {
    setActionLoading(true)
    try {
      await deactivateStaff(deactivateTarget.id)
      toast.success('Staff member deactivated.')
      loadStaff()
      setDeactivateTarget(null)
    } catch (err) {
      toast.error(err.message || 'Failed to deactivate.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleActivate = async (id) => {
    try {
      await activateStaff(id)
      toast.success('Staff member reactivated.')
      loadStaff()
    } catch (err) {
      toast.error(err.message || 'Failed to activate.')
    }
  }

  return (
    <>
      <Navbar />
      {modal === 'create' && <StaffModal onClose={() => setModal(null)} onSave={loadStaff} />}
      {modal && modal !== 'create' && <StaffModal staff={modal} onClose={() => setModal(null)} onSave={loadStaff} />}
      {deactivateTarget && (
        <DeactivateModal
          onConfirm={handleDeactivate}
          onClose={() => setDeactivateTarget(null)}
          loading={actionLoading}
        />
      )}
      {deleteTarget && (
        <HardDeleteModal
          staff={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => { toast.success('Staff member permanently deleted.'); setDeleteTarget(null); loadStaff() }}
        />
      )}

      <div className="page-wrapper container">
        <div className="section-header">
          <div>
            <h2 className="section-title">Staff Management</h2>
            <p style={{ fontSize: '0.875rem' }}>Add, edit, or deactivate staff members.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setModal('create')}>+ Add Staff</button>
        </div>

        {error && <div className="alert alert-error mb-2">{error}</div>}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div>
        ) : staff.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <h3>No staff members yet</h3>
            <p>Add your first staff member to get started.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Staff ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>DOB</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Pw Change Required</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--green-700)' }}>{s.user_id}</td>
                    <td>{s.full_name}</td>
                    <td>{s.email}</td>
                    <td>{formatDate(s.date_of_birth)}</td>
                    <td style={{ textTransform: 'capitalize' }}>{s.gender}</td>
                    <td>
                      <span className={`badge ${s.is_active ? 'badge-done' : 'badge-cancelled'}`}>
                        {s.is_active ? '✓ Active' : '✕ Inactive'}
                      </span>
                    </td>
                    <td>
                      {s.must_change_password
                        ? <span className="badge badge-processing">⚠ Yes</span>
                        : <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal(s)}>Edit</button>
                        {s.is_active
                          ? <button className="btn btn-danger btn-sm" onClick={() => setDeactivateTarget(s)}>Deactivate</button>
                          : <button className="btn btn-secondary btn-sm" onClick={() => handleActivate(s.id)}>Activate</button>
                        }
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(s)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}