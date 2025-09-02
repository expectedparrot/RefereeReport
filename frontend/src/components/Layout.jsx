import React from 'react'
import { AppBar, Toolbar, Typography, Box, Button, IconButton, Menu, MenuItem } from '@mui/material'
import { AccountCircle, Home, Upload, History, ExitToApp, School } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const Layout = ({ children }) => {
  const navigate = useNavigate()
  const { user, isAuthenticated, logout } = useAuth()
  const [anchorEl, setAnchorEl] = React.useState(null)

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = () => {
    logout()
    navigate('/')
    handleClose()
  }

  return (
    <Box sx={{ flexGrow: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static" sx={{ backgroundColor: '#1a1a1a' }}>
        <Toolbar>
          <School sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, cursor: 'pointer' }} onClick={() => navigate('/')}>
            Academic Review Simulator
          </Typography>
          
          {isAuthenticated ? (
            <>
              <Button color="inherit" startIcon={<Home />} onClick={() => navigate('/')}>
                Home
              </Button>
              <Button color="inherit" startIcon={<Upload />} onClick={() => navigate('/upload')}>
                Upload
              </Button>
              <Button color="inherit" startIcon={<History />} onClick={() => navigate('/sessions')}>
                Sessions
              </Button>
              <div>
                <IconButton
                  size="large"
                  aria-label="account of current user"
                  aria-controls="menu-appbar"
                  aria-haspopup="true"
                  onClick={handleMenu}
                  color="inherit"
                >
                  <AccountCircle />
                </IconButton>
                <Menu
                  id="menu-appbar"
                  anchorEl={anchorEl}
                  anchorOrigin={{
                    vertical: 'top',
                    horizontal: 'right',
                  }}
                  keepMounted
                  transformOrigin={{
                    vertical: 'top',
                    horizontal: 'right',
                  }}
                  open={Boolean(anchorEl)}
                  onClose={handleClose}
                >
                  <MenuItem onClick={() => { navigate('/edsl-auth'); handleClose(); }}>
                    EDSL Settings
                  </MenuItem>
                  <MenuItem onClick={handleLogout}>
                    <ExitToApp sx={{ mr: 1 }} />
                    Logout
                  </MenuItem>
                </Menu>
              </div>
            </>
          ) : (
            <Button color="inherit" onClick={() => navigate('/login')}>
              Login
            </Button>
          )}
        </Toolbar>
      </AppBar>
      
      <Box component="main" sx={{ flexGrow: 1, p: 3, backgroundColor: '#121212' }}>
        {children}
      </Box>
      
      <Box component="footer" sx={{ py: 2, px: 3, backgroundColor: '#1a1a1a', textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          Academic Review Simulator - Powered by EDSL and Expected Parrot
        </Typography>
      </Box>
    </Box>
  )
}

export default Layout