import axios from 'axios'

const axiosInstance = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// Response interceptor — normalise error messages so all API files
// can simply throw err.message
axiosInstance.interceptors.response.use(
  res => res,
  err => {
    const detail = err.response?.data?.detail
    let message = 'Something went wrong. Please try again.'

    if (typeof detail === 'string') {
      message = detail
    } else if (Array.isArray(detail) && detail.length > 0) {
      // FastAPI validation errors come as an array of objects
      message = detail.map(d => d.msg).join(', ')
    } else if (err.response?.status === 401) {
      message = 'Session expired. Please log in again.'
      localStorage.removeItem('hp_token')
      localStorage.removeItem('hp_user')
      localStorage.removeItem('hp_mcp')
      window.location.href = '/'
    } else if (err.response?.status === 403) {
      message = 'You do not have permission to perform this action.'
    } else if (err.response?.status === 404) {
      message = 'The requested resource was not found.'
    } else if (err.response?.status === 429) {
      message = 'Too many requests. Please wait a moment and try again.'
    } else if (err.response?.status >= 500) {
      message = 'A server error occurred. Please try again later.'
    } else if (err.code === 'ECONNABORTED') {
      message = 'The request timed out. Please check your connection.'
    }

    const error = new Error(message)
    error.status = err.response?.status
    error.raw = err
    return Promise.reject(error)
  }
)

export default axiosInstance