import api from './axiosInstance'

/**
 * List all staff members
 * GET /api/admin/staff
 */
export const listStaff = () =>
  api.get('/admin/staff')

/**
 * Create a new staff member
 * POST /api/admin/staff
 * Body: { full_name, date_of_birth, gender, email, password }
 */
export const createStaff = (data) =>
  api.post('/admin/staff', data)

/**
 * Update a staff member's name and/or email
 * PUT /api/admin/staff/:id
 * Body: { full_name, email }
 */
export const updateStaff = (id, data) =>
  api.put(`/admin/staff/${id}`, data)

/**
 * Deactivate (soft-delete) a staff member
 * DELETE /api/admin/staff/:id
 */
export const deactivateStaff = (id) =>
  api.delete(`/admin/staff/${id}`)

export const activateStaff = (id) =>
  api.put(`/admin/staff/${id}/activate`)

export const hardDeleteStaff = (id) =>
  api.delete(`/admin/staff/${id}/permanent`)