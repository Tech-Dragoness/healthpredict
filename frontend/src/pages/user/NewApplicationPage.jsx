import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createApplication } from '../../api/applications'
import { validate } from '../../utils/validation'
import Navbar from '../../components/shared/Navbar'
import FieldInput from '../../components/ui/FieldInput'
import toast from 'react-hot-toast'

const FIELDS = [
  { name: 'glucose',     label: 'Glucose',     unit: 'mg/dL', placeholder: 'Enter your glucose level in mg/dL',     min: 0.1, max: 1000 },
  { name: 'haemoglobin', label: 'Haemoglobin', unit: 'g/dL',  placeholder: 'Enter your haemoglobin level in g/dL',  min: 0.1, max: 30 },
  { name: 'cholesterol', label: 'Cholesterol', unit: 'mg/dL', placeholder: 'Enter your cholesterol level in mg/dL', min: 0.1, max: 1000 },
]

function WhyModal({ onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          ✕
        </button>
        <h3 className="modal-title">Why do we ask for this?</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <h4 style={{ marginBottom: "0.4rem", color: "var(--green-700)" }}>
              📅 Date of Birth (Age)
            </h4>
            <p style={{ fontSize: "0.9rem" }}>
              Normal blood test values change throughout life. For example,
              haemoglobin levels that are perfectly healthy for a 25-year-old
              may indicate a concern in a 65-year-old. Knowing your age helps
              our system give you a more relevant and accurate health picture.
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: "0.4rem", color: "var(--green-700)" }}>
              ⚧ Gender
            </h4>
            <p style={{ fontSize: "0.9rem" }}>
              Men and women naturally have different healthy ranges for many
              blood markers. For instance, women typically have lower
              haemoglobin than men, and cholesterol risk thresholds differ
              between sexes — especially after menopause. Without this
              information, the assessment could flag normal values as abnormal,
              or miss something important.
            </p>
          </div>
          <p
            style={{
              fontSize: "0.8125rem",
              color: "var(--text-muted)",
              borderTop: "1px solid var(--border)",
              paddingTop: "0.75rem",
            }}
          >
            This information is used only for assessment purposes and is never
            shared with third parties.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function NewApplicationPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ glucose: '', haemoglobin: '', cholesterol: '' })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showWhy, setShowWhy] = useState(false);

  const change = e => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (touched[name]) {
      const errs = validate({ [name]: value })
      setErrors(p => ({ ...p, [name]: errs[name] || null }))
    }
    setApiError('')
  }

  const blur = e => {
    const { name, value } = e.target
    setTouched(t => ({ ...t, [name]: true }))
    const errs = validate({ [name]: value })
    setErrors(p => ({ ...p, [name]: errs[name] || null }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const allErrors = validate({ glucose: form.glucose, haemoglobin: form.haemoglobin, cholesterol: form.cholesterol })
    setErrors(allErrors)
    setTouched({ glucose: true, haemoglobin: true, cholesterol: true })
    if (Object.values(allErrors).some(Boolean)) return

    setSubmitting(true)
    try {
      await createApplication({
        glucose: parseFloat(form.glucose),
        haemoglobin: parseFloat(form.haemoglobin),
        cholesterol: parseFloat(form.cholesterol),
      })
      toast.success('Application submitted! AI analysis has begun.')
      navigate('/applications')
    } catch (err) {
      setApiError(err.message || 'Failed to submit application. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Navbar />
      <div className="page-wrapper container">

        {showWhy && <WhyModal onClose={() => setShowWhy(false)} />}

        <button className="btn btn-ghost btn-sm mb-2" onClick={() => navigate(-1)}>← Back</button>

        <div className="card" style={{ maxWidth: 540, margin: '0 auto' }}>
          <h2 style={{ marginBottom: '0.25rem' }}>Submit Blood Test Results</h2>
          <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            Enter your blood test values below. Your age and gender will be included automatically from your account.
          </p>

          <div className="alert alert-info mb-2" style={{ marginBottom: '1.25rem', fontSize: '0.875rem' }}>
            💡 Once submitted, our AI will generate a preliminary health assessment. A staff member will then review and finalise your report.
          </div>

          {apiError && <div className="alert alert-error mb-2">{apiError}</div>}

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {FIELDS.map(f => (
              <div key={f.name} className="form-group">
                <label htmlFor={f.name}>
                  {f.label} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({f.unit})</span>
                  <span style={{ color: 'var(--error)', marginLeft: 2 }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id={f.name}
                    name={f.name}
                    type="number"
                    step="0.01"
                    min={f.min}
                    max={f.max}
                    value={form[f.name]}
                    onChange={change}
                    onBlur={blur}
                    placeholder={f.placeholder}
                    className={errors[f.name] ? 'error' : ''}
                    style={{ paddingRight: '3.5rem' }}
                  />
                  <span style={{
                    position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                    fontSize: '0.8rem', color: 'var(--text-muted)', pointerEvents: 'none'
                  }}>{f.unit}</span>
                </div>
                {errors[f.name] && <span className="error-msg">⚠ {errors[f.name]}</span>}
              </div>
            ))}

            <div style={{ background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--radius-sm)', padding: '0.875rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
              📌 Your <strong>age</strong> and <strong>gender</strong> will be automatically added to your application from your account profile.
            </div>

            <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                  onClick={() => setShowWhy(true)}
                >
                  Why do we need your age and gender?
                </button>

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={submitting}>
              {submitting ? <><span className="spinner" /> Submitting…</> : '🩸 Submit Application'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}