/* eslint-disable no-unused-vars */
// src/pages/Login.js
import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Grid,
  InputAdornment,
  IconButton,
  Divider,
  Paper,
  Fade,
} from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { login } from '../../store/slices/authSlice';
import {
  Visibility,
  VisibilityOff,
  BoltRounded,
  AdminPanelSettings,
  Person,
  Work,
  ArrowForward,
  Email,
  Lock,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const loginMutation = useMutation({
    mutationFn: (credentials) => dispatch(login(credentials)).unwrap(),
    onSuccess: (response) => {
      const user = response.user;
      // Original role-based navigation preserved
      if (user.role === 'ADMIN') {
        navigate('/admin');
      } else if (user.role === 'CLIENT') {
        navigate('/');
      } else if (user.role === 'FREELANCER') {
        navigate('/');
      } else {
        navigate('/');
      }
    },
    onError: (error) => {
      setError(error || 'Login failed. Please check your credentials.');
    },
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    if (!formData.email || !formData.password) {
      setError('Please enter both email and password');
      return;
    }
    
    loginMutation.mutate(formData);
  };

  const handleDemoLogin = (role) => {
    const demos = {
      admin: { email: 'admin@marketplace.com', password: 'admin123' },
      client: { email: 'client@example.com', password: 'client123' },
      freelancer: { email: 'freelancer@example.com', password: 'freelancer123' },
    };
    
    const cred = demos[role];
    if (cred) {
      setFormData(cred);
      setTimeout(() => loginMutation.mutate(cred), 100);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'var(--km-bg)', 
      display: 'flex', 
      alignItems: 'center', 
      position: 'relative', 
      overflow: 'hidden' 
    }}>
      {/* Google Fonts Import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      {/* Background Gradient Elements */}
      <Box sx={{ 
        position: 'absolute', 
        top: '-20%', 
        right: '-10%', 
        width: 600, 
        height: 600, 
        borderRadius: '50%', 
        background: 'radial-gradient(circle, rgba(110,231,183,0.06) 0%, transparent 70%)', 
        pointerEvents: 'none' 
      }} />
      <Box sx={{ 
        position: 'absolute', 
        bottom: '-20%', 
        left: '-10%', 
        width: 500, 
        height: 500, 
        borderRadius: '50%', 
        background: 'radial-gradient(circle, rgba(129,140,248,0.06) 0%, transparent 70%)', 
        pointerEvents: 'none' 
      }} />

      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1, py: 8 }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Logo Section */}
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <motion.div
              whileHover={{ scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Box sx={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: 1.5, 
                mb: 3 
              }}>
                <Box sx={{ 
                  width: 48, 
                  height: 48, 
                  background: 'linear-gradient(135deg, #6EE7B7 0%, #34D399 50%, #818CF8 100%)',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 30px rgba(110,231,183,0.4)',
                  position: 'relative',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: 1,
                    background: 'var(--km-cta-bg)',
                    borderRadius: '12px',
                    opacity: 0.3,
                  }
                }}>
                  <BoltRounded sx={{ fontSize: 26, color: 'var(--km-accent-contrast)', position: 'relative', zIndex: 1 }} />
                </Box>
                <Typography sx={{ 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 800, 
                  fontSize: '1.6rem', 
                  background: 'var(--km-cta-bg)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.02em',
                }}>
                  Kaamly
                </Typography>
              </Box>
            </motion.div>
            
            <Typography 
              variant="h4" 
              sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 800, 
                color: 'var(--km-text)', 
                mb: 1, 
                letterSpacing: '-0.03em' 
              }}
            >
              Welcome Back
            </Typography>
            <Typography sx={{ color: '#475569', fontSize: '0.95rem' }}>
              Sign in to your account to continue
            </Typography>
          </Box>

          {/* Login Card */}
          <Box sx={{ 
            background: 'var(--km-paper)', 
            border: '1px solid rgba(148,163,184,0.08)', 
            borderRadius: '24px', 
            p: { xs: 3, sm: 5 }, 
            backdropFilter: 'blur(20px)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          }}>
            {error && (
              <Fade in={!!error}>
                <Alert 
                  severity="error" 
                  onClose={() => setError('')}
                  sx={{ 
                    mb: 3, 
                    background: 'rgba(248,113,113,0.08)', 
                    border: '1px solid rgba(248,113,113,0.2)', 
                    color: '#FCA5A5', 
                    borderRadius: '12px',
                    '& .MuiAlert-icon': { color: '#F87171' },
                    '& .MuiAlert-message': { fontWeight: 500 }
                  }}
                >
                  {error}
                </Alert>
              </Fade>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              {/* Email Field */}
              <Box sx={{ mb: 2.5 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'var(--km-subtle)', 
                    fontWeight: 700, 
                    letterSpacing: '0.05em', 
                    textTransform: 'uppercase', 
                    fontSize: '0.7rem', 
                    mb: 1, 
                    display: 'block' 
                  }}
                >
                  Email Address
                </Typography>
                <TextField
                  fullWidth
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  disabled={loginMutation.isPending}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Email sx={{ color: '#475569', fontSize: 18 }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      background: 'var(--km-surface)',
                      borderRadius: '12px',
                      '& fieldset': {
                        borderColor: 'rgba(148,163,184,0.1)',
                        borderWidth: '1px',
                      },
                      '&:hover fieldset': {
                        borderColor: 'rgba(110,231,183,0.3)',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#6EE7B7',
                        borderWidth: '1px',
                      },
                    },
                    '& input': {
                      color: 'var(--km-text)',
                      py: 1.5,
                      fontSize: '0.9rem',
                      '&::placeholder': {
                        color: '#475569',
                        opacity: 1,
                      },
                    },
                  }}
                />
              </Box>

              {/* Password Field */}
              <Box sx={{ mb: 1 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'var(--km-subtle)', 
                    fontWeight: 700, 
                    letterSpacing: '0.05em', 
                    textTransform: 'uppercase', 
                    fontSize: '0.7rem', 
                    mb: 1, 
                    display: 'block' 
                  }}
                >
                  Password
                </Typography>
                <TextField
                  fullWidth
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  disabled={loginMutation.isPending}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock sx={{ color: '#475569', fontSize: 18 }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton 
                          onClick={() => setShowPassword(!showPassword)} 
                          sx={{ color: '#475569' }}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      background: 'var(--km-surface)',
                      borderRadius: '12px',
                      '& fieldset': {
                        borderColor: 'rgba(148,163,184,0.1)',
                        borderWidth: '1px',
                      },
                      '&:hover fieldset': {
                        borderColor: 'rgba(110,231,183,0.3)',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#6EE7B7',
                        borderWidth: '1px',
                      },
                    },
                    '& input': {
                      color: 'var(--km-text)',
                      py: 1.5,
                      fontSize: '0.9rem',
                      '&::placeholder': {
                        color: '#475569',
                        opacity: 1,
                      },
                    },
                  }}
                />
              </Box>

              {/* Forgot Password Link */}
              <Box sx={{ textAlign: 'right', mb: 3 }}>
                <Typography 
                  component={Link} 
                  to="/forgot-password" 
                  sx={{ 
                    color: 'var(--km-accent)', 
                    fontSize: '0.8rem', 
                    fontWeight: 600, 
                    textDecoration: 'none', 
                    '&:hover': { opacity: 0.85 } 
                  }}
                >
                  Forgot password?
                </Typography>
              </Box>

              {/* Submit Button */}
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={loginMutation.isPending}
                  endIcon={!loginMutation.isPending && <ArrowForward />}
                  sx={{
                    py: 1.75,
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    borderRadius: '12px',
                    mb: 2,
                    background: 'var(--km-cta-bg)',
                    color: 'var(--km-accent-contrast)',
                    textTransform: 'none',
                    boxShadow: '0 4px 20px rgba(110,231,183,0.3)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #818CF8, #6EE7B7)',
                      boxShadow: '0 8px 30px rgba(110,231,183,0.4)',
                    },
                  }}
                >
                  {loginMutation.isPending ? (
                    <CircularProgress size={22} sx={{ color: 'var(--km-accent-contrast)' }} />
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </motion.div>
            </Box>

            {/* Demo Accounts Section */}
            <Divider sx={{ 
              borderColor: 'var(--km-border)', 
              my: 4,
              '&::before, &::after': { 
                borderColor: 'var(--km-border)' 
              }
            }}>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: '#475569', 
                  px: 2, 
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                }}
              >
                QUICK ACCESS DEMO
              </Typography>
            </Divider>

            <Box sx={{ mb: 3 }}>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: 'var(--km-subtle)', 
                  display: 'block',
                  textAlign: 'center',
                  mb: 2,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  letterSpacing: '0.03em',
                }}
              >
                Try the platform with demo accounts
              </Typography>
              <Grid container spacing={2}>
                {[
                  { 
                    role: 'admin', 
                    icon: <AdminPanelSettings />, 
                    label: 'Admin', 
                    color: '#F87171',
                    bg: 'rgba(248,113,113,0.08)',
                    border: 'rgba(248,113,113,0.2)',
                    hoverColor: '#F87171'
                  },
                  { 
                    role: 'client', 
                    icon: <Person />, 
                    label: 'Client', 
                    color: 'var(--km-accent-2)',
                    bg: 'rgba(13,148,136,0.10)',
                    border: 'rgba(13,148,136,0.28)',
                    hoverColor: 'var(--km-accent-2)'
                  },
                  { 
                    role: 'freelancer', 
                    icon: <Work />, 
                    label: 'Freelancer', 
                    color: '#818CF8',
                    bg: 'rgba(129,140,248,0.08)',
                    border: 'rgba(129,140,248,0.2)',
                    hoverColor: '#818CF8'
                  },
                ].map(({ role, icon, label, color, bg, border, hoverColor }) => (
                  <Grid item xs={12} sm={4} key={role}>
                    <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.96 }}>
                      <Button
                        fullWidth
                        onClick={() => handleDemoLogin(role)}
                        disabled={loginMutation.isPending}
                        sx={{
                          py: 1.5,
                          flexDirection: { xs: 'row', sm: 'column' },
                          gap: { xs: 1.5, sm: 0.5 },
                          background: bg,
                          border: `1px solid ${border}`,
                          borderRadius: '12px',
                          color: color,
                          '&:hover': {
                            background: bg,
                            borderColor: hoverColor,
                            opacity: 0.9,
                            transform: 'translateY(-2px)',
                          },
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {React.cloneElement(icon, { sx: { fontSize: { xs: 20, sm: 22 } } })}
                        <Typography 
                          sx={{ 
                            fontSize: { xs: '0.8rem', sm: '0.75rem' }, 
                            fontWeight: 700, 
                            textTransform: 'capitalize' 
                          }}
                        >
                          {label}
                        </Typography>
                      </Button>
                    </motion.div>
                  </Grid>
                ))}
              </Grid>
            </Box>

            {/* Register Link */}
            <Box sx={{ textAlign: 'center', mt: 4, pt: 3, borderTop: '1px solid rgba(148,163,184,0.08)' }}>
              <Typography variant="body2" sx={{ color: '#475569', mb: 2, fontWeight: 500 }}>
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
                    py: 1.25,
                    borderColor: 'var(--km-border-strong)',
                    color: 'var(--km-accent)',
                    fontWeight: 700,
                    textTransform: 'none',
                    borderWidth: '1px',
                    '&:hover': {
                      borderColor: 'var(--km-accent)',
                      backgroundColor: 'var(--km-surface-hover)',
                      borderWidth: '1px',
                    },
                  }}
                >
                  Create New Account
                </Button>
              </motion.div>
            </Box>

            {/* Terms Agreement */}
            <Box sx={{ mt: 4 }}>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: '#475569', 
                  display: 'block',
                  textAlign: 'center',
                  fontSize: '0.7rem',
                }}
              >
                By signing in, you agree to our{' '}
                <Link 
                  to="/terms" 
                  style={{ 
                    color: 'var(--km-accent)', 
                    textDecoration: 'none', 
                    fontWeight: 600 
                  }}
                >
                  Terms
                </Link>{' '}
                and{' '}
                <Link 
                  to="/privacy" 
                  style={{ 
                    color: 'var(--km-accent)', 
                    textDecoration: 'none', 
                    fontWeight: 600 
                  }}
                >
                  Privacy Policy
                </Link>
              </Typography>
            </Box>
          </Box>
        </motion.div>
      </Container>
    </Box>
  );
};

export default Login;