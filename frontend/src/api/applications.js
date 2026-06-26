import api from './axiosInstance'

// ─── User endpoints ──────────────────────────────────────────────────────────

/**
 * Submit a new blood test application
 * POST /api/applications/
 */
export const createApplication = (data) =>
  api.post('/applications/', data)

/**
 * Get all applications for the current user
 * GET /api/applications/my
 */
export const getMyApplications = () =>
  api.get('/applications/my')

/**
 * Get a single application by ID (user's own)
 * GET /api/applications/my/:id
 */
export const getMyApplication = (id) =>
  api.get(`/applications/my/${id}`)

// ─── Staff endpoints ──────────────────────────────────────────────────────────

/**
 * Get all pending applications — staff view
 * GET /api/applications/staff/pending
 */
export const getPendingApps = () =>
  api.get('/applications/staff/pending')

/**
 * Get all completed applications — staff view
 * GET /api/applications/staff/completed
 */
export const getCompletedApps = () =>
  api.get('/applications/staff/completed')

/**
 * Get a single application for staff review (triggers "viewed" status)
 * GET /api/applications/staff/:id
 */
export const getApplicationStaff = (id) =>
  api.get(`/applications/staff/${id}`)

/**
 * Staff submits remarks and completes the application
 * PUT /api/applications/staff/:id/remark
 * Body: { remarks, cancel_ai }
 */
export const updateRemark = (id, data) =>
  api.put(`/applications/staff/${id}/remark`, data)

/**
 * Update blood test values (only allowed while status === 'sent')
 * PUT /api/applications/my/:id
 */
export const updateApplication = (id, data) =>
  api.put(`/applications/my/${id}`, data)

/**
 * Add patient notes (only allowed while status === 'viewed')
 * PATCH /api/applications/my/:id/notes
 */
export const addPatientNotes = (id, notes) =>
  api.patch(`/applications/my/${id}/notes`, { notes })

/**
 * Delete an application (only allowed while status !== 'completed')
 * DELETE /api/applications/my/:id
 */
export const deleteApplication = (id) =>
  api.delete(`/applications/my/${id}`)