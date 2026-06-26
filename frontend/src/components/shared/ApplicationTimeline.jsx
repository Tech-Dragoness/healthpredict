import { formatDateTime } from '../../utils/helpers'

const STEPS = [
  { key: 'sent',      label: 'Application Sent',  icon: '📨' },
  { key: 'viewed',    label: 'Application Viewed', icon: '👁️' },
  { key: 'completed', label: 'Result Received',    icon: '✅' },
]

const ORDER = { sent: 0, viewed: 1, completed: 2 }

export default function ApplicationTimeline({ application }) {
  const currentIdx = ORDER[application.status] ?? 0

  return (
    <div className="timeline">
      {STEPS.map((step, i) => {
        // Every step up to and including the current one is "done" — always shows ✓
        const isDone   = i <= currentIdx
        const isActive = false   // no more "in progress" ring; ✓ is shown immediately
        const time = step.key === 'sent'      ? application.sent_at
                   : step.key === 'viewed'    ? application.viewed_at
                   : step.key === 'completed' ? application.completed_at
                   : null

        return (
          <div
            key={step.key}
            className={`timeline-step${isDone ? ' done' : ''}`}
          >
            <div className="timeline-dot">
              {isDone && <span style={{ fontSize: '0.6rem', color: '#fff' }}>✓</span>}
            </div>
            <div className="timeline-content">
              <div className="timeline-label" style={{ opacity: isDone ? 1 : 0.4 }}>
                {step.icon} {step.label}
              </div>
              {time && <div className="timeline-time">{formatDateTime(time)}</div>}
              {!time && isDone && i === currentIdx && (
                <div className="timeline-time" style={{ color: 'var(--green-500)' }}>In progress…</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}