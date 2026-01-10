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
  InputAdornment,
  Fade,
} from '@mui/material';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/authAPI';
import { 
  Email,
  CheckCircle,
  ArrowBack,
  Security
} from '@mui/icons-material';
import { motion } from 'framer-motion';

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
      setError(error.response?.data?.message || 'Failed to send reset email');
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
    
    forgotPasswordMutation.mutate(email);
  };

  const containerStyle = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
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
              <Security 
                sx={{ 
                  fontSize: 64, 
                  mb: 2,
                  background: 'linear-gradient(45deg, #4facfe, #00f2fe)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              />
              <Typography 
                variant="h3" 
                sx={{ 
                  fontWeight: 800,
                  background: 'linear-gradient(45deg, #4facfe, #00f2fe)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 1
                }}
              >
                Reset Password
              </Typography>
              <Typography variant="body1" color="text.secondary">
                We'll send you a link to reset your password
              </Typography>
            </Box>
            
            {success && (
              <Fade in={success}>
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200 }}
                >
                  <Alert 
                    icon={<CheckCircle fontSize="inherit" />}
                    severity="success" 
                    sx={{ 
                      mb: 3,
                      borderRadius: '10px',
                      '& .MuiAlert-icon': { 
                        fontSize: '2rem',
                        alignItems: 'center'
                      }
                    }}
                  >
                    <Typography variant="h6" gutterBottom>
                      Email Sent Successfully!
                    </Typography>
                    <Typography variant="body2">
                      We've sent password reset instructions to your email address.
                      Please check your inbox and follow the link.
                    </Typography>
                  </Alert>
                </motion.div>
              </Fade>
            )}
            
            {error && (
              <Fade in={!!error}>
                <Alert 
                  severity="error" 
                  sx={{ 
                    mb: 3,
                    borderRadius: '10px',
                  }}
                >
                  {error}
                </Alert>
              </Fade>
            )}
            
            {!success ? (
              <form onSubmit={handleSubmit}>
                <Typography variant="body1" paragraph color="text.secondary">
                  Enter the email address associated with your account and we'll send you a link to reset your password.
                </Typography>
                
                <TextField
                  fullWidth
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  margin="normal"
                  required
                  disabled={forgotPasswordMutation.isPending}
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
                        borderColor: '#4facfe',
                      },
                    },
                  }}
                />
                
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    disabled={forgotPasswordMutation.isPending}
                    sx={{
                      py: 1.5,
                      mt: 3,
                      mb: 2,
                      borderRadius: '12px',
                      background: 'linear-gradient(45deg, #4facfe, #00f2fe)',
                      fontSize: '1rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      boxShadow: '0 4px 20px rgba(79, 172, 254, 0.4)',
                      '&:hover': {
                        background: 'linear-gradient(45deg, #3e9bed, #00d8e8)',
                        boxShadow: '0 6px 25px rgba(79, 172, 254, 0.6)',
                      },
                    }}
                  >
                    {forgotPasswordMutation.isPending ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : (
                      'Send Reset Link'
                    )}
                  </Button>
                </motion.div>
              </form>
            ) : (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography variant="body1" paragraph color="text.secondary">
                  If you don't see the email, please check your spam folder or try again in a few minutes.
                </Typography>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    component={Link}
                    to="/login"
                    variant="outlined"
                    startIcon={<ArrowBack />}
                    sx={{
                      borderRadius: '12px',
                      px: 4,
                      borderColor: '#4facfe',
                      color: '#4facfe',
                      fontWeight: 600,
                      '&:hover': {
                        borderColor: '#00f2fe',
                        backgroundColor: 'rgba(79, 172, 254, 0.04)',
                      },
                    }}
                  >
                    Back to Login
                  </Button>
                </motion.div>
              </Box>
            )}
            
            <Box sx={{ textAlign: 'center', mt: 4 }}>
              <Typography variant="body2" color="text.secondary">
                Remember your password?
              </Typography>
              <motion.div whileHover={{ scale: 1.05 }}>
                <Button
                  component={Link}
                  to="/login"
                  sx={{
                    mt: 1,
                    color: '#4facfe',
                    fontWeight: 600,
                    textTransform: 'none',
                  }}
                >
                  Sign In Now
                </Button>
              </motion.div>
            </Box>
            
            <Box sx={{ mt: 4, pt: 3, borderTop: '1px solid #e0e0e0' }}>
              <Typography variant="caption" color="text.secondary" align="center">
                For security reasons, the password reset link will expire in 1 hour
              </Typography>
            </Box>
          </Paper>
        </Container>
      </motion.div>
    </Box>
  );
};

export default ForgotPassword;