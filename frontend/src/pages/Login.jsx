import React, { useState } from 'react'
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
  Divider
} from '@mui/material'
import { Key, School } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const Login = () => {
  const navigate = useNavigate()
  const { loginWithEDSL, isAuthenticated } = useAuth()
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [apiKey, setApiKey] = useState('')

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!apiKey.trim()) {
      setError('Please enter your Expected Parrot API key.')
      return
    }

    setLoading(true)
    setError('')

    const result = await loginWithEDSL(apiKey)
    
    if (result.success) {
      navigate('/')
    } else {
      setError(result.error)
    }
    
    setLoading(false)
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
            Sign in with your Expected Parrot API key to begin
          </Typography>
        </Box>

        <Card>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" component="h2" gutterBottom textAlign="center">
              <Key sx={{ mr: 1, verticalAlign: 'middle' }} />
              Login with EDSL
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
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
                placeholder="Enter your API key from expectedparrot.com"
                helperText="Your API key will be used to authenticate with Expected Parrot services"
                sx={{ mb: 3 }}
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading || !apiKey.trim()}
                startIcon={loading ? <CircularProgress size={20} /> : <Key />}
                sx={{ py: 1.5, mb: 3 }}
              >
                {loading ? 'Authenticating...' : 'Login with EDSL'}
              </Button>
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Information about EDSL */}
            <Alert severity="info">
              <Typography variant="subtitle2" gutterBottom>
                Don't have an API key?
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Visit{' '}
                <Link 
                  href="https://www.expectedparrot.com/getting-started" 
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Expected Parrot
                </Link>{' '}
                to create your free account and get $25 in credits.
              </Typography>
              
              <Box component="ul" sx={{ pl: 2, m: 0 }}>
                <Typography component="li" variant="body2" color="text.secondary">
                  No registration required - just use your Expected Parrot key
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Access to multiple AI models (OpenAI, Anthropic, Google)
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Secure session-based authentication
                </Typography>
                <Typography component="li" variant="body2" color="text.secondary">
                  Complete academic review simulation in minutes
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
                Enter your Expected Parrot API key to authenticate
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