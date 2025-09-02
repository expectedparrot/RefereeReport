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
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from '@mui/material'
import { Key, CheckCircle, Info, Security, AttachMoney } from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'

const EDSLAuth = () => {
  const { authenticateEDSL } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [apiKey, setApiKey] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!apiKey.trim()) {
      setError('Please enter your EDSL API key.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    const result = await authenticateEDSL(apiKey)
    
    if (result.success) {
      setSuccess('EDSL authentication successful! You can now process academic papers.')
      setApiKey('') // Clear the key from form
    } else {
      setError(result.error)
    }
    
    setLoading(false)
  }

  return (
    <Container maxWidth="md">
      <Box py={4}>
        <Typography variant="h3" component="h1" gutterBottom>
          EDSL Authentication
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          Configure your Expected Parrot API key to enable AI-powered academic reviews.
        </Typography>

        <Card sx={{ mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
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

            <Box component="form" onSubmit={handleSubmit}>
              <TextField
                fullWidth
                label="Expected Parrot API Key"
                variant="outlined"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={loading}
                helperText="Enter your API key from Expected Parrot to enable AI processing"
                sx={{ mb: 3 }}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading || !apiKey.trim()}
                startIcon={loading ? <CircularProgress size={20} /> : <Key />}
                sx={{ px: 4 }}
              >
                {loading ? 'Authenticating...' : 'Authenticate with EDSL'}
              </Button>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Alert severity="info">
              <Typography variant="subtitle2" gutterBottom>
                Don't have an API key?
              </Typography>
              <Typography variant="body2">
                Visit{' '}
                <Link 
                  href="https://www.expectedparrot.com/getting-started" 
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Expected Parrot
                </Link>{' '}
                to create your account and get your free API key with $25 in credits.
              </Typography>
            </Alert>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h5" gutterBottom>
              <Info sx={{ mr: 1, verticalAlign: 'middle' }} />
              About EDSL & Expected Parrot
            </Typography>
            
            <Typography variant="body1" paragraph>
              EDSL (Expected Parrot Data Science Library) is an open-source Python package that enables 
              AI-powered surveys and experiments. Expected Parrot provides the cloud infrastructure 
              and access to multiple AI models.
            </Typography>

            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              Key Features:
            </Typography>
            
            <List>
              <ListItem>
                <ListItemIcon>
                  <Security color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary="Secure API Key Management"
                  secondary="Your API keys are stored securely and never exposed"
                />
              </ListItem>
              
              <ListItem>
                <ListItemIcon>
                  <AttachMoney color="success" />
                </ListItemIcon>
                <ListItemText
                  primary="$25 Free Credits"
                  secondary="New accounts receive $25 in free credits to get started"
                />
              </ListItem>
              
              <ListItem>
                <ListItemIcon>
                  <CheckCircle color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary="Multiple AI Models"
                  secondary="Access to Anthropic, OpenAI, Google, and other leading AI providers"
                />
              </ListItem>
            </List>

            <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
              How It Works:
            </Typography>
            
            <Box component="ol" sx={{ pl: 2 }}>
              <Typography component="li" variant="body2" paragraph>
                Your API key authenticates your requests to the Expected Parrot service
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                EDSL creates AI agents with different academic personas and expertise
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                These agents simulate the entire peer review process including referee reports, 
                author responses, and rebuttals
              </Typography>
              <Typography component="li" variant="body2" paragraph>
                The complete review package is generated and made available for download
              </Typography>
            </Box>

            <Box textAlign="center" mt={4}>
              <Button 
                variant="outlined" 
                href="https://docs.expectedparrot.com/" 
                target="_blank"
                rel="noopener noreferrer"
              >
                View Documentation
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}

export default EDSLAuth