import React, { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Grid,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip
} from '@mui/material'
import {
  Upload,
  Assessment,
  Speed,
  Psychology,
  CheckCircle,
  PendingActions,
  Error,
  AccessTime
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { reviewAPI } from '../services/api'

const Home = () => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [recentSessions, setRecentSessions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      fetchRecentSessions()
    }
  }, [isAuthenticated])

  const fetchRecentSessions = async () => {
    setLoading(true)
    try {
      const response = await reviewAPI.getUserSessions()
      setRecentSessions(response.data.slice(0, 5)) // Show only 5 recent sessions
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle color="success" />
      case 'processing':
        return <PendingActions color="warning" />
      case 'error':
        return <Error color="error" />
      default:
        return <AccessTime color="info" />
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

  if (!isAuthenticated) {
    return (
      <Container maxWidth="lg">
        <Box textAlign="center" py={8}>
          <Typography variant="h2" component="h1" gutterBottom>
            Academic Review Simulator
          </Typography>
          <Typography variant="h5" color="text.secondary" paragraph>
            Experience the academic peer review process in minutes, not months
          </Typography>
          
          <Card sx={{ maxWidth: 800, mx: 'auto', mt: 4, mb: 6 }}>
            <CardContent sx={{ p: 4 }}>
              <Grid container spacing={4} alignItems="center">
                <Grid item xs={12} md={4}>
                  <Box textAlign="center">
                    <Upload sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                    <Typography variant="h6">1. Upload</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Upload your PDF paper
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box textAlign="center">
                    <Assessment sx={{ fontSize: 60, color: 'warning.main', mb: 2 }} />
                    <Typography variant="h6">2. Review</Typography>
                    <Typography variant="body2" color="text.secondary">
                      AI generates referee reports
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box textAlign="center">
                    <Speed sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
                    <Typography variant="h6">3. Download</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Get complete review package
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
              
              <Box textAlign="center" mt={4}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => navigate('/login')}
                  sx={{ mr: 2 }}
                >
                  Login with EDSL
                </Button>
              </Box>
            </CardContent>
          </Card>

          <Grid container spacing={4} sx={{ mt: 4 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Psychology sx={{ fontSize: 40, color: 'primary.main', mb: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    AI-Powered Reviews
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Our system uses advanced AI models to simulate realistic academic referee reports,
                    providing detailed feedback on methodology, significance, and clarity.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Speed sx={{ fontSize: 40, color: 'success.main', mb: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    Minutes, Not Months
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Experience the complete academic review process - including author responses
                    and referee rebuttals - in just minutes instead of waiting months.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box py={4}>
        <Typography variant="h3" component="h1" gutterBottom>
          Welcome back!
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          Ready to simulate another academic review process?
        </Typography>

        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  Quick Actions
                </Typography>
                <Box display="flex" gap={2} flexWrap="wrap">
                  <Button
                    variant="contained"
                    startIcon={<Upload />}
                    onClick={() => navigate('/upload')}
                    size="large"
                  >
                    Upload New Paper
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<Assessment />}
                    onClick={() => navigate('/sessions')}
                    size="large"
                  >
                    View My Sessions
                  </Button>
                </Box>
              </CardContent>
            </Card>

            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Expected Processing Time
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'primary.dark' }}>
                      <Assessment sx={{ fontSize: 40, mb: 1 }} />
                      <Typography variant="h6">Referee Reports</Typography>
                      <Typography variant="body2" color="text.secondary">
                        1-2 minutes
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'success.dark' }}>
                      <Speed sx={{ fontSize: 40, mb: 1 }} />
                      <Typography variant="h6">Author Response</Typography>
                      <Typography variant="body2" color="text.secondary">
                        1-2 minutes
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'warning.dark' }}>
                      <Psychology sx={{ fontSize: 40, mb: 1 }} />
                      <Typography variant="h6">Referee Rebuttals</Typography>
                      <Typography variant="body2" color="text.secondary">
                        1 minute
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Recent Sessions
                </Typography>
                {recentSessions.length > 0 ? (
                  <List>
                    {recentSessions.map((session) => (
                      <ListItem key={session.id} sx={{ px: 0 }}>
                        <ListItemIcon>
                          {getStatusIcon(session.status)}
                        </ListItemIcon>
                        <ListItemText
                          primary={session.title}
                          secondary={new Date(session.created_at).toLocaleDateString()}
                        />
                        <Chip
                          label={session.status}
                          color={getStatusColor(session.status)}
                          size="small"
                        />
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Typography variant="body2" color="text.secondary" textAlign="center">
                    No sessions yet. Upload your first paper to get started!
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  )
}

export default Home