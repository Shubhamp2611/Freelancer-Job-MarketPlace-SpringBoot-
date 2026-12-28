/* eslint-disable no-unused-vars */
// src/pages/Register.js
import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  InputAdornment,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  Grid,
  Paper,
} from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/authAPI';
import {
  Visibility,
  VisibilityOff,
  BoltRounded,
  Person,
  Work,
  Business,
  Email,
  Lock,
  ArrowForward,
  ArrowBack,
  CheckCircle,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';

// Role configurations
const ROLES = [
  {
    value: 'FREELANCER',
    icon: <Work />,
    label: 'Freelancer',
    description: 'Find work and showcase your skills to clients worldwide',
    color: '#818CF8',
    bg: 'rgba(129,140,248,0.08)',
    border: 'rgba(129,140,248,0.25)',
    gradient: 'linear-gradient(135deg, #818CF8, #6366F1)',
  },
  {
    value: 'CLIENT',
    icon: <Business />,
    label: 'Client',
    description: 'Post jobs and hire talented freelancers for your projects',
    color: '#6EE7B7',
    bg: 'rgba(110,231,183,0.08)',
    border: 'rgba(110,231,183,0.25)',
    gradient: 'linear-gradient(135deg, #6EE7B7, #34D399)',
  },
];

// Input field styling
const inputSx = {
  '& .MuiOutlinedInput-root': {
    background: '#16161F',
    borderRadius: '12px',
    '& fieldset': { 
      borderColor: 'rgba(148,163,184,0.1)' 
    },
    '&:hover fieldset': { 
      borderColor: 'rgba(110,231,183,0.3)' 
    },
    '&.Mui-focused fieldset': { 
      borderColor: '#6EE7B7' 
    },
  },
  '& input': { 
    color: '#F1F5F9', 
    py: 1.5, 
    fontSize: '0.9rem',
    '&::placeholder': {
      color: '#475569',
      opacity: 1,
    },
  },
  '& .MuiInputLabel-root': { 
    color: '#475569' 
  },
  '& .MuiInputLabel-root.Mui-focused': { 
    color: '#6EE7B7' 
  },
};

const labelSx = {
  color: '#94A3B8',
  fontWeight: 700,
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  fontSize: '0.7rem',
  mb: 1,
  display: 'block'
};

const Register = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [role, setRole] = useState('FREELANCER');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const registerMutation = useMutation({
    mutationFn: (userData) => authAPI.register(userData),
    onSuccess: (response) => {
      // Original success handling preserved
      const { accessToken, email } = response.data;
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify({ 
        email, 
        role: role,
        name: formData.name 
      }));
      navigate('/');
    },
    onError: (error) => {
      setError(error.response?.data?.message || 'Registration failed. Please try again.');
    },
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleNext = () => {
    setError('');
    
    // Step 0 validation - Role selection
    if (activeStep === 0) {
      if (!role) {
        setError('Please select a role');
        return;
      }
    }
    
    // Step 1 validation - Personal Info
    if (activeStep === 1) {
      if (!formData.name || !formData.email) {
        setError('Please fill in all fields');
        return;
      }
      if (!/\S+@\S+\.\S+/.test(formData.email)) {
        setError('Please enter a valid email address');
        return;
      }
    }
    
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Final validation
    if (!formData.password || !formData.confirmPassword) {
      setError('Please fill in both password fields');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const { confirmPassword, ...submitData } = formData;
    registerMutation.mutate({ ...submitData, role });
  };

  const steps = ['Choose Role', 'Personal Info', 'Account Security'];
  const selectedRole = ROLES.find(r => r.value === role);

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: '#0A0A0F', 
      display: 'flex', 
      alignItems: 'center', 
      position: 'relative', 
      overflow: 'hidden',
      py: 6 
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
        background: 'radial-gradient(circle, rgba(110,231,183,0.05) 0%, transparent 70%)', 
        pointerEvents: 'none' 
      }} />
      <Box sx={{ 
        position: 'absolute', 
        bottom: '-20%', 
        left: '-10%', 
        width: 500, 
        height: 500, 
        borderRadius: '50%', 
        background: 'radial-gradient(circle, rgba(129,140,248,0.05) 0%, transparent 70%)', 
        pointerEvents: 'none' 
      }} />

      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1 }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Logo Section */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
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
                  boxShadow: '0 0 30px rgba(110,231,183,0.35)',
                  position: 'relative',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: 1,
                    background: 'linear-gradient(135deg, #6EE7B7, #818CF8)',
                    borderRadius: '12px',
                    opacity: 0.3,
                  }
                }}>
                  <BoltRounded sx={{ fontSize: 26, color: '#0A0A0F', position: 'relative', zIndex: 1 }} />
                </Box>
                <Typography sx={{ 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 800, 
                  fontSize: '1.6rem', 
                  background: 'linear-gradient(135deg, #F1F5F9 30%, #6EE7B7 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.02em',
                }}>
                  FreelanceHub
                </Typography>
              </Box>
            </motion.div>
            
            <Typography 
              variant="h4" 
              sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 800, 
                color: '#F1F5F9', 
                mb: 1, 
                letterSpacing: '-0.03em' 
              }}
            >
              Create your account
            </Typography>
            <Typography sx={{ color: '#475569', fontSize: '0.95rem' }}>
              Join thousands of professionals on FreelanceHub
            </Typography>
          </Box>

          {/* Stepper */}
          <Stepper 
            activeStep={activeStep} 
            sx={{ 
              mb: 4,
              '& .MuiStepLabel-label': { 
                color: '#475569', 
                fontFamily: '"Sora", sans-serif', 
                fontSize: '0.8rem' 
              },
              '& .MuiStepLabel-label.Mui-active': { 
                color: '#6EE7B7' 
              },
              '& .MuiStepLabel-label.Mui-completed': { 
                color: '#34D399' 
              },
              '& .MuiStepIcon-root': { 
                color: '#1E293B' 
              },
              '& .MuiStepIcon-root.Mui-active': { 
                color: '#6EE7B7' 
              },
              '& .MuiStepIcon-root.Mui-completed': { 
                color: '#34D399' 
              },
              '& .MuiStepConnector-line': { 
                borderColor: 'rgba(148,163,184,0.1)' 
              },
            }}
          >
            {steps.map(label => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Main Card */}
          <Box sx={{ 
            background: '#111118', 
            border: '1px solid rgba(148,163,184,0.08)', 
            borderRadius: '24px', 
            p: { xs: 3, sm: 4 },
            backdropFilter: 'blur(20px)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          }}>
            {/* Error Alert */}
            {error && (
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
            )}

            <AnimatePresence mode="wait">
              {/* Step 0: Role Selection */}
              {activeStep === 0 && (
                <motion.div
                  key="step0"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <Typography sx={{ color: '#94A3B8', mb: 3, fontSize: '0.95rem' }}>
                    How do you want to use FreelanceHub?
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ mb: 4 }}>
                    {ROLES.map((r) => (
                      <Grid item xs={12} sm={6} key={r.value}>
                        <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }}>
                          <Paper
                            onClick={() => setRole(r.value)}
                            elevation={0}
                            sx={{
                              p: 3,
                              cursor: 'pointer',
                              borderRadius: '16px',
                              border: role === r.value ? `2px solid ${r.color}` : '1px solid rgba(148,163,184,0.1)',
                              background: role === r.value ? r.bg : 'transparent',
                              transition: 'all 0.2s ease',
                              '&:hover': {
                                borderColor: r.color,
                                background: r.bg,
                                transform: 'translateY(-2px)',
                              },
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                              <Box sx={{ 
                                width: 40, 
                                height: 40, 
                                borderRadius: '10px', 
                                background: role === r.value ? r.bg : 'rgba(148,163,184,0.05)',
                                border: `1px solid ${role === r.value ? r.color : 'rgba(148,163,184,0.1)'}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: r.color,
                              }}>
                                {r.icon}
                              </Box>
                              {role === r.value && (
                                <CheckCircle sx={{ color: r.color, fontSize: 20 }} />
                              )}
                            </Box>
                            <Typography 
                              sx={{ 
                                fontFamily: '"Sora", sans-serif', 
                                fontWeight: 700, 
                                color: '#F1F5F9', 
                                fontSize: '1rem',
                                mb: 0.5 
                              }}
                            >
                              {r.label}
                            </Typography>
                            <Typography sx={{ color: '#475569', fontSize: '0.8rem', lineHeight: 1.4 }}>
                              {r.description}
                            </Typography>
                          </Paper>
                        </motion.div>
                      </Grid>
                    ))}
                  </Grid>

                  <Button
                    fullWidth
                    variant="contained"
                    onClick={handleNext}
                    endIcon={<ArrowForward />}
                    disabled={!role}
                    sx={{
                      py: 1.5,
                      fontSize: '0.95rem',
                      fontWeight: 700,
                      borderRadius: '12px',
                      background: selectedRole?.gradient || 'linear-gradient(135deg, #6EE7B7, #818CF8)',
                      color: '#0A0A0F',
                      textTransform: 'none',
                      '&:hover': {
                        background: selectedRole?.gradient?.replace('135deg', '225deg') || 'linear-gradient(225deg, #6EE7B7, #818CF8)',
                      },
                      '&:disabled': {
                        background: 'rgba(148,163,184,0.1)',
                        color: '#475569',
                      }
                    }}
                  >
                    Continue as {selectedRole?.label || '...'}
                  </Button>
                </motion.div>
              )}

              {/* Step 1: Personal Info */}
              {activeStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <Box sx={{ mb: 2.5 }}>
                    <Typography variant="caption" sx={labelSx}>
                      Full Name
                    </Typography>
                    <TextField
                      fullWidth
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="John Doe"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Person sx={{ color: '#475569', fontSize: 18 }} />
                          </InputAdornment>
                        ),
                      }}
                      sx={inputSx}
                    />
                  </Box>
                  
                  <Box sx={{ mb: 4 }}>
                    <Typography variant="caption" sx={labelSx}>
                      Email Address
                    </Typography>
                    <TextField
                      fullWidth
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Email sx={{ color: '#475569', fontSize: 18 }} />
                          </InputAdornment>
                        ),
                      }}
                      sx={inputSx}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                      variant="outlined"
                      onClick={handleBack}
                      startIcon={<ArrowBack />}
                      sx={{
                        py: 1.5,
                        px: 3,
                        fontWeight: 700,
                        borderRadius: '12px',
                        borderColor: 'rgba(148,163,184,0.15)',
                        color: '#94A3B8',
                        '&:hover': {
                          borderColor: 'rgba(148,163,184,0.3)',
                          background: 'transparent',
                        },
                      }}
                    >
                      Back
                    </Button>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={handleNext}
                      endIcon={<ArrowForward />}
                      sx={{
                        py: 1.5,
                        fontSize: '0.95rem',
                        fontWeight: 700,
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #6EE7B7, #818CF8)',
                        color: '#0A0A0F',
                        '&:hover': {
                          background: 'linear-gradient(225deg, #6EE7B7, #818CF8)',
                        },
                      }}
                    >
                      Continue
                    </Button>
                  </Box>
                </motion.div>
              )}

              {/* Step 2: Password */}
              {activeStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <Box component="form" onSubmit={handleSubmit}>
                    <Box sx={{ mb: 2.5 }}>
                      <Typography variant="caption" sx={labelSx}>
                        Password
                      </Typography>
                      <TextField
                        fullWidth
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Min. 6 characters"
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
                        sx={inputSx}
                      />
                    </Box>

                    <Box sx={{ mb: 4 }}>
                      <Typography variant="caption" sx={labelSx}>
                        Confirm Password
                      </Typography>
                      <TextField
                        fullWidth
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="Repeat your password"
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Lock sx={{ color: '#475569', fontSize: 18 }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                sx={{ color: '#475569' }}
                                edge="end"
                              >
                                {showConfirmPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={inputSx}
                      />
                    </Box>

                    {/* Password Hint */}
                    <Alert 
                      severity="info" 
                      sx={{ 
                        mb: 4,
                        borderRadius: '12px',
                        background: 'rgba(110,231,183,0.08)',
                        border: '1px solid rgba(110,231,183,0.2)',
                        color: '#6EE7B7',
                        '& .MuiAlert-icon': { color: '#6EE7B7' },
                      }}
                    >
                      Password must be at least 6 characters long
                    </Alert>

                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant="outlined"
                        onClick={handleBack}
                        startIcon={<ArrowBack />}
                        sx={{
                          py: 1.5,
                          px: 3,
                          fontWeight: 700,
                          borderRadius: '12px',
                          borderColor: 'rgba(148,163,184,0.15)',
                          color: '#94A3B8',
                          '&:hover': {
                            borderColor: 'rgba(148,163,184,0.3)',
                            background: 'transparent',
                          },
                        }}
                      >
                        Back
                      </Button>
                      <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        disabled={registerMutation.isPending}
                        sx={{
                          py: 1.5,
                          fontSize: '0.95rem',
                          fontWeight: 700,
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, #6EE7B7, #818CF8)',
                          color: '#0A0A0F',
                          '&:hover': {
                            background: 'linear-gradient(225deg, #6EE7B7, #818CF8)',
                          },
                        }}
                      >
                        {registerMutation.isPending ? (
                          <CircularProgress size={20} sx={{ color: '#0A0A0F' }} />
                        ) : (
                          'Create Account'
                        )}
                      </Button>
                    </Box>
                  </Box>
                </motion.div>
              )}
            </AnimatePresence>
          </Box>

          {/* Sign In Link */}
          <Typography sx={{ textAlign: 'center', mt: 3, color: '#475569', fontSize: '0.875rem' }}>
            Already have an account?{' '}
            <Typography
              component={Link}
              to="/login"
              sx={{
                color: '#6EE7B7',
                fontWeight: 700,
                textDecoration: 'none',
                '&:hover': { color: '#34D399' },
              }}
            >
              Sign in
            </Typography>
          </Typography>

          {/* Terms Agreement */}
          <Typography 
            variant="caption" 
            sx={{ 
              color: '#475569', 
              display: 'block',
              textAlign: 'center',
              mt: 2,
              fontSize: '0.7rem',
            }}
          >
            By registering, you agree to our{' '}
            <Link 
              to="/terms" 
              style={{ 
                color: '#6EE7B7', 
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
                color: '#6EE7B7', 
                textDecoration: 'none', 
                fontWeight: 600 
              }}
            >
              Privacy Policy
            </Link>
          </Typography>
        </motion.div>
      </Container>
    </Box>
  );
};

export default Register;