import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import axiosInstance from '../api/axiosInstance'

const AuthContext = createContext(null)

const TOKEN_KEY = 'hp_token'
const USER_KEY  = 'hp_user'

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  // Rehydrate from localStorage on mount
  useEffect(() => {
    try {
      const token = localStorage.getItem(TOKEN_KEY)
      const stored = localStorage.getItem(USER_KEY)
      if (token && stored) {
        const parsed = JSON.parse(stored)
        // Sync must_change_password flag from hp_mcp (written at login/signup)
        const mcp = JSON.parse(localStorage.getItem('hp_mcp') ?? 'false')
        axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`
        setUser({ ...parsed, must_change_password: mcp })
      }
    } catch {
      // corrupted storage — clear it
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    } finally {
      setLoading(false)
    }
  }, [])

  const saveAuth = useCallback((token, userObj) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(userObj))
    axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`
    setUser(userObj)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem('hp_mcp')
    delete axiosInstance.defaults.headers.common['Authorization']
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading, saveAuth, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}