import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getMyApplication } from '../../api/applications'
import Navbar from '../../components/shared/Navbar'
import StatusBadge from '../../components/ui/StatusBadge'
import ApplicationTimeline from '../../components/shared/ApplicationTimeline'
import { formatDate, formatDateTime, downloadReport, cleanRemarks } from '../../utils/helpers'
import { getMe } from '../../api/auth'
import toast from 'react-hot-toast'

export default function ApplicationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [app, setApp] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getMyApplication(id), getMe()])
      .then(([appRes, meRes]) => { setApp(appRes.data); setUserProfile(meRes.data) })
      .catch(err => setError(err.message || 'Failed to load application.'))
      .finally(() => setLoading(false))
  }, [id])

  // Poll every 8 seconds while report is pending
  useEffect(() => {
    if (!app || app.status === 'completed') return
    const interval = setInterval(() => {
      getMyApplication(id)
        .then(res => setApp(res.data))
        .catch(() => {})
    }, 8000)
    return () => clearInterval(interval)
  }, [id, app?.status])

  const handleDownload = () => {
    if (!app || !userProfile) return
    downloadReport({
      ...app,
      full_name: userProfile.full_name,
      date_of_birth: userProfile.date_of_birth,
      email: userProfile.email,
      user_display_id: userProfile.user_id,
    })
    toast.success('Report downloaded!')
  }

  if (loading) return <><Navbar /><div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div></>
  if (error) return <><Navbar /><div className="page-wrapper container"><div className="alert alert-error">{error}</div></div></>
  if (!app) return null

  return (
    <>
      <Navbar />
      <div className="page-wrapper container">
        <button className="btn btn-ghost btn-sm mb-2" onClick={() => navigate('/applications')}>← All Applications</button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', alignItems: 'start' }}>
          {/* Main details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                <h3 style={{ fontFamily: 'monospace', color: 'var(--green-700)' }}>{app.app_ref}</h3>
                <StatusBadge status={app.status} />
              </div>

              <div className="grid-2" style={{ marginBottom: '1rem' }}>
                {[
                  { label: 'Glucose', value: `${app.glucose} mg/dL` },
                  { label: 'Haemoglobin', value: `${app.haemoglobin} g/dL` },
                  { label: 'Cholesterol', value: `${app.cholesterol} mg/dL` },
                  { label: 'Age at Submission', value: `${app.age_at_submission} years` },
                  { label: 'Gender', value: app.gender_at_submission },
                  { label: 'Submitted', value: formatDateTime(app.sent_at) },
                ].map(({ label, value }) => (
                  <div key={label} style={{ background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>{label}</div>
                    <div style={{ fontWeight: 500, textTransform: 'capitalize' }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Remarks */}
            <div className="card">
              <h4 style={{ marginBottom: '0.75rem' }}>Health Assessment Remarks</h4>
              {app.status === 'completed' && app.remarks ? (
                <div>
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-secondary)', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--radius-sm)', padding: '1rem', lineHeight: 1.7 }}>
                    {cleanRemarks(app.remarks)}
                  </pre>
                  <button className="btn btn-primary btn-sm mt-2" onClick={handleDownload}>
                    ⬇ Download Report
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                  <div className="spinner" />
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Your report is being prepared. We'll notify you once it's ready.</span>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="card">
            <h4 style={{ marginBottom: '1.25rem' }}>Application Status</h4>
            <ApplicationTimeline application={app} />
          </div>
        </div>
      </div>
    </>
  )
}