import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../services/api'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Check if user is logged in on app start
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await api.get('/auth/status')
        setIsAuthenticated(response.data.authenticated)
      } catch (error) {
        console.error('Auth check failed:', error)
        setIsAuthenticated(false)
      }
      setLoading(false)
    }

    checkAuth()
  }, [])

  const loginWithEDSL = async (apiKey) => {
    try {
      const formData = new FormData()
      formData.append('api_key', apiKey)
      
      const response = await api.post('/auth/login', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true
      })
      
      setIsAuthenticated(true)
      
      return { success: true, message: response.data.message }
    } catch (error) {
      console.error('EDSL login failed:', error)
      return {
        success: false,
        error: error.response?.data?.detail || 'EDSL authentication failed'
      }
    }
  }

  // Registration removed - EDSL handles user accounts

  const logout = async () => {
    try {
      await api.post('/auth/logout', {}, { withCredentials: true })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setIsAuthenticated(false)
    }
  }

  // EDSL authentication is now handled in loginWithEDSL

  const value = {
    loading,
    isAuthenticated,
    loginWithEDSL,
    logout
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}