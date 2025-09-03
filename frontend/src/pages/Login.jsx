import React, { useState, useEffect } from 'react'
import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Alert,
  CircularProgress,
  Link,
  Stepper,
  Step,
  StepLabel
} from '@mui/material'
import { Key, School, Launch, CheckCircle } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'

const Login = () => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loginUrl, setLoginUrl] = useState('')
  const [authSessionId, setAuthSessionId] = useState('')
  const [currentStep, setCurrentStep] = useState(0) // 0: start, 1: waiting for auth
  const [pollingInterval, setPollingInterval] = useState(null)

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval)
      }
    }
  }, [pollingInterval])

  const startEDSLAuth = async () => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.get('/auth/start-edsl-login')
      
      setLoginUrl(response.data.login_url)
      setAuthSessionId(response.data.session_id)
      setCurrentStep(1)
      
      // Open Expected Parrot login in new tab
      window.open(response.data.login_url, '_blank')
      
      // Start polling for authentication completion
      startPolling(response.data.session_id)
      
    } catch (err) {
      console.error('Failed to start EDSL authentication:', err)
      setError(err.response?.data?.detail || 'Failed to start EDSL authentication')
      setLoading(false)
    }
  }

  const startPolling = (sessionId) => {
    const interval = setInterval(async () => {
      try {
        const response = await api.get(`/auth/check-edsl-login/${sessionId}`)
        
        if (response.data.status === 'completed') {
          clearInterval(interval)
          setPollingInterval(null)
          setSuccess('Successfully authenticated with Expected Parrot!')
          setLoading(false)
          
          // Wait a moment then navigate to reload auth context
          setTimeout(() => {
            window.location.href = '/'
          }, 1000)
        } else if (response.data.status === 'timeout') {
          clearInterval(interval)
          setPollingInterval(null)
          setError('Authentication timed out. Please try again.')
          setLoading(false)
          setCurrentStep(0)
        } else if (response.data.status === 'error') {
          clearInterval(interval)
          setPollingInterval(null)
          setError(response.data.message || 'Authentication error occurred')
          setLoading(false)
          setCurrentStep(0)
        }
        // Continue polling if status is 'waiting'
        
      } catch (err) {
        console.error('Polling error:', err)
        clearInterval(interval)
        setPollingInterval(null)
        setError('Error checking authentication status')
        setLoading(false)
        setCurrentStep(0)
      }
    }, 3000) // Poll every 3 seconds

    setPollingInterval(interval)
  }

  const cancelAuth = () => {
    if (pollingInterval) {
      clearInterval(pollingInterval)
      setPollingInterval(null)
    }
    setLoading(false)
    setCurrentStep(0)
    setAuthSessionId('')
    setLoginUrl('')
  }

  const retryAuth = () => {
    if (authSessionId && loginUrl) {
      window.open(loginUrl, '_blank')
      startPolling(authSessionId)
    } else {
      startEDSLAuth()
    }
  }

  const getStepperContent = () => {
    const steps = [
      'Start Authentication',
      'Complete Login on Expected Parrot',
      'Authentication Complete'
    ]
    
    let activeStep = currentStep
    if (success) activeStep = 2
    
    return (
      <Box mb={4}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>
    )
  }

  return (
    <Container maxWidth="sm">
      <Box py={8}>
        <Box textAlign="center" mb={4}>
          <School sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
          <Typography variant="h4" component="h1" gutterBottom>
            Academic Review Simulator
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Powered by EDSL & Expected Parrot AI
          </Typography>
        </Box>

        <Card>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" component="h2" gutterBottom textAlign="center">
              <Key sx={{ mr: 1, verticalAlign: 'middle' }} />
              EDSL Authentication
            </Typography>

            {currentStep > 0 && getStepperContent()}

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success" sx={{ mb: 3 }}>
                {success}
              </Alert>
            )}

            {/* Step 0: Start Authentication */}
            {currentStep === 0 && (
              <Box>
                <Typography variant="body1" paragraph>
                  This application uses EDSL's native authentication system to connect with Expected Parrot. 
                  You'll be redirected to Expected Parrot to complete the login process.
                </Typography>
                
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={startEDSLAuth}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <Key />}
                  sx={{ py: 1.5, mb: 3 }}
                >
                  {loading ? 'Starting authentication...' : 'Authenticate with Expected Parrot'}
                </Button>

                <Alert severity="info">
                  <Typography variant="subtitle2" gutterBottom>
                    About Expected Parrot
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2 }}>
                    Expected Parrot provides $25 in free credits when you create an account. 
                    This gives you access to multiple AI models for academic research simulations.
                  </Typography>
                </Alert>
              </Box>
            )}

            {/* Step 1: Waiting for Authentication */}
            {currentStep === 1 && (
              <Box textAlign="center">
                <CircularProgress sx={{ mb: 3 }} />
                
                <Typography variant="h6" gutterBottom>
                  Waiting for Authentication
                </Typography>
                
                <Typography variant="body1" paragraph>
                  A new tab should have opened with Expected Parrot's login page. 
                  Please complete the login process there.
                </Typography>
                
                <Box mb={3}>
                  <Button
                    variant="outlined"
                    onClick={retryAuth}
                    startIcon={<Launch />}
                    sx={{ mr: 2 }}
                  >
                    Open Login Page Again
                  </Button>
                  
                  <Button
                    variant="outlined"
                    onClick={cancelAuth}
                    color="secondary"
                  >
                    Cancel
                  </Button>
                </Box>

                <Alert severity="info">
                  <Typography variant="body2">
                    This page will automatically update once you complete the login on Expected Parrot.
                  </Typography>
                </Alert>
              </Box>
            )}
          </CardContent>
        </Card>

        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              How It Works
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              This application uses EDSL's native login system, which means your authentication 
              is handled exactly the same way as the EDSL Python library.
            </Typography>
            
            <Box component="ol" sx={{ pl: 2, m: 0 }}>
              <Typography component="li" variant="body2" paragraph>
                Click "Authenticate with Expected Parrot" to generate a secure login session
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                Complete login on Expected Parrot (new tab opens automatically)
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                Return here - you'll be automatically authenticated
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                Upload academic papers and generate AI-powered peer reviews
              </Typography>
            </Box>

            <Box mt={2}>
              <Link 
                href="https://docs.expectedparrot.com/" 
                target="_blank" 
                variant="body2"
                rel="noopener noreferrer"
              >
                Learn more about EDSL & Expected Parrot →
              </Link>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}

export default Login