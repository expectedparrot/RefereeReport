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
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Check if user is logged in on app start
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('accessToken')
      if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
        try {
          const response = await api.get('/auth/me')
          setUser(response.data)
          setIsAuthenticated(true)
        } catch (error) {
          console.error('Auth check failed:', error)
          localStorage.removeItem('accessToken')
          delete api.defaults.headers.common['Authorization']
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, [])

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password })
      const { access_token, ...userData } = response.data
      
      localStorage.setItem('accessToken', access_token)
      api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
      
      setUser(userData)
      setIsAuthenticated(true)
      
      return { success: true }
    } catch (error) {
      console.error('Login failed:', error)
      return {
        success: false,
        error: error.response?.data?.detail || 'Login failed'
      }
    }
  }

  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData)
      const { access_token, ...userInfo } = response.data
      
      localStorage.setItem('accessToken', access_token)
      api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
      
      setUser(userInfo)
      setIsAuthenticated(true)
      
      return { success: true }
    } catch (error) {
      console.error('Registration failed:', error)
      return {
        success: false,
        error: error.response?.data?.detail || 'Registration failed'
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('accessToken')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
    setIsAuthenticated(false)
  }

  const authenticateEDSL = async (apiKey) => {
    try {
      const formData = new FormData()
      formData.append('api_key', apiKey)
      
      const response = await api.post('/edsl/authenticate', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      
      return { success: true, message: response.data.message }
    } catch (error) {
      console.error('EDSL authentication failed:', error)
      return {
        success: false,
        error: error.response?.data?.detail || 'EDSL authentication failed'
      }
    }
  }

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    authenticateEDSL
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}