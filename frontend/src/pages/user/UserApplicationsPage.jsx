import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyApplications, deleteApplication, updateApplication, addPatientNotes } from '../../api/applications'
import Navbar from '../../components/shared/Navbar'
import StatusBadge from '../../components/ui/StatusBadge'
import { formatDate } from '../../utils/helpers'
import { validate } from '../../utils/validation'
import toast from 'react-hot-toast'

export default function UserApplicationsPage() {
  const navigate = useNavigate()
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyApplications()
      .then(res => setApps(res.data))
      .catch(err => setError(err.message || 'Failed to load applications.'))
      .finally(() => setLoading(false))
  }, [])

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [editTarget, setEditTarget] = useState(null)
  const [notesTarget, setNotesTarget] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  // Edit form state
  const [editForm, setEditForm] = useState({ glucose: '', haemoglobin: '', cholesterol: '' })
  const [editErrors, setEditErrors] = useState({})

  // Notes form state
  const [notesValue, setNotesValue] = useState('')
  const [notesError, setNotesError] = useState('')

  const openEdit = (app) => {
    setEditForm({ glucose: app.glucose, haemoglobin: app.haemoglobin, cholesterol: app.cholesterol })
    setEditErrors({})
    setEditTarget(app)
  }

  const openNotes = (app) => {
    setNotesValue(app.patient_notes || '')
    setNotesError('')
    setNotesTarget(app)
  }

  const handleDelete = async () => {
    setActionLoading(true)
    try {
      await deleteApplication(deleteTarget.id)
      setApps(prev => prev.filter(a => a.id !== deleteTarget.id))
      toast.success('Application deleted.')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err.message || 'Failed to delete application.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleEdit = async (e) => {
    e.preventDefault()
    const errs = validate({ glucose: editForm.glucose, haemoglobin: editForm.haemoglobin, cholesterol: editForm.cholesterol })
    setEditErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setActionLoading(true)
    try {
      const res = await updateApplication(editTarget.id, {
        glucose: parseFloat(editForm.glucose),
        haemoglobin: parseFloat(editForm.haemoglobin),
        cholesterol: parseFloat(editForm.cholesterol),
      })
      setApps(prev => prev.map(a => a.id === editTarget.id ? res.data : a))
      toast.success('Application updated. New AI analysis has started.')
      setEditTarget(null)
    } catch (err) {
      toast.error(err.message || 'Failed to update application.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleNotesSave = async () => {
    const trimmed = notesValue.trim()
    if (!trimmed) { setNotesError('Notes cannot be empty.'); return }
    if (trimmed.length > 1000) { setNotesError('Notes cannot exceed 1000 characters.'); return }
    setNotesError('')
    setActionLoading(true)
    try {
      const res = await addPatientNotes(notesTarget.id, trimmed)
      setApps(prev => prev.map(a => a.id === notesTarget.id ? res.data : a))
      toast.success('Notes saved. Staff will be notified.')
      setNotesTarget(null)
    } catch (err) {
      toast.error(err.message || 'Failed to save notes.')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <>
      <Navbar />

      {/* Delete confirm modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Delete Application?</h3>
            <p style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
              You are about to permanently delete <strong>{deleteTarget.app_ref}</strong>.
            </p>
            <div className="alert alert-error mb-2" style={{ marginBottom: '1.25rem', fontSize: '0.875rem' }}>
              ⚠ This action is irreversible. The application and all associated data will be permanently removed.
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)} disabled={actionLoading}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={actionLoading}>
                {actionLoading ? <><span className="spinner" /> Deleting…</> : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editTarget && (
        <div className="modal-overlay" onClick={() => setEditTarget(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setEditTarget(null)}>✕</button>
            <h3 className="modal-title">Edit Application — {editTarget.app_ref}</h3>
            <p style={{ marginBottom: '1.25rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              Saving new values will discard the current AI report and generate a fresh one.
            </p>
            <form onSubmit={handleEdit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {['glucose', 'haemoglobin', 'cholesterol'].map(field => (
                <div key={field} className="form-group">
                  <label htmlFor={`edit-${field}`} style={{ textTransform: 'capitalize' }}>{field} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({field === 'haemoglobin' ? 'g/dL' : 'mg/dL'})</span></label>
                  <input
                    id={`edit-${field}`}
                    type="number"
                    step="0.01"
                    value={editForm[field]}
                    onChange={e => { setEditForm(f => ({ ...f, [field]: e.target.value })); setEditErrors(p => ({ ...p, [field]: null })) }}
                    className={editErrors[field] ? 'error' : ''}
                  />
                  {editErrors[field] && <span className="error-msg">⚠ {editErrors[field]}</span>}
                </div>
              ))}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditTarget(null)} disabled={actionLoading}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? <><span className="spinner" /> Saving…</> : 'Save & Re-analyse'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notes modal */}
      {notesTarget && (
        <div className="modal-overlay" onClick={() => setNotesTarget(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setNotesTarget(null)}>✕</button>
            <h3 className="modal-title">Add Notes — {notesTarget.app_ref}</h3>
            <p style={{ marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              These notes will be visible to staff when reviewing your application.
            </p>
            <div className="form-group">
              <textarea
                value={notesValue}
                onChange={e => { setNotesValue(e.target.value); setNotesError('') }}
                placeholder="Add any relevant information for the reviewing staff member…"
                style={{ minHeight: 120 }}
                className={notesError ? 'error' : ''}
                maxLength={1000}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right' }}>{notesValue.length}/1000</span>
              {notesError && <span className="error-msg">⚠ {notesError}</span>}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setNotesTarget(null)} disabled={actionLoading}>Cancel</button>
              <button className="btn btn-primary" onClick={handleNotesSave} disabled={actionLoading}>
                {actionLoading ? <><span className="spinner" /> Saving…</> : 'Save Notes'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-wrapper container">
        <div className="section-header">
          <h2 className="section-title">My Applications</h2>
          <button className="btn btn-primary" onClick={() => navigate('/applications/new')}>
            + New Application
          </button>
        </div>

        {error && <div className="alert alert-error mb-2">{error}</div>}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div>
        ) : apps.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🩺</div>
            <h3>No applications yet</h3>
            <p>Submit your first blood test application to get started.</p>
            <button className="btn btn-primary mt-2" onClick={() => navigate('/applications/new')}>
              Create Application
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {apps.map(app => (
              <div key={app.id} className="card card-sm" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--green-700)' }}>{app.app_ref}</span>
                    <StatusBadge status={app.status} />
                    {app.patient_notes && (
                      <span style={{ fontSize: '0.72rem', background: '#fef9c3', color: '#713f12', border: '1px solid #fbbf24', borderRadius: '100px', padding: '0.15rem 0.55rem', fontWeight: 600 }}>
                        📝 Notes added
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    Submitted: {formatDate(app.sent_at)} &nbsp;·&nbsp; G: {app.glucose} · Hb: {app.haemoglobin} · C: {app.cholesterol}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {app.status === 'sent' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(app)}>✏ Edit</button>
                  )}
                  {app.status === 'viewed' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => openNotes(app)}>📝 {app.patient_notes ? 'Edit Notes' : 'Add Notes'}</button>
                  )}
                  {app.status !== 'completed' && (
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(app)}>🗑 Delete</button>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/applications/${app.id}`)}>View →</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}