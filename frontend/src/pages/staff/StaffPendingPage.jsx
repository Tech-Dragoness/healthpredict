import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPendingApps } from '../../api/applications'
import Navbar from '../../components/shared/Navbar'
import StatusBadge from '../../components/ui/StatusBadge'
import { formatDateTime } from '../../utils/helpers'

export default function StaffPendingPage() {
  const navigate = useNavigate()
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getPendingApps()
      .then(res => setApps(res.data))
      .catch(err => setError(err.message || 'Failed to load applications.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <Navbar />
      <div className="page-wrapper container">
        <div className="section-header">
          <div>
            <h2 className="section-title">Pending Applications</h2>
            <p style={{ fontSize: '0.875rem' }}>Click an application to open and review it.</p>
          </div>
          <span style={{ background: 'var(--warning-bg)', color: 'var(--warning)', border: '1px solid #f5c84a', borderRadius: '100px', padding: '0.25rem 0.75rem', fontSize: '0.875rem', fontWeight: 600 }}>
            {apps.length} pending
          </span>
        </div>

        {error && <div className="alert alert-error mb-2">{error}</div>}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div>
        ) : apps.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <h3>All caught up!</h3>
            <p>No pending applications at this time.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>User ID</th>
                  <th>Glucose</th>
                  <th>Haemoglobin</th>
                  <th>Cholesterol</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>AI Status</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {apps.map(app => (
                  <tr key={app.id}>
                    <td><span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--green-700)' }}>{app.app_ref}</span></td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{app.user_display_id}</td>
                    <td>{app.glucose}</td>
                    <td>{app.haemoglobin}</td>
                    <td>{app.cholesterol}</td>
                    <td>{app.age_at_submission}</td>
                    <td style={{ textTransform: 'capitalize' }}>{app.gender_at_submission}</td>
                    <td>
                      <StatusBadge status={app.ai_status} />
                      {app.patient_notes && (
                        <span style={{ marginLeft: '0.4rem', fontSize: '0.7rem', background: '#fef9c3', color: '#713f12', border: '1px solid #fbbf24', borderRadius: '100px', padding: '0.15rem 0.5rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          📝 Notes
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.8125rem' }}>{formatDateTime(app.sent_at)}</td>
                    <td><StatusBadge status={app.status} /></td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/staff/application/${app.id}`)}>
                        Open →
                      </button>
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