/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Grid,
  Divider,
  Fade,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/authAPI';
import { 
  Visibility, 
  VisibilityOff,
  Email,
  Lock,
  Person,
  Work,
  AdminPanelSettings,
  ConnectWithoutContact
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: (response) => {
      const { accessToken } = response.data;
      
      localStorage.setItem('token', accessToken);
      
      authAPI.getCurrentUser()
        .then(userResponse => {
          const user = userResponse.data;
          localStorage.setItem('user', JSON.stringify(user));
          
          if (user.role === 'ADMIN') {
            navigate('/admin');
          } else if (user.role === 'CLIENT') {
            navigate('/client');
          } else if (user.role === 'FREELANCER') {
            navigate('/freelancer');
          } else {
            navigate('/');
          }
        })
        .catch(err => {
          console.error('Failed to fetch user profile:', err);
          navigate('/');
        });
    },
    onError: (error) => {
      setError(error.response?.data?.message || 'Login failed');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    
    loginMutation.mutate({ email, password });
  };

  const handleTestCredentials = (role) => {
    const credentials = {
      'admin': { 
        email: 'admin@marketplace.com', 
        password: 'admin123',
        color: '#ff4757'
      },
      'client': { 
        email: 'client@example.com', 
        password: 'client123',
        color: '#2ed573'
      },
      'freelancer': { 
        email: 'freelancer@example.com', 
        password: 'freelancer123',
        color: '#1e90ff'
      }
    };
    
    const cred = credentials[role];
    if (cred) {
      setEmail(cred.email);
      setPassword(cred.password);
      loginMutation.mutate(cred);
    }
  };

  const containerStyle = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
  };

  return (
    <Box sx={containerStyle}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Container maxWidth="sm">
          <Paper 
            elevation={24}
            sx={{ 
              p: { xs: 3, sm: 5 },
              borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}
          >
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Typography 
                variant="h3" 
                sx={{ 
                  fontWeight: 800,
                  background: 'linear-gradient(45deg, #667eea, #764ba2)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 1
                }}
              >
                Welcome Back
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Sign in to your account to continue
              </Typography>
            </Box>
            
            {error && (
              <Fade in={!!error}>
                <Alert 
                  severity="error" 
                  sx={{ 
                    mb: 3,
                    borderRadius: '10px',
                    '& .MuiAlert-icon': { alignItems: 'center' }
                  }}
                >
                  {error}
                </Alert>
              </Fade>
            )}
            
            <form onSubmit={handleSubmit}>
              <TextField
                fullWidth
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                margin="normal"
                required
                disabled={loginMutation.isPending}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Email color="action" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    '&:hover fieldset': {
                      borderColor: '#667eea',
                    },
                  },
                }}
              />
              
              <TextField
                fullWidth
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                margin="normal"
                required
                disabled={loginMutation.isPending}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    '&:hover fieldset': {
                      borderColor: '#667eea',
                    },
                  },
                }}
              />
              
              <Box sx={{ textAlign: 'right', mt: 1, mb: 3 }}>
                <Link 
                  to="/forgot-password" 
                  style={{ 
                    textDecoration: 'none',
                    color: '#667eea',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                  }}
                >
                  Forgot your password?
                </Link>
              </Box>
              
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={loginMutation.isPending}
                  sx={{
                    py: 1.5,
                    borderRadius: '12px',
                    background: 'linear-gradient(45deg, #667eea, #764ba2)',
                    fontSize: '1rem',
                    fontWeight: 600,
                    textTransform: 'none',
                    boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #5a6fd8, #6b4192)',
                      boxShadow: '0 6px 25px rgba(102, 126, 234, 0.6)',
                    },
                  }}
                >
                  {loginMutation.isPending ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </motion.div>
            </form>
            
            <Divider sx={{ my: 4 }}>
              <Typography variant="body2" color="text.secondary">
                Or continue with
              </Typography>
            </Divider>
            
            {/* Test Credentials */}
            <Box sx={{ mb: 4 }}>
              <Typography 
                variant="subtitle2" 
                color="text.secondary" 
                align="center" 
                gutterBottom
                sx={{ mb: 2 }}
              >
                Quick Login with Demo Accounts
              </Typography>
              <Grid container spacing={2}>
                {['admin', 'client', 'freelancer'].map((role) => (
                  <Grid item xs={12} sm={4} key={role}>
                    <motion.div whileHover={{ y: -2 }}>
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={() => handleTestCredentials(role)}
                        disabled={loginMutation.isPending}
                        startIcon={
                          role === 'admin' ? <AdminPanelSettings /> :
                          role === 'client' ? <Person /> : <Work />
                        }
                        sx={{
                          py: 1.5,
                          borderRadius: '10px',
                          textTransform: 'capitalize',
                          fontWeight: 600,
                          borderColor: '#e0e0e0',
                          '&:hover': {
                            borderColor: '#667eea',
                            backgroundColor: 'rgba(102, 126, 234, 0.04)',
                          },
                        }}
                      >
                        {role}
                      </Button>
                    </motion.div>
                  </Grid>
                ))}
              </Grid>
            </Box>
            
            <Box sx={{ textAlign: 'center', mt: 4 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Don't have an account?
              </Typography>
              <motion.div whileHover={{ scale: 1.05 }}>
                <Button
                  component={Link}
                  to="/register"
                  variant="outlined"
                  startIcon={<Person />}
                  sx={{
                    borderRadius: '12px',
                    px: 4,
                    borderColor: '#667eea',
                    color: '#667eea',
                    fontWeight: 600,
                    textTransform: 'none',
                    '&:hover': {
                      borderColor: '#764ba2',
                      backgroundColor: 'rgba(102, 126, 234, 0.04)',
                    },
                  }}
                >
                  Create New Account
                </Button>
              </motion.div>
              
              <motion.div whileHover={{ scale: 1.05 }} style={{ marginTop: '16px' }}>
                <Button
                  component={Link}
                  to="/connection-test"
                  variant="text"
                  startIcon={<ConnectWithoutContact />}
                  sx={{
                    color: 'text.secondary',
                    textTransform: 'none',
                    fontWeight: 500,
                  }}
                >
                  Test Backend Connection
                </Button>
              </motion.div>
            </Box>
            
            <Box sx={{ mt: 4, pt: 3, borderTop: '1px solid #e0e0e0' }}>
              <Typography variant="caption" color="text.secondary" align="center">
                By signing in, you agree to our Terms of Service and Privacy Policy
              </Typography>
            </Box>
          </Paper>
        </Container>
      </motion.div>
    </Box>
  );
};

export default Login;