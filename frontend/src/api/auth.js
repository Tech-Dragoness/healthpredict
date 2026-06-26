import api from './axiosInstance'

/**
 * Regular user / staff login
 * POST /api/auth/login
 */
export const login = (data) =>
  api.post('/auth/login', data)

/**
 * Admin-only login (separate endpoint)
 * POST /api/auth/admin-login
 */
export const adminLogin = (data) =>
  api.post('/auth/admin/login', data)

/**
 * New user signup
 * POST /api/auth/signup
 */
export const signup = (data) =>
  api.post('/auth/signup', data)

/**
 * Get the currently authenticated user's profile
 * GET /api/auth/me
 */
export const getMe = () =>
  api.get('/auth/me')

/**
 * Update email (requires current password verification)
 * PUT /api/auth/update-email
 * Body: { current_password, new_email }
 */
export const updateEmail = (data) =>
  api.put('/auth/update-email', data)

/**
 * Change password (works for users and staff)
 * PUT /api/auth/change-password
 * Body: { current_password, new_password, confirm_password }
 */
export const changePassword = (data) =>
  api.put('/auth/change-password', data)

export const setPasswordForced = (data) =>
  api.put('/auth/set-password', data)