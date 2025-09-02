import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Grid,
  Alert,
  CircularProgress,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  Paper
} from '@mui/material'
import { 
  Download,
  Upload as UploadIcon,
  History,
  Assessment,
  Reply,
  SwapHoriz,
  ExpandMore,
  CheckCircle,
  Schedule,
  PictureAsPdf
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { reviewAPI } from '../services/api'

const Results = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchResults()
  }, [sessionId])

  const fetchResults = async () => {
    try {
      const response = await reviewAPI.getReviewResults(sessionId)
      setSession(response.data)
      
      if (response.data.status !== 'completed') {
        setError('Review process is not completed yet.')
      }
    } catch (error) {
      console.error('Failed to fetch results:', error)
      setError('Failed to load review results.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const response = await reviewAPI.downloadResults(sessionId)
      
      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/zip' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${session.title}_review_results.zip`
      link.click()
      window.URL.revokeObjectURL(url)
      
    } catch (error) {
      console.error('Download failed:', error)
      setError('Failed to download results.')
    } finally {
      setDownloading(false)
    }
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  const calculateProcessingTime = () => {
    if (session?.completed_at && session?.created_at) {
      const start = new Date(session.created_at)
      const end = new Date(session.completed_at)
      const diffMinutes = (end - start) / (1000 * 60)
      return Math.round(diffMinutes * 10) / 10 // Round to 1 decimal
    }
    return 'N/A'
  }

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress size={60} />
        </Box>
      </Container>
    )
  }

  if (error || !session) {
    return (
      <Container maxWidth="lg">
        <Box py={4}>
          <Alert severity="error">
            {error || 'Review results not found.'}
          </Alert>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box py={4}>
        {/* Header */}
        <Card sx={{ mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={3}>
              <Box flex={1}>
                <Typography variant="h4" gutterBottom>
                  <CheckCircle color="success" sx={{ mr: 2, verticalAlign: 'middle' }} />
                  Review Results: {session.title}
                </Typography>
                <Grid container spacing={2} sx={{ mt: 2 }}>
                  <Grid item>
                    <Typography variant="body2" color="text.secondary">
                      <PictureAsPdf sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Paper: {session.paper_filename}
                    </Typography>
                  </Grid>
                  <Grid item>
                    <Typography variant="body2" color="text.secondary">
                      <Schedule sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Completed: {formatDateTime(session.completed_at)}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
              <Button
                variant="contained"
                startIcon={downloading ? <CircularProgress size={20} /> : <Download />}
                onClick={handleDownload}
                disabled={downloading}
                size="large"
              >
                {downloading ? 'Downloading...' : 'Download All'}
              </Button>
            </Box>
            <Chip label="Completed" color="success" size="large" />
          </CardContent>
        </Card>

        {/* Review Content */}
        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            {/* Referee Reports */}
            <Accordion defaultExpanded sx={{ mb: 2 }}>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Assessment color="primary" sx={{ mr: 2 }} />
                <Typography variant="h6">Referee Reports</Typography>
              </AccordionSummary>
              <AccordionDetails>
                {session.referee_reports ? (
                  <Paper sx={{ p: 3, bgcolor: 'background.default' }}>
                    <Typography 
                      variant="body2" 
                      component="pre" 
                      sx={{ 
                        whiteSpace: 'pre-wrap', 
                        fontFamily: 'monospace',
                        lineHeight: 1.6
                      }}
                    >
                      {session.referee_reports}
                    </Typography>
                  </Paper>
                ) : (
                  <Alert severity="info">No referee reports available.</Alert>
                )}
              </AccordionDetails>
            </Accordion>

            {/* Author Response */}
            <Accordion sx={{ mb: 2 }}>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Reply color="success" sx={{ mr: 2 }} />
                <Typography variant="h6">Author Response</Typography>
              </AccordionSummary>
              <AccordionDetails>
                {session.author_response ? (
                  <Paper sx={{ p: 3, bgcolor: 'background.default' }}>
                    <Typography 
                      variant="body2" 
                      component="pre" 
                      sx={{ 
                        whiteSpace: 'pre-wrap', 
                        fontFamily: 'monospace',
                        lineHeight: 1.6
                      }}
                    >
                      {session.author_response}
                    </Typography>
                  </Paper>
                ) : (
                  <Alert severity="info">No author response available.</Alert>
                )}
              </AccordionDetails>
            </Accordion>

            {/* Referee Rebuttals */}
            <Accordion sx={{ mb: 2 }}>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <SwapHoriz color="warning" sx={{ mr: 2 }} />
                <Typography variant="h6">Referee Rebuttals</Typography>
              </AccordionSummary>
              <AccordionDetails>
                {session.referee_rebuttals ? (
                  <Paper sx={{ p: 3, bgcolor: 'background.default' }}>
                    <Typography 
                      variant="body2" 
                      component="pre" 
                      sx={{ 
                        whiteSpace: 'pre-wrap', 
                        fontFamily: 'monospace',
                        lineHeight: 1.6
                      }}
                    >
                      {session.referee_rebuttals}
                    </Typography>
                  </Paper>
                ) : (
                  <Alert severity="info">No referee rebuttals available.</Alert>
                )}
              </AccordionDetails>
            </Accordion>
          </Grid>

          <Grid item xs={12} md={4}>
            {/* Action Buttons */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Actions
                </Typography>
                <Box display="flex" flexDirection="column" gap={2}>
                  <Button
                    variant="contained"
                    startIcon={<Download />}
                    onClick={handleDownload}
                    disabled={downloading}
                    fullWidth
                  >
                    Download All Results
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<UploadIcon />}
                    onClick={() => navigate('/upload')}
                    fullWidth
                  >
                    Upload Another Paper
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<History />}
                    onClick={() => navigate('/sessions')}
                    fullWidth
                  >
                    View All Sessions
                  </Button>
                </Box>
              </CardContent>
            </Card>

            {/* Review Summary */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Review Summary
                </Typography>
                <Divider sx={{ mb: 2 }} />
                
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Referees
                    </Typography>
                    <Typography variant="h6">3</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Processing Time
                    </Typography>
                    <Typography variant="h6">{calculateProcessingTime()} min</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Status
                    </Typography>
                    <Chip label="Complete" color="success" size="small" />
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Format
                    </Typography>
                    <Chip label="Academic" color="info" size="small" />
                  </Grid>
                </Grid>

                <Box mt={3}>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    This simulated review process included comprehensive referee reports, 
                    detailed author responses, and thorough referee rebuttals following 
                    standard academic review practices.
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  )
}

export default Results