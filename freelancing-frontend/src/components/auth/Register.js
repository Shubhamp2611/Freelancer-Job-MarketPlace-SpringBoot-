import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Grid,
  InputAdornment,
  IconButton,
  Fade,
  Stepper,
  Step,
  StepLabel,
} from '@mui/material';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/authAPI';
import { 
  Person,
  Email,
  Lock,
  Visibility,
  VisibilityOff,
  Business,
  Code,
  ArrowBack,
  ArrowForward
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'USER',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const navigate = useNavigate();

  const registerMutation = useMutation({
    mutationFn: (userData) => authAPI.register(userData),
    onSuccess: (response) => {
      const { accessToken, email } = response.data;
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify({ 
        email, 
        role: formData.role,
        name: formData.name 
      }));
      navigate('/');
    },
    onError: (error) => {
      setError(error.response?.data?.message || 'Registration failed');
    },
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleNext = () => {
    if (activeStep === 0) {
      if (!formData.name || !formData.email) {
        setError('Please fill in all fields');
        return;
      }
    }
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    const { confirmPassword, ...submitData } = formData;
    registerMutation.mutate(submitData);
  };

  const steps = ['Personal Info', 'Account Security', 'Choose Role'];

  const containerStyle = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                name="name"
                label="Full Name"
                value={formData.name}
                onChange={handleChange}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person color="action" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                name="email"
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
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
                  },
                }}
              />
            </Grid>
          </Grid>
        );
      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleChange}
                required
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
                  },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                name="confirmPassword"
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        edge="end"
                      >
                        {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <Alert severity="info" sx={{ borderRadius: '10px' }}>
                Password must be at least 6 characters long
              </Alert>
            </Grid>
          </Grid>
        );
      case 2:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Select Your Role</InputLabel>
                <Select
                  name="role"
                  value={formData.role}
                  label="Select Your Role"
                  onChange={handleChange}
                  sx={{
                    borderRadius: '12px',
                  }}
                >
                  <MenuItem value="USER">
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Person sx={{ mr: 2, color: '#666' }} />
                      <Box>
                        <Typography variant="body1">I'll decide later</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Choose your role in profile settings
                        </Typography>
                      </Box>
                    </Box>
                  </MenuItem>
                  <MenuItem value="CLIENT">
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Business sx={{ mr: 2, color: '#2ed573' }} />
                      <Box>
                        <Typography variant="body1">Hire Freelancers</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Post jobs and find talent
                        </Typography>
                      </Box>
                    </Box>
                  </MenuItem>
                  <MenuItem value="FREELANCER">
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Code sx={{ mr: 2, color: '#1e90ff' }} />
                      <Box>
                        <Typography variant="body1">Find Work</Typography>
                        <Typography variant="caption" color="text.secondary">
                          Browse jobs and get hired
                        </Typography>
                      </Box>
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <Alert severity="info" sx={{ borderRadius: '10px' }}>
                You can change your role anytime in profile settings
              </Alert>
            </Grid>
          </Grid>
        );
      default:
        return 'Unknown step';
    }
  };

  return (
    <Box sx={containerStyle}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Container maxWidth="md">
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
                  background: 'linear-gradient(45deg, #f093fb, #f5576c)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 1
                }}
              >
                Join Our Platform
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Create your account and start your journey
              </Typography>
            </Box>
            
            <Stepper activeStep={activeStep} sx={{ mb: 5 }}>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
            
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
            
            <form onSubmit={handleSubmit}>
              <Box sx={{ mb: 4 }}>
                {getStepContent(activeStep)}
              </Box>
              
              <Grid container spacing={2} justifyContent="space-between">
                <Grid item>
                  {activeStep > 0 && (
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button
                        onClick={handleBack}
                        variant="outlined"
                        startIcon={<ArrowBack />}
                        sx={{
                          borderRadius: '12px',
                          px: 4,
                        }}
                      >
                        Back
                      </Button>
                    </motion.div>
                  )}
                </Grid>
                <Grid item>
                  {activeStep < steps.length - 1 ? (
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button
                        onClick={handleNext}
                        variant="contained"
                        endIcon={<ArrowForward />}
                        sx={{
                          borderRadius: '12px',
                          px: 4,
                          background: 'linear-gradient(45deg, #f093fb, #f5576c)',
                          '&:hover': {
                            background: 'linear-gradient(45deg, #e483eb, #e4475c)',
                          },
                        }}
                      >
                        Continue
                      </Button>
                    </motion.div>
                  ) : (
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={registerMutation.isPending}
                        sx={{
                          py: 1.5,
                          px: 6,
                          borderRadius: '12px',
                          background: 'linear-gradient(45deg, #f093fb, #f5576c)',
                          fontSize: '1rem',
                          fontWeight: 600,
                          boxShadow: '0 4px 20px rgba(240, 147, 251, 0.4)',
                          '&:hover': {
                            background: 'linear-gradient(45deg, #e483eb, #e4475c)',
                            boxShadow: '0 6px 25px rgba(240, 147, 251, 0.6)',
                          },
                        }}
                      >
                        {registerMutation.isPending ? (
                          <CircularProgress size={24} color="inherit" />
                        ) : (
                          'Create Account'
                        )}
                      </Button>
                    </motion.div>
                  )}
                </Grid>
              </Grid>
            </form>
            
            <Box sx={{ textAlign: 'center', mt: 6, pt: 4, borderTop: '1px solid #e0e0e0' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Already have an account?
              </Typography>
              <motion.div whileHover={{ scale: 1.05 }}>
                <Button
                  component={Link}
                  to="/login"
                  variant="outlined"
                  sx={{
                    borderRadius: '12px',
                    px: 4,
                    borderColor: '#f093fb',
                    color: '#f093fb',
                    fontWeight: 600,
                    '&:hover': {
                      borderColor: '#f5576c',
                      backgroundColor: 'rgba(240, 147, 251, 0.04)',
                    },
                  }}
                >
                  Sign In Instead
                </Button>
              </motion.div>
            </Box>
            
            <Box sx={{ mt: 4 }}>
              <Typography variant="caption" color="text.secondary" align="center" display="block">
                By registering, you agree to our Terms of Service and Privacy Policy
              </Typography>
            </Box>
          </Paper>
        </Container>
      </motion.div>
    </Box>
  );
};

export default Register;