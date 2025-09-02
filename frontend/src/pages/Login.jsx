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
  Divider,
  Stepper,
  Step,
  StepLabel
} from '@mui/material'
import { Key, School, Launch, CheckCircle, HourglassEmpty } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'

const Login = () => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginUrl, setLoginUrl] = useState('')
  const [loginSessionId, setLoginSessionId] = useState('')
  const [loginStatus, setLoginStatus] = useState('idle') // idle, url_generated, waiting, completed, failed
  const [statusMessage, setStatusMessage] = useState('')

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  // Poll login status when waiting
  useEffect(() => {
    let pollInterval;
    
    if (loginStatus === 'waiting' && loginSessionId) {
      pollInterval = setInterval(async () => {
        try {
          const response = await api.get(`/auth/check-edsl-login/${loginSessionId}`)
          
          if (response.data.status === 'completed') {
            setLoginStatus('completed')
            setStatusMessage('Login completed! Redirecting...')
            clearInterval(pollInterval)
            
            // Set session cookie and redirect
            const completeResponse = await api.post('/auth/complete-edsl-login', 
              new URLSearchParams({ login_session_id: loginSessionId }),
              {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                withCredentials: true
              }
            )
            
            if (completeResponse.data.success) {
              navigate('/')
            }
          } else if (response.data.status === 'failed') {
            setLoginStatus('failed')
            setError('Login failed or timed out. Please try again.')
            clearInterval(pollInterval)
          }
          // else keep waiting
          
        } catch (err) {
          console.error('Error checking login status:', err)
          setError('Error checking login status')
          clearInterval(pollInterval)
        }
      }, 2000) // Poll every 2 seconds
    }
    
    return () => {
      if (pollInterval) clearInterval(pollInterval)
    }
  }, [loginStatus, loginSessionId, navigate])

  const startEDSLLogin = async () => {
    setLoading(true)
    setError('')
    setLoginStatus('idle')

    try {
      const response = await api.get('/auth/start-edsl-login')
      
      setLoginUrl(response.data.login_url)
      setLoginSessionId(response.data.session_id)
      setLoginStatus('url_generated')
      setStatusMessage('Click the button below to authenticate with Expected Parrot')
      
    } catch (err) {
      console.error('Failed to start EDSL login:', err)
      setError(err.response?.data?.detail || 'Failed to start EDSL login')
      setLoginStatus('failed')
    } finally {
      setLoading(false)
    }
  }

  const openLoginUrl = () => {
    if (loginUrl) {
      window.open(loginUrl, '_blank')
      setLoginStatus('waiting')
      setStatusMessage('Complete the login on Expected Parrot, then return here')
    }
  }

  const getStepperContent = () => {
    const steps = [
      'Start Login Process',
      'Visit Expected Parrot',
      'Complete Authentication',
      'Return to App'
    ]
    
    let activeStep = 0
    if (loginStatus === 'url_generated') activeStep = 1
    if (loginStatus === 'waiting') activeStep = 2  
    if (loginStatus === 'completed') activeStep = 3
    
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
            Authenticate with Expected Parrot to begin
          </Typography>
        </Box>

        <Card>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" component="h2" gutterBottom textAlign="center">
              <Key sx={{ mr: 1, verticalAlign: 'middle' }} />
              EDSL Authentication
            </Typography>

            {loginStatus !== 'idle' && getStepperContent()}

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {statusMessage && !error && (
              <Alert severity="info" sx={{ mb: 3 }}>
                {statusMessage}
              </Alert>
            )}

            {/* Step 1: Start login process */}
            {loginStatus === 'idle' && (
              <Button
                fullWidth
                variant="contained"
                size="large"
                onClick={startEDSLLogin}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <Key />}
                sx={{ py: 1.5, mb: 3 }}
              >
                {loading ? 'Starting EDSL Login...' : 'Start EDSL Login'}
              </Button>
            )}

            {/* Step 2: Open login URL */}
            {loginStatus === 'url_generated' && (
              <Button
                fullWidth
                variant="contained"
                size="large"
                color="secondary"
                onClick={openLoginUrl}
                startIcon={<Launch />}
                sx={{ py: 1.5, mb: 3 }}
              >
                Open Expected Parrot Login
              </Button>
            )}

            {/* Step 3: Waiting for completion */}
            {loginStatus === 'waiting' && (
              <Box textAlign="center" py={3}>
                <HourglassEmpty sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Waiting for Authentication
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Please complete the login process on Expected Parrot, then return to this page.
                  We'll automatically detect when you're authenticated.
                </Typography>
                <CircularProgress size={24} />
              </Box>
            )}

            {/* Step 4: Completed */}
            {loginStatus === 'completed' && (
              <Box textAlign="center" py={3}>
                <CheckCircle sx={{ fontSize: 48, color: 'success.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom color="success.main">
                  Authentication Successful!
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Redirecting to dashboard...
                </Typography>
                <CircularProgress size={24} sx={{ mt: 2 }} />
              </Box>
            )}

            {/* Show login URL if available */}
            {loginUrl && loginStatus !== 'completed' && (
              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Manual Login URL:
                </Typography>
                <Link 
                  href={loginUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="body2"
                  sx={{ wordBreak: 'break-all' }}
                >
                  {loginUrl}
                </Link>
              </Alert>
            )}

            <Divider sx={{ my: 3 }} />

            {/* Information about EDSL */}
            <Alert severity="info">
              <Typography variant="subtitle2" gutterBottom>
                About EDSL Authentication
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                EDSL uses Expected Parrot's secure authentication system. When you click the login button above, you'll be taken to Expected Parrot where you can:
              </Typography>
              
              <Box component="ul" sx={{ pl: 2, m: 0 }}>
                <Typography component="li" variant="body2" color="text.secondary">
                  Create a free account (if you don't have one)
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Get $25 in free credits to start
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Access multiple AI models (OpenAI, Anthropic, Google)
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Return here automatically authenticated
                </Typography>
              </Box>
            </Alert>
          </CardContent>
        </Card>

        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              How It Works
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              This application uses EDSL (Expected Parrot Data Science Library) to create AI agents 
              that simulate the complete academic peer review process.
            </Typography>
            
            <Box component="ol" sx={{ pl: 2, m: 0 }}>
              <Typography component="li" variant="body2" paragraph>
                Authenticate with Expected Parrot (secure OAuth-like flow)
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                Upload your academic paper (PDF format)
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                AI referees generate detailed review reports
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                AI author creates professional responses
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                Download complete review package as ZIP file
              </Typography>
            </Box>

            <Box mt={2}>
              <Link 
                href="https://docs.expectedparrot.com/" 
                target="_blank" 
                variant="body2"
                rel="noopener noreferrer"
              >
                Learn more about EDSL →
              </Link>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}

export default Login