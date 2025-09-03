import axios from 'axios'

// Create axios instance with base configuration
export const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important for cookie-based auth
})

// Request interceptor (cookies are sent automatically)
api.interceptors.request.use(
  (config) => {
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
      // Session expired or invalid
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
  startReview: (sessionId, config = {}) => {
    return api.post(`/reviews/${sessionId}/start`, config)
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
  }
}