import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  FormControl,
  FormLabel,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Slider,
  Alert,
  Divider,
  Chip,
  Grid
} from '@mui/material'
import { Science, Psychology, School, Assessment, Computer } from '@mui/icons-material'
import { api } from '../services/api'

const ReviewConfiguration = ({ onConfigChange }) => {
  const [availableModels, setAvailableModels] = useState([])
  const [availableReferees, setAvailableReferees] = useState([])
  const [selectedModels, setSelectedModels] = useState([])
  const [selectedReferees, setSelectedReferees] = useState([])
  const [maxPages, setMaxPages] = useState(10)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchConfiguration = async () => {
      try {
        const [modelsRes, refereesRes] = await Promise.all([
          api.get('/models'),
          api.get('/referee-personas')
        ])
        
        const models = modelsRes.data.models
        const referees = refereesRes.data.personas
        
        setAvailableModels(models)
        setAvailableReferees(referees)
        
        // Set defaults - first 2 models and first 3 referees
        const defaultModels = models.slice(0, 2)
        const defaultReferees = referees.slice(0, 3)
        
        setSelectedModels(defaultModels)
        setSelectedReferees(defaultReferees)
        
        // Call onChange with defaults
        onConfigChange({
          models: defaultModels.map(m => [m.id, m.service]),
          referees: defaultReferees,
          maxPages
        })
        
      } catch (err) {
        console.error('Failed to fetch configuration:', err)
        setError('Failed to load configuration options')
      } finally {
        setLoading(false)
      }
    }
    
    fetchConfiguration()
  }, [])

  const handleModelChange = (model, checked) => {
    const newSelectedModels = checked
      ? [...selectedModels, model]
      : selectedModels.filter(m => m.id !== model.id)
    
    setSelectedModels(newSelectedModels)
    onConfigChange({
      models: newSelectedModels.map(m => [m.id, m.service]),
      referees: selectedReferees,
      maxPages
    })
  }

  const handleRefereeChange = (referee, checked) => {
    const newSelectedReferees = checked
      ? [...selectedReferees, referee]
      : selectedReferees.filter(r => r.id !== referee.id)
    
    setSelectedReferees(newSelectedReferees)
    onConfigChange({
      models: selectedModels.map(m => [m.id, m.service]),
      referees: newSelectedReferees,
      maxPages
    })
  }

  const handleMaxPagesChange = (event, newValue) => {
    setMaxPages(newValue)
    onConfigChange({
      models: selectedModels.map(m => [m.id, m.service]),
      referees: selectedReferees,
      maxPages: newValue
    })
  }

  const getPersonaIcon = (personaId) => {
    switch (personaId) {
      case 'econometrics_ed': return <Assessment />
      case 'policy_pam': return <School />
      case 'literary_lenore': return <Psychology />
      case 'theory_theo': return <Science />
      case 'empirical_emma': return <Computer />
      default: return <Assessment />
    }
  }

  if (loading) return <Box>Loading configuration options...</Box>
  if (error) return <Alert severity="error">{error}</Alert>

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Review Configuration
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Customize your academic review simulation to match your preferences and budget.
      </Typography>

      {/* AI Models Selection */}
      <Box sx={{ mb: 4 }}>
        <FormControl component="fieldset">
          <FormLabel component="legend" sx={{ mb: 2 }}>
            <Computer sx={{ mr: 1, verticalAlign: 'middle' }} />
            AI Models ({selectedModels.length} selected)
          </FormLabel>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select which AI models to use for the review process. More models provide diverse perspectives but increase cost.
          </Typography>
          <FormGroup>
            <Grid container spacing={1}>
              {availableModels.map((model) => (
                <Grid item xs={12} sm={6} key={model.id}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectedModels.some(m => m.id === model.id)}
                        onChange={(e) => handleModelChange(model, e.target.checked)}
                      />
                    }
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span>{model.name}</span>
                        <Chip label={model.service} size="small" color="primary" />
                      </Box>
                    }
                  />
                </Grid>
              ))}
            </Grid>
          </FormGroup>
        </FormControl>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Referee Personas Selection */}
      <Box sx={{ mb: 4 }}>
        <FormControl component="fieldset">
          <FormLabel component="legend" sx={{ mb: 2 }}>
            <Psychology sx={{ mr: 1, verticalAlign: 'middle' }} />
            Referee Personas ({selectedReferees.length} selected)
          </FormLabel>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose referee personas that match your paper's domain and the type of feedback you want.
          </Typography>
          <FormGroup>
            {availableReferees.map((referee) => (
              <Box key={referee.id} sx={{ mb: 2 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={selectedReferees.some(r => r.id === referee.id)}
                      onChange={(e) => handleRefereeChange(referee, e.target.checked)}
                    />
                  }
                  label={
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        {getPersonaIcon(referee.id)}
                        <Typography variant="subtitle2">{referee.name}</Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {referee.description}
                      </Typography>
                    </Box>
                  }
                />
              </Box>
            ))}
          </FormGroup>
        </FormControl>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Page Limit */}
      <Box sx={{ mb: 4 }}>
        <FormLabel component="legend" sx={{ mb: 2, display: 'block' }}>
          📄 PDF Page Limit: {maxPages} pages
        </FormLabel>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Limit the number of pages processed to control costs. Long papers can be expensive to analyze.
        </Typography>
        <Slider
          value={maxPages}
          onChange={handleMaxPagesChange}
          min={5}
          max={50}
          step={5}
          marks={[
            { value: 5, label: '5' },
            { value: 10, label: '10' },
            { value: 25, label: '25' },
            { value: 50, label: '50' }
          ]}
          valueLabelDisplay="auto"
          sx={{ mt: 2 }}
        />
      </Box>

      {/* Configuration Summary */}
      <Alert severity="info">
        <Typography variant="subtitle2" gutterBottom>
          Configuration Summary
        </Typography>
        <Typography variant="body2">
          • {selectedModels.length} AI model{selectedModels.length !== 1 ? 's' : ''}: {selectedModels.map(m => m.name).join(', ')}
        </Typography>
        <Typography variant="body2">
          • {selectedReferees.length} referee{selectedReferees.length !== 1 ? 's' : ''}: {selectedReferees.map(r => r.name).join(', ')}
        </Typography>
        <Typography variant="body2">
          • Processing first {maxPages} pages only
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, fontWeight: 'bold' }}>
          Total combinations: {selectedModels.length * selectedReferees.length} reviews will be generated
        </Typography>
      </Alert>
    </Box>
  )
}

export default ReviewConfiguration