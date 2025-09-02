import React, { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Alert,
  CircularProgress
} from '@mui/material'
import {
  Visibility,
  MoreVert,
  Download,
  Delete,
  CheckCircle,
  PendingActions,
  Error as ErrorIcon,
  AccessTime,
  Upload as UploadIcon
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { reviewAPI } from '../services/api'

const Sessions = () => {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [menuAnchor, setMenuAnchor] = useState(null)
  const [selectedSession, setSelectedSession] = useState(null)

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      const response = await reviewAPI.getUserSessions()
      setSessions(response.data)
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
      setError('Failed to load sessions.')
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
        return <ErrorIcon color="error" />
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

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleDateString()
  }

  const handleMenuOpen = (event, session) => {
    setMenuAnchor(event.currentTarget)
    setSelectedSession(session)
  }

  const handleMenuClose = () => {
    setMenuAnchor(null)
    setSelectedSession(null)
  }

  const handleViewResults = (sessionId) => {
    navigate(`/results/${sessionId}`)
    handleMenuClose()
  }

  const handleViewProcess = (sessionId) => {
    navigate(`/review/${sessionId}`)
    handleMenuClose()
  }

  const handleDownload = async (sessionId) => {
    try {
      const response = await reviewAPI.downloadResults(sessionId)
      
      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/zip' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `review_results_${sessionId}.zip`
      link.click()
      window.URL.revokeObjectURL(url)
      
    } catch (error) {
      console.error('Download failed:', error)
    }
    handleMenuClose()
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

  return (
    <Container maxWidth="lg">
      <Box py={4}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
          <Box>
            <Typography variant="h3" component="h1" gutterBottom>
              My Review Sessions
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Manage and view your academic paper reviews
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<UploadIcon />}
            onClick={() => navigate('/upload')}
            size="large"
          >
            Upload New Paper
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {sessions.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 8 }}>
              <UploadIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                No sessions yet
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph>
                Upload your first academic paper to start the review simulation process.
              </Typography>
              <Button
                variant="contained"
                startIcon={<UploadIcon />}
                onClick={() => navigate('/upload')}
                size="large"
              >
                Upload First Paper
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent sx={{ p: 0 }}>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Title</TableCell>
                      <TableCell>Paper File</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Completed</TableCell>
                      <TableCell align="center">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sessions.map((session) => (
                      <TableRow key={session.id} hover>
                        <TableCell>
                          <Typography variant="subtitle2" noWrap>
                            {session.title}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary" noWrap>
                            {session.paper_filename}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            {getStatusIcon(session.status)}
                            <Chip
                              label={session.status.toUpperCase()}
                              color={getStatusColor(session.status)}
                              size="small"
                              sx={{ ml: 1 }}
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {formatDateTime(session.created_at)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {session.completed_at 
                              ? formatDateTime(session.completed_at)
                              : '-'
                            }
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Box display="flex" alignItems="center" justifyContent="center">
                            {session.status === 'completed' && (
                              <IconButton
                                size="small"
                                onClick={() => handleViewResults(session.id)}
                                color="primary"
                              >
                                <Visibility />
                              </IconButton>
                            )}
                            
                            <IconButton
                              size="small"
                              onClick={(e) => handleMenuOpen(e, session)}
                            >
                              <MoreVert />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}

        {/* Actions Menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleMenuClose}
        >
          {selectedSession?.status === 'completed' && (
            <MenuItem onClick={() => handleViewResults(selectedSession.id)}>
              <Visibility sx={{ mr: 1 }} />
              View Results
            </MenuItem>
          )}
          
          <MenuItem onClick={() => handleViewProcess(selectedSession?.id)}>
            <PendingActions sx={{ mr: 1 }} />
            View Process
          </MenuItem>
          
          {selectedSession?.status === 'completed' && (
            <MenuItem onClick={() => handleDownload(selectedSession.id)}>
              <Download sx={{ mr: 1 }} />
              Download Results
            </MenuItem>
          )}
        </Menu>
      </Box>
    </Container>
  )
}

export default Sessions