import axios from 'axios'

// Create axios instance with base configuration
export const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add request interceptor for auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('accessToken')
      delete api.defaults.headers.common['Authorization']
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// API methods for different endpoints
export const reviewAPI = {
  // Upload paper
  uploadPaper: async (title, file) => {
    const formData = new FormData()
    formData.append('title', title)
    formData.append('file', file)
    
    return api.post('/papers/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  // Start review process
  startReview: (sessionId) => {
    return api.post(`/reviews/${sessionId}/start`)
  },

  // Get review status
  getReviewStatus: (sessionId) => {
    return api.get(`/reviews/${sessionId}/status`)
  },

  // Get review results
  getReviewResults: (sessionId) => {
    return api.get(`/reviews/${sessionId}`)
  },

  // Download results
  downloadResults: (sessionId) => {
    return api.get(`/reviews/${sessionId}/download`, {
      responseType: 'blob',
    })
  },

  // Get user sessions
  getUserSessions: () => {
    return api.get('/reviews')
  },
}