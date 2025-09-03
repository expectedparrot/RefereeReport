import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Grid,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Alert,
  CircularProgress,
  Chip,
  Paper,
  Collapse
} from '@mui/material'
import { 
  PlayArrow, 
  Assessment, 
  Reply, 
  SwapHoriz, 
  Visibility,
  CheckCircle,
  Error as ErrorIcon,
  Schedule,
  Settings,
  ExpandMore,
  ExpandLess
} from '@mui/icons-material'
import { reviewAPI } from '../services/api'
import ReviewConfiguration from '../components/ReviewConfiguration'

const ReviewProcess = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [startingReview, setStartingReview] = useState(false)
  const [error, setError] = useState('')
  const [statusInterval, setStatusInterval] = useState(null)
  const [showConfiguration, setShowConfiguration] = useState(false)
  const [reviewConfig, setReviewConfig] = useState(null)

  const steps = [
    {
      label: 'Referee Reports',
      description: 'AI referees analyze your paper and provide detailed reviews',
      icon: <Assessment />,
      stage: 'referee_reports'
    },
    {
      label: 'Author Response',
      description: 'AI author responds to referee comments and concerns',
      icon: <Reply />,
      stage: 'author_response'
    },
    {
      label: 'Referee Rebuttals',
      description: 'Referees evaluate the author response and provide final recommendations',
      icon: <SwapHoriz />,
      stage: 'referee_rebuttals'
    }
  ]

  useEffect(() => {
    fetchSessionData()
    return () => {
      if (statusInterval) {
        clearInterval(statusInterval)
      }
    }
  }, [sessionId])

  const fetchSessionData = async () => {
    try {
      const response = await reviewAPI.getReviewResults(sessionId)
      setSession(response.data)
      
      // If processing, start status polling
      if (response.data.status === 'processing') {
        startStatusPolling()
      }
    } catch (error) {
      console.error('Failed to fetch session:', error)
      setError('Failed to load review session.')
    } finally {
      setLoading(false)
    }
  }

  const startStatusPolling = () => {
    const interval = setInterval(async () => {
      try {
        const response = await reviewAPI.getReviewStatus(sessionId)
        setSession(prevSession => ({ 
          ...prevSession, 
          status: response.data.status,
          processing_stage: response.data.processing_stage,
          error_message: response.data.error_message
        }))
        
        if (response.data.status === 'completed') {
          clearInterval(interval)
          // Refresh full session data
          fetchSessionData()
        } else if (response.data.status === 'error') {
          clearInterval(interval)
          setError(response.data.error_message || 'An error occurred during processing')
        }
      } catch (error) {
        console.error('Status polling error:', error)
      }
    }, 3000)
    
    setStatusInterval(interval)
  }

  const handleStartReview = async () => {
    setStartingReview(true)
    setError('')

    try {
      // Use review configuration if available
      const config = reviewConfig || {}
      await reviewAPI.startReview(sessionId, config)
      setSession(prevSession => ({ ...prevSession, status: 'processing', processing_stage: 'referee_reports' }))
      startStatusPolling()
      setShowConfiguration(false) // Hide configuration after starting
    } catch (error) {
      console.error('Failed to start review:', error)
      setError(error.response?.data?.detail || 'Failed to start review process')
    } finally {
      setStartingReview(false)
    }
  }

  const handleConfigurationChange = (config) => {
    setReviewConfig(config)
  }

  const getActiveStep = () => {
    if (!session) return -1
    
    switch (session.processing_stage) {
      case 'referee_reports':
        return 0
      case 'author_response':
        return 1
      case 'referee_rebuttals':
        return 2
      case 'completed':
        return 3
      default:
        return -1
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success'
      case 'processing':
        return 'warning'
      case 'error':
        return 'error'
      default:
        return 'default'
    }
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <Container maxWidth="md">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress size={60} />
        </Box>
      </Container>
    )
  }

  if (!session) {
    return (
      <Container maxWidth="md">
        <Box py={4}>
          <Alert severity="error">
            Review session not found.
          </Alert>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box py={4}>
        <Grid container spacing={4}>
          <Grid item xs={12}>
            <Card>
              <CardContent sx={{ p: 4 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={3}>
                  <Box>
                    <Typography variant="h4" gutterBottom>
                      {session.title}
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Paper: {session.paper_filename}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Uploaded: {formatDateTime(session.created_at)}
                    </Typography>
                  </Box>
                  <Chip 
                    label={session.status.toUpperCase()} 
                    color={getStatusColor(session.status)}
                    size="large"
                  />
                </Box>

                {error && (
                  <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                  </Alert>
                )}

                {/* Progress Stepper */}
                <Card variant="outlined" sx={{ mb: 4 }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Review Progress
                    </Typography>
                    <Stepper activeStep={getActiveStep()} orientation="vertical">
                      {steps.map((step, index) => (
                        <Step key={step.label}>
                          <StepLabel
                            icon={
                              getActiveStep() > index ? (
                                <CheckCircle color="success" />
                              ) : getActiveStep() === index ? (
                                <CircularProgress size={24} />
                              ) : (
                                step.icon
                              )
                            }
                          >
                            {step.label}
                          </StepLabel>
                          <StepContent>
                            <Typography variant="body2" color="text.secondary">
                              {step.description}
                            </Typography>
                          </StepContent>
                        </Step>
                      ))}
                    </Stepper>
                  </CardContent>
                </Card>

                {/* Configuration Section */}
                {session.status === 'uploaded' && (
                  <Card variant="outlined" sx={{ mb: 4 }}>
                    <CardContent>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="h6">
                          <Settings sx={{ mr: 1, verticalAlign: 'middle' }} />
                          Review Configuration
                        </Typography>
                        <Button
                          startIcon={showConfiguration ? <ExpandLess /> : <ExpandMore />}
                          onClick={() => setShowConfiguration(!showConfiguration)}
                          variant="outlined"
                          size="small"
                        >
                          {showConfiguration ? 'Hide' : 'Show'} Configuration
                        </Button>
                      </Box>
                      <Collapse in={showConfiguration}>
                        <ReviewConfiguration onConfigChange={handleConfigurationChange} />
                      </Collapse>
                    </CardContent>
                  </Card>
                )}

                {/* Action Buttons */}
                <Box textAlign="center">
                  {session.status === 'uploaded' && (
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={startingReview ? <CircularProgress size={20} /> : <PlayArrow />}
                      onClick={handleStartReview}
                      disabled={startingReview}
                      sx={{ px: 4, py: 1.5 }}
                    >
                      {startingReview ? 'Starting...' : 'Start Review Process'}
                    </Button>
                  )}

                  {session.status === 'processing' && (
                    <Box>
                      <CircularProgress sx={{ mb: 2 }} />
                      <Typography variant="h6" gutterBottom>
                        Processing...
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Current stage: {session.processing_stage?.replace('_', ' ').toUpperCase()}
                      </Typography>
                    </Box>
                  )}

                  {session.status === 'completed' && (
                    <Box>
                      <Button
                        variant="contained"
                        color="success"
                        size="large"
                        startIcon={<Visibility />}
                        onClick={() => navigate(`/results/${sessionId}`)}
                        sx={{ px: 4, py: 1.5, mr: 2 }}
                      >
                        View Results
                      </Button>
                      <Button
                        variant="outlined"
                        color="primary"
                        size="large"
                        onClick={() => {
                          window.open(`/api/reviews/${sessionId}/download-word`, '_blank')
                        }}
                        sx={{ px: 4, py: 1.5 }}
                      >
                        Download Word Report
                      </Button>
                    </Box>
                  )}

                  {session.status === 'error' && (
                    <Box>
                      <Alert severity="error" sx={{ mb: 3 }}>
                        <Box display="flex" alignItems="center">
                          <ErrorIcon sx={{ mr: 1 }} />
                          <Typography variant="subtitle2">Processing Error</Typography>
                        </Box>
                        <Typography variant="body2">
                          {session.error_message || 'An error occurred during processing.'}
                        </Typography>
                      </Alert>
                      <Button
                        variant="contained"
                        color="warning"
                        startIcon={<PlayArrow />}
                        onClick={handleStartReview}
                        disabled={startingReview}
                      >
                        Retry Process
                      </Button>
                    </Box>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Schedule sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Expected Timeline
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Total processing time: 3-5 minutes
                </Typography>
                
                <Box>
                  {steps.map((step, index) => (
                    <Paper 
                      key={step.label} 
                      sx={{ 
                        p: 2, 
                        mb: 2, 
                        bgcolor: getActiveStep() > index ? 'success.dark' : 
                                getActiveStep() === index ? 'warning.dark' : 'background.paper'
                      }}
                    >
                      <Box display="flex" alignItems="center" mb={1}>
                        {getActiveStep() > index ? (
                          <CheckCircle color="success" sx={{ mr: 1 }} />
                        ) : getActiveStep() === index ? (
                          <CircularProgress size={20} sx={{ mr: 1 }} />
                        ) : (
                          React.cloneElement(step.icon, { sx: { mr: 1 } })
                        )}
                        <Typography variant="subtitle2">
                          {step.label}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {index < 2 ? '1-2 minutes' : '1 minute'}
                      </Typography>
                    </Paper>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  )
}

export default ReviewProcess