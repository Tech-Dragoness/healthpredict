/**
 * Central validation utility.
 * Pass an object with any combination of the keys below.
 * Returns an object with the same keys mapped to error strings (or undefined if valid).
 *
 * Usage:
 *   const errs = validate({ email: 'x', password: 'abc' })
 *   // { email: 'Please enter a valid email address.', password: 'Password must be …' }
 */
export function validate(fields = {}) {
  const errors = {}

  // ── Full Name ────────────────────────────────────────────────────────────
  if ('fullName' in fields || 'full_name' in fields) {
    const val = (fields.fullName ?? fields.full_name ?? '').trim()
    const key = 'fullName' in fields ? 'fullName' : 'full_name'

    if (!val) {
      errors[key] = 'Full name is required.'
    } else if (val.length < 3) {
      errors[key] = 'Name must be at least 3 characters long.'
    } else if (/[0-9]/.test(val)) {
      errors[key] = 'Name cannot contain numbers.'
    } else if (/[^a-zA-Z\s\-'.]/.test(val)) {
      // Allow letters, spaces, hyphens, apostrophes, periods (for initials/titles)
      errors[key] = 'Name can only contain letters, spaces, hyphens, and apostrophes.'
    }
  }

  // ── Date of Birth ────────────────────────────────────────────────────────
  if ('dob' in fields || 'date_of_birth' in fields) {
    const val = fields.dob ?? fields.date_of_birth ?? ''
    const key = 'dob' in fields ? 'dob' : 'date_of_birth'

    if (!val) {
      errors[key] = 'Date of birth is required.'
    } else {
      const d = new Date(val)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (isNaN(d.getTime())) {
        errors[key] = 'Please enter a valid date.'
      } else if (d >= today) {
        errors[key] = 'Date of birth cannot be today or a future date.'
      } else {
        // Must be at least 1 year old (sanity check)
        const minDOB = new Date()
        minDOB.setFullYear(minDOB.getFullYear() - 150)
        if (d < minDOB) {
          errors[key] = 'Please enter a realistic date of birth.'
        }
      }
    }
  }

  // ── Gender ───────────────────────────────────────────────────────────────
  if ('gender' in fields) {
    const allowed = ['male', 'female', 'other']
    if (!fields.gender) {
      errors.gender = 'Please select a gender.'
    } else if (!allowed.includes(fields.gender)) {
      errors.gender = 'Please select a valid gender option.'
    }
  }

  // ── Email ────────────────────────────────────────────────────────────────
  if ('email' in fields) {
    const val = (fields.email ?? '').trim()
    // RFC 5322-inspired, practical regex
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    if (!val) {
      errors.email = 'Email address is required.'
    } else if (!emailRe.test(val)) {
      errors.email = 'Please enter a valid email address (e.g. name@example.com).'
    }
  }

  // ── Password ─────────────────────────────────────────────────────────────
  if ('password' in fields) {
    const val = fields.password ?? ''
    if (!val) {
      errors.password = 'Password is required.'
    } else if (val.length < 8) {
      errors.password = 'Password must be at least 8 characters long.'
    } else if (!/[A-Z]/.test(val)) {
      errors.password = 'Password must include at least one uppercase letter.'
    } else if (!/[a-z]/.test(val)) {
      errors.password = 'Password must include at least one lowercase letter.'
    } else if (!/[0-9]/.test(val)) {
      errors.password = 'Password must include at least one number.'
    } else if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(val)) {
      errors.password = 'Password must include at least one special character.'
    }
  }

  // ── Glucose ──────────────────────────────────────────────────────────────
  if ('glucose' in fields) {
    const raw = fields.glucose
    const val = parseFloat(raw)
    if (raw === '' || raw === null || raw === undefined) {
      errors.glucose = 'Glucose value is required.'
    } else if (isNaN(val)) {
      errors.glucose = 'Glucose must be a number.'
    } else if (val <= 0) {
      errors.glucose = 'Glucose must be greater than 0.'
    } else if (val > 1000) {
      errors.glucose = 'Glucose value seems too high. Please double-check (max 1000 mg/dL).'
    }
  }

  // ── Haemoglobin ──────────────────────────────────────────────────────────
  if ('haemoglobin' in fields) {
    const raw = fields.haemoglobin
    const val = parseFloat(raw)
    if (raw === '' || raw === null || raw === undefined) {
      errors.haemoglobin = 'Haemoglobin value is required.'
    } else if (isNaN(val)) {
      errors.haemoglobin = 'Haemoglobin must be a number.'
    } else if (val <= 0) {
      errors.haemoglobin = 'Haemoglobin must be greater than 0.'
    } else if (val > 30) {
      errors.haemoglobin = 'Haemoglobin value seems too high. Please double-check (max 30 g/dL).'
    }
  }

  // ── Cholesterol ──────────────────────────────────────────────────────────
  if ('cholesterol' in fields) {
    const raw = fields.cholesterol
    const val = parseFloat(raw)
    if (raw === '' || raw === null || raw === undefined) {
      errors.cholesterol = 'Cholesterol value is required.'
    } else if (isNaN(val)) {
      errors.cholesterol = 'Cholesterol must be a number.'
    } else if (val <= 0) {
      errors.cholesterol = 'Cholesterol must be greater than 0.'
    } else if (val > 1000) {
      errors.cholesterol = 'Cholesterol value seems too high. Please double-check (max 1000 mg/dL).'
    }
  }

  return errors
}