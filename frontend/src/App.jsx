import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/shared/ProtectedRoute'
import StaffLoginPage from './pages/StaffLoginPage'

// Public pages
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import AdminLoginPage from './pages/AdminLoginPage'
import ChangePasswordPage from './pages/ChangePasswordPage'

// User pages
import UserDashboard from './pages/UserDashboard'
import AccountPage from './pages/user/AccountPage'
import NewApplicationPage from './pages/user/NewApplicationPage'
import UserApplicationsPage from './pages/user/UserApplicationsPage'
import ApplicationDetailPage from './pages/user/ApplicationDetailsPage'

// Staff pages
import StaffPendingPage from './pages/staff/StaffPendingPage'
import StaffCompletedPage from './pages/staff/StaffCompletedPage'
import StaffApplicationPage from './pages/staff/StaffApplicationPage'

// Admin pages
import AdminStaffPage from './pages/admin/AdminStaffPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              borderRadius: '10px',
              background: '#fff',
              color: '#1a3a2a',
              border: '1px solid #c6e6d0',
              fontSize: '0.9rem',
            },
            success: { iconTheme: { primary: '#2d7a4f', secondary: '#fff' } },
            error: { iconTheme: { primary: '#dc2626', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/admin" element={<AdminLoginPage />} />
          <Route path="/change-password" element={
            <ProtectedRoute roles={['user', 'staff']}>
              <ChangePasswordPage />
            </ProtectedRoute>
          } />

          {/* User */}
          <Route path="/dashboard" element={
            <ProtectedRoute roles={['user']}>
              <UserDashboard />
            </ProtectedRoute>
          } />
          <Route path="/account" element={
            <ProtectedRoute roles={['user']}>
              <AccountPage />
            </ProtectedRoute>
          } />
          <Route path="/applications" element={
            <ProtectedRoute roles={['user']}>
              <UserApplicationsPage />
            </ProtectedRoute>
          } />
          <Route path="/applications/new" element={
            <ProtectedRoute roles={['user']}>
              <NewApplicationPage />
            </ProtectedRoute>
          } />
          <Route path="/applications/:id" element={
            <ProtectedRoute roles={['user']}>
              <ApplicationDetailPage />
            </ProtectedRoute>
          } />

          {/* Staff */}
          <Route path="/staff/pending" element={
            <ProtectedRoute roles={['staff']}>
              <StaffPendingPage />
            </ProtectedRoute>
          } />
          <Route path="/staff/completed" element={
            <ProtectedRoute roles={['staff']}>
              <StaffCompletedPage />
            </ProtectedRoute>
          } />
          <Route path="/staff/application/:id" element={
            <ProtectedRoute roles={['staff']}>
              <StaffApplicationPage />
            </ProtectedRoute>
          } />

          {/* Admin */}
          <Route path="/admin/staff" element={
            <ProtectedRoute roles={['admin']}>
              <AdminStaffPage />
            </ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}