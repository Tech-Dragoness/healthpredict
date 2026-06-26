const DOT = { sent: '○', viewed: '◔', completed: '●', processing: '⋯', done: '●', cancelled: '✕' }

export default function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      {DOT[status] || '○'} {status}
    </span>
  )
}