import React, { useState } from 'react'
import {
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Link,
  Divider
} from '@mui/material'
import { PersonAdd, Login as LoginIcon, School } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const Login = () => {
  const navigate = useNavigate()
  const { login, register, isAuthenticated } = useAuth()
  
  const [tab, setTab] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  // Login form state
  const [loginData, setLoginData] = useState({
    username: '',
    password: ''
  })
  
  // Registration form state
  const [registerData, setRegisterData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    edsl_api_key: ''
  })

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  const handleTabChange = (event, newValue) => {
    setTab(newValue)
    setError('')
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await login(loginData.username, loginData.password)
    
    if (result.success) {
      navigate('/')
    } else {
      setError(result.error)
    }
    
    setLoading(false)
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (registerData.password !== registerData.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (registerData.password.length < 6) {
      setError('Password must be at least 6 characters long')
      setLoading(false)
      return
    }

    const result = await register({
      username: registerData.username,
      email: registerData.email,
      password: registerData.password,
      edsl_api_key: registerData.edsl_api_key || null
    })
    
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
            Sign in to access AI-powered academic reviews
          </Typography>
        </Box>

        <Card>
          <CardContent sx={{ p: 4 }}>
            <Tabs value={tab} onChange={handleTabChange} centered sx={{ mb: 3 }}>
              <Tab icon={<LoginIcon />} label="Login" />
              <Tab icon={<PersonAdd />} label="Register" />
            </Tabs>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {/* Login Tab */}
            {tab === 0 && (
              <Box component="form" onSubmit={handleLoginSubmit}>
                <TextField
                  fullWidth
                  label="Username"
                  variant="outlined"
                  margin="normal"
                  required
                  value={loginData.username}
                  onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                  disabled={loading}
                />
                
                <TextField
                  fullWidth
                  label="Password"
                  type="password"
                  variant="outlined"
                  margin="normal"
                  required
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  disabled={loading}
                />

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{ mt: 3, py: 1.5 }}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <LoginIcon />}
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </Box>
            )}

            {/* Register Tab */}
            {tab === 1 && (
              <Box component="form" onSubmit={handleRegisterSubmit}>
                <TextField
                  fullWidth
                  label="Username"
                  variant="outlined"
                  margin="normal"
                  required
                  value={registerData.username}
                  onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                  disabled={loading}
                />
                
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  variant="outlined"
                  margin="normal"
                  required
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  disabled={loading}
                />
                
                <TextField
                  fullWidth
                  label="Password"
                  type="password"
                  variant="outlined"
                  margin="normal"
                  required
                  value={registerData.password}
                  onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                  disabled={loading}
                  helperText="Minimum 6 characters"
                />
                
                <TextField
                  fullWidth
                  label="Confirm Password"
                  type="password"
                  variant="outlined"
                  margin="normal"
                  required
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                  disabled={loading}
                />

                <Divider sx={{ my: 2 }} />

                <TextField
                  fullWidth
                  label="EDSL API Key (Optional)"
                  variant="outlined"
                  margin="normal"
                  value={registerData.edsl_api_key}
                  onChange={(e) => setRegisterData({ ...registerData, edsl_api_key: e.target.value })}
                  disabled={loading}
                  helperText="You can add this later in settings. Your account includes $25 in free credits."
                />

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{ mt: 3, py: 1.5 }}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <PersonAdd />}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* EDSL Information */}
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              About EDSL Authentication
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              This application uses <strong>Expected Parrot</strong> and <strong>EDSL</strong> to power 
              the AI-driven academic review simulation. Your account comes with $25 in free credits.
            </Typography>
            <Box component="ul" sx={{ pl: 2, m: 0 }}>
              <Typography component="li" variant="body2" color="text.secondary">
                Access to multiple AI models
              </Typography>
              <Typography component="li" variant="body2" color="text.secondary">
                Secure API key management
              </Typography>
              <Typography component="li" variant="body2" color="text.secondary">
                $25 in free credits included
              </Typography>
              <Typography component="li" variant="body2" color="text.secondary">
                Professional academic review simulation
              </Typography>
            </Box>
            <Box mt={2}>
              <Link 
                href="https://www.expectedparrot.com/getting-started" 
                target="_blank" 
                variant="body2"
              >
                Learn more about Expected Parrot →
              </Link>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}

export default Login