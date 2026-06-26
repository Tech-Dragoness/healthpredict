export default function FieldInput({
  label, name, type = 'text', value, onChange, onBlur,
  error, placeholder, required, min, max, step, hint, children, autoComplete,
}) {
  return (
    <div className="form-group">
      {label && (
        <label htmlFor={name}>
          {label}{required && <span style={{ color: 'var(--error)', marginLeft: 2 }}>*</span>}
        </label>
      )}
      {children || (
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          required={required}
          min={min}
          max={max}
          step={step}
          autoComplete={autoComplete}
          className={error ? 'error' : ''}
        />
      )}
      {hint && !error && <span className="helper-text">{hint}</span>}
      {error && <span className="error-msg">⚠ {error}</span>}
    </div>
  )
}