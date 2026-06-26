import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCompletedApps } from '../../api/applications'
import Navbar from '../../components/shared/Navbar'
import StatusBadge from '../../components/ui/StatusBadge'
import { formatDateTime, downloadReport } from '../../utils/helpers'

export default function StaffCompletedPage() {
  const navigate = useNavigate()
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getCompletedApps()
      .then(res => setApps(res.data))
      .catch(err => setError(err.message || 'Failed to load completed applications.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <Navbar />
      <div className="page-wrapper container">
        <div className="section-header">
          <div>
            <h2 className="section-title">Completed Applications</h2>
            <p style={{ fontSize: '0.875rem' }}>Previously reviewed and finalised applications.</p>
          </div>
        </div>

        {error && <div className="alert alert-error mb-2">{error}</div>}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner spinner-lg" /></div>
        ) : apps.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <h3>No completed applications yet</h3>
            <p>Finalised applications will appear here.</p>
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
                  <th>Remarks By</th>
                  <th>Completed</th>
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
                      <span className={`badge ${app.remarks_by_staff ? 'badge-viewed' : 'badge-done'}`}>
                        {app.remarks_by_staff ? '👤 Staff' : '🤖 AI'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8125rem' }}>{formatDateTime(app.completed_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/staff/application/${app.id}`)}>
                          View →
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => downloadReport({
                            app_ref: app.app_ref,
                            full_name: null,
                            date_of_birth: null,
                            email: null,
                            user_display_id: app.user_display_id,
                            glucose: app.glucose,
                            haemoglobin: app.haemoglobin,
                            cholesterol: app.cholesterol,
                            age_at_submission: app.age_at_submission,
                            gender_at_submission: app.gender_at_submission,
                            sent_at: app.sent_at,
                            viewed_at: app.viewed_at,
                            completed_at: app.completed_at,
                            remarks: app.remarks,
                            remarks_by_staff: app.remarks_by_staff,
                          })}
                        >
                          ⬇ Report
                        </button>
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