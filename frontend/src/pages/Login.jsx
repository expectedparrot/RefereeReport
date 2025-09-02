import React, { useState, useEffect } from 'react'
import {
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  Link,
  Divider,
  Stepper,
  Step,
  StepLabel,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from '@mui/material'
import { Key, School, Launch, CheckCircle, ArrowForward } from '@mui/icons-material'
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
  const [loginSessionId, setLoginSessionId] = useState('')
  const [instructions, setInstructions] = useState([])
  const [currentStep, setCurrentStep] = useState(0) // 0: start, 1: instructions, 2: api key entry
  const [apiKey, setApiKey] = useState('')

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  const startEDSLProcess = async () => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.get('/auth/create-edsl-session')
      
      setLoginUrl(response.data.login_url)
      setLoginSessionId(response.data.session_id)
      setInstructions(response.data.instructions)
      setCurrentStep(1)
      
    } catch (err) {
      console.error('Failed to create EDSL session:', err)
      setError(err.response?.data?.detail || 'Failed to create EDSL session')
    } finally {
      setLoading(false)
    }
  }

  const proceedToApiKey = () => {
    setCurrentStep(2)
  }

  const submitApiKey = async () => {
    if (!apiKey.trim()) {
      setError('Please enter your Expected Parrot API key')
      return
    }

    setLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('session_id', loginSessionId)
      formData.append('api_key', apiKey)

      const response = await api.post('/auth/verify-edsl-key', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true
      })

      if (response.data.success) {
        setSuccess('Successfully authenticated with Expected Parrot!')
        setTimeout(() => {
          navigate('/')
        }, 1500)
      }
      
    } catch (err) {
      console.error('API key verification failed:', err)
      setError(err.response?.data?.detail || 'API key verification failed')
    } finally {
      setLoading(false)
    }
  }

  const getStepperContent = () => {
    const steps = [
      'Start Authentication',
      'Get Expected Parrot API Key',
      'Enter API Key',
      'Complete Login'
    ]
    
    let activeStep = currentStep
    if (success) activeStep = 3
    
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
              Expected Parrot Authentication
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

            {/* Step 0: Start Process */}
            {currentStep === 0 && (
              <Box>
                <Typography variant="body1" paragraph>
                  This application uses EDSL (Expected Parrot Data Science Library) to simulate academic peer reviews with AI agents.
                </Typography>
                
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={startEDSLProcess}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <Key />}
                  sx={{ py: 1.5, mb: 3 }}
                >
                  {loading ? 'Setting up...' : 'Start EDSL Authentication'}
                </Button>
              </Box>
            )}

            {/* Step 1: Instructions */}
            {currentStep === 1 && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Get Your Expected Parrot API Key
                </Typography>
                
                <List sx={{ mb: 3 }}>
                  {instructions.map((instruction, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <ArrowForward color="primary" />
                      </ListItemIcon>
                      <ListItemText primary={instruction} />
                    </ListItem>
                  ))}
                </List>

                <Box mb={3}>
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    href={loginUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    startIcon={<Launch />}
                    sx={{ mb: 2 }}
                  >
                    Open Expected Parrot
                  </Button>
                  
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={proceedToApiKey}
                  >
                    I have my API key
                  </Button>
                </Box>
              </Box>
            )}

            {/* Step 2: API Key Entry */}
            {currentStep === 2 && (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Enter Your Expected Parrot API Key
                </Typography>
                
                <TextField
                  fullWidth
                  label="Expected Parrot API Key"
                  variant="outlined"
                  type="password"
                  margin="normal"
                  required
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  disabled={loading}
                  placeholder="Enter your API key here"
                  helperText="Paste the API key you copied from Expected Parrot"
                  sx={{ mb: 3 }}
                />

                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={submitApiKey}
                  disabled={loading || !apiKey.trim()}
                  startIcon={loading ? <CircularProgress size={20} /> : <CheckCircle />}
                  sx={{ py: 1.5, mb: 2 }}
                >
                  {loading ? 'Verifying...' : 'Verify API Key'}
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => setCurrentStep(1)}
                  disabled={loading}
                >
                  Back to Instructions
                </Button>
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            {/* Information about Expected Parrot */}
            <Alert severity="info">
              <Typography variant="subtitle2" gutterBottom>
                About Expected Parrot
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Expected Parrot provides $25 in free credits when you create an account. Your API key gives you access to:
              </Typography>
              
              <Box component="ul" sx={{ pl: 2, m: 0 }}>
                <Typography component="li" variant="body2" color="text.secondary">
                  Multiple AI models (OpenAI, Anthropic, Google)
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  EDSL framework for AI-powered research
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Academic-quality AI agent simulations
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Secure, professional API management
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
              This application uses EDSL to create AI agents that simulate the complete academic peer review process.
            </Typography>
            
            <Box component="ol" sx={{ pl: 2, m: 0 }}>
              <Typography component="li" variant="body2" paragraph>
                Authenticate with your Expected Parrot API key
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