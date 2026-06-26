import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getApplicationStaff, updateRemark } from '../../api/applications'
import Navbar from '../../components/shared/Navbar'
import StatusBadge from '../../components/ui/StatusBadge'
import { formatDateTime } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function StaffApplicationPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [app, setApp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [remark, setRemark] = useState('')
  const [remarkError, setRemarkError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Cancel AI confirmation state
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [cancelMode, setCancelMode] = useState(false)

  useEffect(() => {
    getApplicationStaff(id)
      .then(res => {
        setApp(res.data)
        if (res.data.remarks && res.data.ai_status !== 'processing') {
          setRemark(res.data.remarks)
        }
      })
      .catch(err => setError(err.message || 'Failed to load application.'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!app || app.ai_status !== 'processing') return
    const interval = setInterval(() => {
      getApplicationStaff(id)
        .then(res => setApp(res.data))
        .catch(() => {})
    }, 6000)
    return () => clearInterval(interval)
  }, [id, app?.ai_status])

  const handleCancelAI = () => {
    setCancelMode(true)
    setShowCancelConfirm(false)
    setRemark('')
  }

  const handleSubmit = async () => {
    if (!remark.trim()) { setRemarkError('Remarks cannot be empty.'); return }
    setRemarkError('')
    setSubmitting(true)
    try {
      await updateRemark(id, {
        remarks: remark.trim(),
        cancel_ai: cancelMode,
      })
      toast.success('Report submitted to patient!')
      navigate(-1)
    } catch (err) {
      toast.error(err.message || 'Failed to submit report.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <><Navbar /><div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div></>
  if (error) return <><Navbar /><div className="page-wrapper container"><div className="alert alert-error">{error}</div></div></>
  if (!app) return null

  const isCompleted = app.status === 'completed'
  const aiProcessing = app.ai_status === 'processing'
  const aiDone = app.ai_status === 'done'

  return (
    <>
      <Navbar />

      {/* Cancel AI confirm modal */}
      {showCancelConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">⚠️ Stop AI Processing?</h3>
            <p style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
              Doing this will <strong>cancel the AI analysis</strong> for this application. You will need to write the remarks yourself, and the AI will not generate a response for this application once cancelled.
            </p>
            <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>Are you sure you want to proceed?</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowCancelConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleCancelAI}>Yes, I'll write the remark</button>
            </div>
          </div>
        </div>
      )}

      <div className="page-wrapper container">
        <button className="btn btn-ghost btn-sm mb-2" onClick={() => navigate(-1)}>← Back to list</button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

            {/* Application details */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                <h3 style={{ fontFamily: 'monospace', color: 'var(--green-700)' }}>{app.app_ref}</h3>
                <StatusBadge status={app.status} />
                <StatusBadge status={app.ai_status} />
              </div>

              <div className="grid-2">
                {[
                  { label: 'User ID', value: app.user_display_id, mono: true },
                  { label: 'Age at Submission', value: `${app.age_at_submission} years` },
                  { label: 'Gender', value: app.gender_at_submission },
                  { label: 'Submitted', value: formatDateTime(app.sent_at) },
                  { label: 'Glucose', value: `${app.glucose} mg/dL` },
                  { label: 'Haemoglobin', value: `${app.haemoglobin} g/dL` },
                  { label: 'Cholesterol', value: `${app.cholesterol} mg/dL` },
                  { label: 'Viewed', value: app.viewed_at ? formatDateTime(app.viewed_at) : 'Just now' },
                ].map(({ label, value, mono }) => (
                  <div key={label} style={{ background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>{label}</div>
                    <div style={{ fontWeight: 500, textTransform: mono ? undefined : 'capitalize', fontFamily: mono ? 'monospace' : undefined }}>{value}</div>
                  </div>
                ))}
              </div>

              <div className="alert alert-info mt-2" style={{ marginTop: '1rem', fontSize: '0.8125rem' }}>
                🔒 Patient's full name, date of birth, and email address are not shown here to protect privacy.
              </div>
              {app.patient_notes && (
                <div className="alert alert-warning" style={{ marginTop: '0.75rem', fontSize: '0.875rem' }}>
                  <strong>📝 Patient has added notes:</strong>
                  <div style={{ marginTop: '0.4rem', whiteSpace: 'pre-wrap' }}>{app.patient_notes}</div>
                </div>
              )}
            </div>

            {/* Remarks section */}
            <div className="card">
              <h4 style={{ marginBottom: '0.75rem' }}>
                Health Assessment Remarks
                {app.remarks_by_staff && <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', background: 'var(--warning-bg)', color: 'var(--warning)', padding: '0.2rem 0.5rem', borderRadius: '100px' }}>Staff-written</span>}
              </h4>

              {isCompleted ? (
                // Read-only view for completed
                <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-secondary)', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--radius-sm)', padding: '1rem', lineHeight: 1.7 }}>
                  {app.remarks || 'No remarks.'}
                </pre>
              ) : aiProcessing && !cancelMode ? (
                // AI still processing
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', background: '#eef2ff', borderRadius: 'var(--radius-sm)', border: '1px solid #c7d2fe', marginBottom: '1rem' }}>
                    <div className="spinner" />
                    <span style={{ color: '#4f46e5', fontSize: '0.9rem' }}>AI analysis in progress…</span>
                  </div>
                  <button className="btn btn-danger btn-sm" onClick={() => setShowCancelConfirm(true)}>
                    ✕ Stop processing and add my own remark
                  </button>
                </div>
              ) : (
                // Edit remarks (AI done OR cancel mode)
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {cancelMode && (
                    <div className="alert alert-warning">
                      ⚠️ You are writing a manual remark. AI analysis has been cancelled for this application.
                    </div>
                  )}
                  {aiDone && !cancelMode && app.remarks && (
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                      AI-generated remark (you may edit before sending):
                    </div>
                  )}
                  <textarea
                    value={remark}
                    onChange={e => { setRemark(e.target.value); setRemarkError('') }}
                    placeholder="Enter health assessment remarks…"
                    style={{ minHeight: 140 }}
                    className={remarkError ? 'error' : ''}
                  />
                  {remarkError && <span className="error-msg">⚠ {remarkError}</span>}
                  <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>
                    {submitting ? <><span className="spinner" /> Submitting…</> : '✅ Send Report to Patient'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Info sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card">
              <h4 style={{ marginBottom: '0.75rem' }}>Reference Ranges</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', fontSize: '0.8125rem' }}>
                {[
                  { name: 'Glucose (Fasting)', normal: '70–99 mg/dL', pre: '100–125', diabetic: '≥126' },
                  { name: 'Haemoglobin (M)', normal: '13.5–17.5 g/dL', low: '<13.5 (anaemia)' },
                  { name: 'Haemoglobin (F)', normal: '12.0–15.5 g/dL', low: '<12 (anaemia)' },
                  { name: 'Cholesterol', normal: '<200 mg/dL', borderline: '200–239', high: '≥240' },
                ].map(r => (
                  <div key={r.name} style={{ background: 'var(--green-50)', borderRadius: 'var(--radius-sm)', padding: '0.625rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{r.name}</div>
                    <div style={{ color: 'var(--success)' }}>✓ Normal: {r.normal}</div>
                    {r.pre && <div style={{ color: 'var(--warning)' }}>⚠ Pre-diabetic: {r.pre}</div>}
                    {r.diabetic && <div style={{ color: 'var(--error)' }}>✕ Diabetic: {r.diabetic}</div>}
                    {r.low && <div style={{ color: 'var(--warning)' }}>⚠ Low: {r.low}</div>}
                    {r.borderline && <div style={{ color: 'var(--warning)' }}>⚠ Borderline: {r.borderline}</div>}
                    {r.high && <div style={{ color: 'var(--error)' }}>✕ High: {r.high}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}