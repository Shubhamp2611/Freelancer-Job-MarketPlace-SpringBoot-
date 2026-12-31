/* eslint-disable no-unused-vars */
// src/pages/ForgotPassword.js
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
  Paper,
} from '@mui/material';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/authAPI';
import {
  Email,
  CheckCircle,
  ArrowBack,
  Send,
  BoltRounded,
  Security,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';

// Dark theme constants (matching the design system)
const DARK = {
  bg: 'var(--km-bg)',
  paper: 'var(--km-paper)',
  surface: 'var(--km-surface)',
  border: 'var(--km-border)',
  text: 'var(--km-text)',
  muted: 'var(--km-muted)',
  subtle: 'var(--km-subtle)',
};

// Input field styling (consistent with Login/Register)
const inputSx = {
  '& .MuiOutlinedInput-root': {
    background: DARK.surface,
    borderRadius: '12px',
    '& fieldset': { 
      borderColor: DARK.border 
    },
    '&:hover fieldset': { 
      borderColor: 'rgba(110,231,183,0.3)' 
    },
    '&.Mui-focused fieldset': { 
      borderColor: '#6EE7B7' 
    },
  },
  '& input': { 
    color: DARK.text, 
    py: 1.5, 
    fontSize: '0.9rem',
    '&::placeholder': {
      color: DARK.muted,
      opacity: 1,
    },
  },
  '& .MuiInputLabel-root': { 
    color: DARK.muted 
  },
  '& .MuiInputLabel-root.Mui-focused': { 
    color: '#6EE7B7' 
  },
};

const labelSx = {
  color: DARK.subtle,
  fontWeight: 600,
  fontSize: '0.7rem',
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  mb: 1,
  display: 'block'
};

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const forgotPasswordMutation = useMutation({
    mutationFn: (email) => authAPI.forgotPassword(email),
    onSuccess: () => {
      setSuccess(true);
      setError('');
    },
    onError: (error) => {
      setError(error.response?.data?.message || 'Failed to send reset email. Please try again.');
      setSuccess(false);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    
    if (!email) {
      setError('Please enter your email address');
      return;
    }
    
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    forgotPasswordMutation.mutate(email);
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: DARK.bg, 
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

      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1, py: 8 }}>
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
                  Kaamly
                </Typography>
              </Box>
            </motion.div>
          </Box>

          {/* Main Card */}
          <Paper 
            elevation={0}
            sx={{ 
              background: DARK.paper, 
              border: `1px solid ${DARK.border}`, 
              borderRadius: '24px', 
              p: { xs: 3, sm: 5 },
              backdropFilter: 'blur(20px)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
            }}
          >
            <AnimatePresence mode="wait">
              {success ? (
                /* Success State */
                <motion.div 
                  key="success" 
                  initial={{ opacity: 0, scale: 0.95 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0 }} 
                  transition={{ duration: 0.4 }}
                >
                  <Box sx={{ textAlign: 'center', py: 2 }}>
                    <motion.div
                      animate={{ 
                        rotate: [0, 360],
                        scale: [1, 1.2, 1],
                      }}
                      transition={{ duration: 0.6 }}
                    >
                      <Box sx={{ 
                        width: 80, 
                        height: 80, 
                        borderRadius: '20px', 
                        background: 'rgba(110,231,183,0.1)', 
                        border: '1px solid rgba(110,231,183,0.25)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        mx: 'auto', 
                        mb: 3 
                      }}>
                        <CheckCircle sx={{ fontSize: 40, color: '#6EE7B7' }} />
                      </Box>
                    </motion.div>

                    <Typography sx={{ 
                      fontFamily: '"Sora", sans-serif', 
                      fontWeight: 800, 
                      fontSize: '1.6rem', 
                      color: DARK.text, 
                      mb: 1,
                      letterSpacing: '-0.03em',
                    }}>
                      Check Your Email
                    </Typography>
                    
                    <Typography sx={{ color: DARK.muted, fontSize: '0.95rem', mb: 3, lineHeight: 1.6 }}>
                      We've sent a password reset link to
                    </Typography>
                    
                    <Typography sx={{ 
                      color: '#6EE7B7', 
                      fontWeight: 700, 
                      fontSize: '1rem',
                      mb: 4,
                      p: 1.5,
                      background: 'rgba(110,231,183,0.08)',
                      border: `1px solid rgba(110,231,183,0.15)`,
                      borderRadius: '8px',
                      display: 'inline-block'
                    }}>
                      {email}
                    </Typography>

                    <Alert 
                      icon={<CheckCircle fontSize="inherit" />}
                      severity="success" 
                      sx={{ 
                        mb: 3,
                        borderRadius: '12px',
                        background: 'rgba(110,231,183,0.08)',
                        border: '1px solid rgba(110,231,183,0.2)',
                        color: '#A7F3D0',
                        '& .MuiAlert-icon': { color: '#6EE7B7' },
                        textAlign: 'left',
                      }}
                    >
                      <Typography sx={{ fontWeight: 600, mb: 0.5 }}>
                        Reset link sent!
                      </Typography>
                      <Typography variant="body2">
                        The link will expire in 30 minutes for security. Check your spam folder if you don't see it.
                      </Typography>
                    </Alert>

                    <Button
                      component={Link}
                      to="/reset-password"
                      variant="contained"
                      sx={{ mb: 2, textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
                    >
                      Have a reset token? Reset password
                    </Button>

                    <Typography sx={{ color: DARK.subtle, fontSize: '0.85rem', mb: 3 }}>
                      Didn't receive the email?
                    </Typography>

                    <Button 
                      variant="outlined" 
                      onClick={() => {
                        setSuccess(false);
                        setEmail('');
                      }}
                      sx={{ 
                        borderColor: DARK.border, 
                        color: DARK.subtle, 
                        fontFamily: '"Sora", sans-serif', 
                        fontWeight: 700, 
                        borderRadius: '10px', 
                        textTransform: 'none',
                        py: 1.25,
                        px: 3,
                        '&:hover': { 
                          borderColor: 'rgba(110,231,183,0.3)', 
                          color: '#6EE7B7' 
                        } 
                      }}
                    >
                      Try another email
                    </Button>
                  </Box>
                </motion.div>
              ) : (
                /* Form State */
                <motion.div 
                  key="form" 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                >
                  <Box sx={{ textAlign: 'center', mb: 4 }}>
                    <motion.div
                      animate={{ 
                        scale: [1, 1.1, 1],
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Box sx={{ 
                        width: 64, 
                        height: 64, 
                        borderRadius: '16px', 
                        background: 'rgba(129,140,248,0.1)', 
                        border: '1px solid rgba(129,140,248,0.2)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        mx: 'auto', 
                        mb: 3 
                      }}>
                        <Security sx={{ fontSize: 30, color: '#818CF8' }} />
                      </Box>
                    </motion.div>

                    <Typography sx={{ 
                      fontFamily: '"Sora", sans-serif', 
                      fontWeight: 800, 
                      fontSize: '1.6rem', 
                      color: DARK.text, 
                      mb: 1, 
                      letterSpacing: '-0.03em' 
                    }}>
                      Forgot password?
                    </Typography>
                    
                    <Typography sx={{ color: DARK.muted, fontSize: '0.95rem', lineHeight: 1.6 }}>
                      No worries. Enter your email and we'll send you a secure reset link.
                    </Typography>
                  </Box>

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
                        '& .MuiAlert-icon': { color: '#F87171' } 
                      }}
                    >
                      {error}
                    </Alert>
                  )}

                  {/* Form */}
                  <Box component="form" onSubmit={handleSubmit}>
                    <Box sx={{ mb: 3 }}>
                      <Typography sx={labelSx}>Email Address</Typography>
                      <TextField
                        fullWidth
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setError('');
                        }}
                        placeholder="you@example.com"
                        disabled={forgotPasswordMutation.isPending}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Email sx={{ color: DARK.muted, fontSize: 18 }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={inputSx}
                      />
                    </Box>

                    <Typography sx={{ color: DARK.subtle, fontSize: '0.75rem', mb: 3, textAlign: 'center' }}>
                      We'll send a secure link that expires in 30 minutes
                    </Typography>

                    <Button
                      type="submit"
                      fullWidth
                      variant="contained"
                      disabled={forgotPasswordMutation.isPending}
                      endIcon={!forgotPasswordMutation.isPending && <Send />}
                      sx={{ 
                        py: 1.5, 
                        fontFamily: '"Sora", sans-serif', 
                        fontWeight: 700, 
                        borderRadius: '12px', 
                        mb: 2, 
                        background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                        color: '#fff',
                        textTransform: 'none',
                        fontSize: '0.95rem',
                        boxShadow: '0 0 20px rgba(129,140,248,0.3)',
                        '&:hover': { 
                          background: 'linear-gradient(135deg, #6366F1, #818CF8)',
                          boxShadow: '0 0 30px rgba(129,140,248,0.4)',
                          transform: 'translateY(-2px)',
                        },
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {forgotPasswordMutation.isPending ? (
                        <CircularProgress size={22} sx={{ color: '#fff' }} />
                      ) : (
                        'Send Reset Link'
                      )}
                    </Button>
                  </Box>
                </motion.div>
              )}
            </AnimatePresence>
          </Paper>

          {/* Back to Login Link */}
          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <motion.div whileHover={{ x: -4 }}>
              <Typography 
                component={Link} 
                to="/login" 
                sx={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: 0.75, 
                  color: DARK.subtle, 
                  textDecoration: 'none', 
                  fontSize: '0.875rem', 
                  fontWeight: 600,
                  transition: 'color 0.2s ease',
                  '&:hover': { 
                    color: '#6EE7B7' 
                  } 
                }}
              >
                <ArrowBack sx={{ fontSize: 16 }} /> 
                Back to Sign In
              </Typography>
            </motion.div>
          </Box>

          {/* Security Note */}
          <Box sx={{ mt: 4 }}>
            <Typography 
              variant="caption" 
              sx={{ 
                color: DARK.muted, 
                display: 'block',
                textAlign: 'center',
                fontSize: '0.7rem',
              }}
            >
              For your security, password reset links expire after 30 minutes.
              Never share this link with anyone.
            </Typography>
          </Box>
        </motion.div>
      </Container>
    </Box>
  );
};

export default ForgotPassword;