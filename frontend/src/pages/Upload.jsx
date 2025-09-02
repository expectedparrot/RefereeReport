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
  Paper,
  Grid,
  Chip
} from '@mui/material'
import { Upload as UploadIcon, PictureAsPdf, Schedule, Assessment } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { reviewAPI } from '../services/api'

const Upload = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [dragOver, setDragOver] = useState(false)
  
  const [formData, setFormData] = useState({
    title: '',
    file: null
  })

  const handleFileChange = (file) => {
    // Validate file type
    if (file && file.type !== 'application/pdf') {
      setError('Please select a PDF file.')
      return
    }

    // Validate file size (16MB)
    if (file && file.size > 16 * 1024 * 1024) {
      setError('File size must be less than 16MB.')
      return
    }

    setFormData({ ...formData, file })
    setError('')
  }

  const handleInputChange = (event) => {
    const file = event.target.files[0]
    handleFileChange(file)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragOver(false)
    
    const file = event.dataTransfer.files[0]
    handleFileChange(file)
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    setDragOver(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.title.trim()) {
      setError('Please provide a title for your paper.')
      return
    }

    if (!formData.file) {
      setError('Please select a PDF file.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await reviewAPI.uploadPaper(formData.title, formData.file)
      setSuccess('Paper uploaded successfully! Redirecting to review process...')
      
      // Redirect after short delay
      setTimeout(() => {
        navigate(`/review/${response.data.id}`)
      }, 2000)
      
    } catch (error) {
      console.error('Upload failed:', error)
      setError(error.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <Container maxWidth="md">
      <Box py={4}>
        <Typography variant="h3" component="h1" gutterBottom>
          Upload Academic Paper
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          Upload your academic paper in PDF format to begin the simulated review process.
        </Typography>

        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            <Card>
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
                    label="Paper Title"
                    variant="outlined"
                    margin="normal"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    disabled={loading}
                    helperText="This will help identify your paper in the system"
                  />

                  {/* File Upload Area */}
                  <Paper
                    sx={{
                      mt: 3,
                      p: 4,
                      border: '2px dashed',
                      borderColor: dragOver ? 'primary.main' : 'grey.400',
                      backgroundColor: dragOver ? 'action.hover' : 'background.paper',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.2s ease'
                    }}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => document.getElementById('file-input').click()}
                  >
                    <input
                      id="file-input"
                      type="file"
                      accept=".pdf"
                      style={{ display: 'none' }}
                      onChange={handleInputChange}
                      disabled={loading}
                    />
                    
                    <PictureAsPdf sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                    
                    {formData.file ? (
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          {formData.file.name}
                        </Typography>
                        <Chip 
                          label={formatFileSize(formData.file.size)} 
                          color="success" 
                          sx={{ mb: 2 }}
                        />
                        <Typography variant="body2" color="text.secondary">
                          Click to choose a different file or drag and drop
                        </Typography>
                      </Box>
                    ) : (
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          Choose PDF file or drag and drop
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Maximum file size: 16MB
                        </Typography>
                      </Box>
                    )}
                  </Paper>

                  <Alert severity="info" sx={{ mt: 3 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      What happens next?
                    </Typography>
                    <Box component="ol" sx={{ pl: 2, m: 0 }}>
                      <Typography component="li" variant="body2">
                        Three AI referees will review your paper
                      </Typography>
                      <Typography component="li" variant="body2">
                        An AI author will respond to the referee comments
                      </Typography>
                      <Typography component="li" variant="body2">
                        The referees will provide rebuttals to the response
                      </Typography>
                      <Typography component="li" variant="body2">
                        You'll receive a complete review package to download
                      </Typography>
                    </Box>
                  </Alert>

                  <Box textAlign="center" mt={4}>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={loading || !formData.title || !formData.file}
                      startIcon={loading ? <CircularProgress size={20} /> : <UploadIcon />}
                      sx={{ px: 4, py: 1.5 }}
                    >
                      {loading ? 'Uploading...' : 'Start Review Process'}
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Schedule sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Expected Processing Time
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  The complete review process typically takes 3-5 minutes, depending on the length 
                  and complexity of your paper.
                </Typography>
                
                <Grid container spacing={2} sx={{ mt: 2 }}>
                  <Grid item xs={12}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'primary.dark' }}>
                      <Assessment sx={{ fontSize: 30, mb: 1 }} />
                      <Typography variant="subtitle2">Referee Reports</Typography>
                      <Typography variant="body2" color="text.secondary">
                        1-2 minutes
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'success.dark' }}>
                      <Schedule sx={{ fontSize: 30, mb: 1 }} />
                      <Typography variant="subtitle2">Author Response</Typography>
                      <Typography variant="body2" color="text.secondary">
                        1-2 minutes
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'warning.dark' }}>
                      <UploadIcon sx={{ fontSize: 30, mb: 1 }} />
                      <Typography variant="subtitle2">Referee Rebuttals</Typography>
                      <Typography variant="body2" color="text.secondary">
                        1 minute
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Container>
  )
}

export default Upload