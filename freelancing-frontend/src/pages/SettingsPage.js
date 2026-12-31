/* eslint-disable no-unused-vars */
// src/pages/SettingsPage.js
import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Grid,
  Alert,
  CircularProgress,
  Divider,
  Paper,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { Settings as SettingsIcon, Notifications, Security, Palette, Person, Save, Lock, Notifications as Bell, Email, Phone, Visibility, VisibilityOff } from '@mui/icons-material';
import { motion } from 'framer-motion';

// Dark theme constants (matching the new design system)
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
    fontSize: '0.9rem',
    py: 1.5,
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

// Simple notification hook (preserved from original)
const useNotification = () => {
  const [message, setMessage] = useState('');
  const [type, setType] = useState('success');

  const showSuccess = (msg) => {
    setMessage(msg);
    setType('success');
    setTimeout(() => setMessage(''), 3000);
  };

  const showError = (msg) => {
    setMessage(msg);
    setType('error');
    setTimeout(() => setMessage(''), 3000);
  };

  return { showSuccess, showError, message, type, setMessage };
};

// Section Card Component (from Claude's design)
const SectionCard = ({ icon, title, subtitle, children }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }} 
    animate={{ opacity: 1, y: 0 }} 
    transition={{ duration: 0.4 }}
  >
    <Paper 
      elevation={0}
      sx={{ 
        background: DARK.paper, 
        border: `1px solid ${DARK.border}`, 
        borderRadius: '20px', 
        p: 3, 
        mb: 3,
        backdropFilter: 'blur(20px)',
      }}
    >
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 2, 
        mb: 3, 
        pb: 2.5, 
        borderBottom: `1px solid ${DARK.border}` 
      }}>
        <Box sx={{ 
          width: 40, 
          height: 40, 
          borderRadius: '10px', 
          background: 'rgba(110,231,183,0.08)', 
          border: '1px solid rgba(110,231,183,0.15)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          color: '#6EE7B7' 
        }}>
          {React.cloneElement(icon, { sx: { fontSize: 20 } })}
        </Box>
        <Box>
          <Typography sx={{ 
            fontFamily: '"Sora", sans-serif', 
            fontWeight: 700, 
            color: DARK.text, 
            fontSize: '1rem' 
          }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{ color: DARK.muted, fontSize: '0.78rem' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      {children}
    </Paper>
  </motion.div>
);

// Toggle Row Component (from Claude's design)
const ToggleRow = ({ label, description, checked, onChange, color = '#6EE7B7' }) => (
  <Box sx={{ 
    display: 'flex', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    py: 2, 
    borderBottom: `1px solid ${DARK.border}`, 
    '&:last-child': { borderBottom: 'none' } 
  }}>
    <Box>
      <Typography sx={{ color: DARK.text, fontWeight: 600, fontSize: '0.9rem' }}>
        {label}
      </Typography>
      {description && (
        <Typography sx={{ color: DARK.muted, fontSize: '0.78rem', mt: 0.25 }}>
          {description}
        </Typography>
      )}
    </Box>
    <Switch 
      checked={checked} 
      onChange={onChange}
      sx={{ 
        '& .MuiSwitch-switchBase.Mui-checked': { 
          color: '#0A0A0F' 
        }, 
        '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { 
          background: color 
        }, 
        '& .MuiSwitch-track': { 
          background: 'rgba(148,163,184,0.2)' 
        } 
      }} 
    />
  </Box>
);

const SettingsPage = () => {
  const { showSuccess, showError, message, type, setMessage } = useNotification();
  
  // State from original component
  const [user, setUser] = useState({ fullName: '', email: '', phone: '' });
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    phone: '',
  });
  
  // Password state from Claude's design
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  
  // Settings state (merged from both)
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    marketingEmails: true,
    twoFactorAuth: false,
    privateProfile: false,
    showOnlineStatus: true,
  });

  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Load user from localStorage on mount (preserved from original)
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        setProfileData({
          fullName: parsedUser.fullName || parsedUser.name || '',
          email: parsedUser.email || '',
          phone: parsedUser.phone || '',
        });
      }
    } catch (err) {
      console.error('Failed to parse user:', err);
    }
  }, []);

  // Handlers from original
  const handleSettingChange = (key) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  // Toggle handler from Claude
  const toggleSetting = (key) => setSettings(prev => ({ ...prev, [key]: !prev[key] }));

  // Profile save handler (merged)
  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update localStorage (preserved from original)
      const updatedUser = { ...user, ...profileData };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      showSuccess('Profile updated successfully!');
    } catch (error) {
      showError(error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  // Password save handler (from Claude)
  const handlePasswordSave = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword) { 
      showError('Please fill all password fields.'); 
      return; 
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) { 
      showError('New passwords do not match.'); 
      return; 
    }
    if (passwordData.newPassword.length < 6) { 
      showError('Password must be at least 6 characters.'); 
      return; 
    }
    try {
      setLoading(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      showSuccess('Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      showError(error.message || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  // Settings save handler (from original)
  const handleSaveSettings = async () => {
    try {
      setLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      showSuccess('Settings saved successfully!');
    } catch (error) {
      showError(error.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      background: DARK.bg, 
      minHeight: '100vh', 
      py: 4,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background Gradient Elements (from Login/Register) */}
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

      {/* Google Fonts Import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5 }}
        >
          <Box sx={{ mb: 4 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              fontSize: { xs: '1.6rem', md: '2rem' }, 
              color: DARK.text, 
              letterSpacing: '-0.03em', 
              mb: 0.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}>
              <SettingsIcon sx={{ fontSize: 32, color: '#6EE7B7' }} />
              Settings
            </Typography>
            <Typography sx={{ color: DARK.muted }}>
              Manage your account preferences and security
            </Typography>
          </Box>
        </motion.div>

        {/* Alert Notification */}
        {message && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
          >
            <Alert 
              severity={type} 
              onClose={() => setMessage('')}
              sx={{ 
                mb: 3, 
                borderRadius: '12px',
                ...(type === 'error' ? { 
                  background: 'rgba(248,113,113,0.08)', 
                  border: '1px solid rgba(248,113,113,0.2)', 
                  color: '#FCA5A5', 
                  '& .MuiAlert-icon': { color: '#F87171' } 
                } : { 
                  background: 'rgba(110,231,183,0.08)', 
                  border: '1px solid rgba(110,231,183,0.2)', 
                  color: '#A7F3D0', 
                  '& .MuiAlert-icon': { color: '#6EE7B7' } 
                })
              }}
            >
              {message}
            </Alert>
          </motion.div>
        )}

        {/* Profile Section */}
        <SectionCard icon={<Person />} title="Profile Information" subtitle="Update your personal information">
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6}>
              <Typography sx={labelSx}>Full Name</Typography>
              <TextField
                fullWidth
                name="fullName"
                value={profileData.fullName}
                onChange={handleProfileChange}
                placeholder="John Doe"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person sx={{ color: DARK.muted, fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography sx={labelSx}>Email Address</Typography>
              <TextField
                fullWidth
                name="email"
                type="email"
                value={profileData.email}
                onChange={handleProfileChange}
                placeholder="you@example.com"
                disabled
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Email sx={{ color: DARK.muted, fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography sx={labelSx}>Phone Number</Typography>
              <TextField
                fullWidth
                name="phone"
                value={profileData.phone}
                onChange={handleProfileChange}
                placeholder="+1 (555) 000-0000"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Phone sx={{ color: DARK.muted, fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button 
              variant="contained" 
              onClick={handleSaveProfile} 
              disabled={loading}
              startIcon={loading ? <CircularProgress size={16} sx={{ color: '#0A0A0F' }} /> : <Save />}
              sx={{ 
                py: 1.25, 
                px: 3, 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                borderRadius: '10px', 
                background: 'linear-gradient(135deg, #6EE7B7, #34D399)', 
                color: '#0A0A0F', 
                textTransform: 'none',
                '&:hover': {
                  background: 'linear-gradient(135deg, #34D399, #6EE7B7)',
                }
              }}
            >
              {loading ? 'Saving...' : 'Save Profile'}
            </Button>
          </Box>
        </SectionCard>

        {/* Password Section */}
        <SectionCard icon={<Lock />} title="Change Password" subtitle="Keep your account secure">
          <Grid container spacing={2.5}>
            <Grid item xs={12}>
              <Typography sx={labelSx}>Current Password</Typography>
              <TextField
                fullWidth
                type={showCurrentPassword ? 'text' : 'password'}
                value={passwordData.currentPassword}
                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                placeholder="Enter current password"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock sx={{ color: DARK.muted, fontSize: 18 }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        edge="end"
                        sx={{ color: DARK.muted }}
                      >
                        {showCurrentPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography sx={labelSx}>New Password</Typography>
              <TextField
                fullWidth
                type={showNewPassword ? 'text' : 'password'}
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                placeholder="Min. 6 characters"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock sx={{ color: DARK.muted, fontSize: 18 }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        edge="end"
                        sx={{ color: DARK.muted }}
                      >
                        {showNewPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography sx={labelSx}>Confirm New Password</Typography>
              <TextField
                fullWidth
                type={showConfirmPassword ? 'text' : 'password'}
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                placeholder="Repeat new password"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock sx={{ color: DARK.muted, fontSize: 18 }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        edge="end"
                        sx={{ color: DARK.muted }}
                      >
                        {showConfirmPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button 
              variant="contained" 
              onClick={handlePasswordSave} 
              disabled={loading}
              sx={{ 
                py: 1.25, 
                px: 3, 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                borderRadius: '10px', 
                background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                color: '#fff', 
                textTransform: 'none',
                '&:hover': {
                  background: 'linear-gradient(135deg, #6366F1, #818CF8)',
                }
              }}
            >
              Update Password
            </Button>
          </Box>
        </SectionCard>

        {/* Notifications Section */}
        <SectionCard icon={<Bell />} title="Notifications" subtitle="Choose what updates you want to receive">
          <ToggleRow 
            label="Email Notifications" 
            description="Get notified about proposals, contracts, and messages" 
            checked={settings.emailNotifications} 
            onChange={() => toggleSetting('emailNotifications')} 
          />
          <ToggleRow 
            label="SMS Notifications" 
            description="Receive important alerts via text message" 
            checked={settings.smsNotifications} 
            onChange={() => toggleSetting('smsNotifications')} 
          />
          <ToggleRow 
            label="Marketing Emails" 
            description="Stay updated with platform news and offers" 
            checked={settings.marketingEmails} 
            onChange={() => toggleSetting('marketingEmails')} 
            color="#818CF8" 
          />
        </SectionCard>

        {/* Security & Privacy Section */}
        <SectionCard icon={<Security />} title="Security & Privacy" subtitle="Control your account security settings">
          <ToggleRow 
            label="Two-Factor Authentication" 
            description="Add an extra layer of security to your account" 
            checked={settings.twoFactorAuth} 
            onChange={() => toggleSetting('twoFactorAuth')} 
            color="#F87171" 
          />
          <ToggleRow 
            label="Private Profile" 
            description="Only people you connect with can see your profile" 
            checked={settings.privateProfile} 
            onChange={() => toggleSetting('privateProfile')} 
            color="#FCD34D" 
          />
          <ToggleRow 
            label="Show Online Status" 
            description="Let others see when you're active" 
            checked={settings.showOnlineStatus} 
            onChange={() => toggleSetting('showOnlineStatus')} 
          />
        </SectionCard>

        {/* Save All Settings Button (from original) */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Button
            variant="contained"
            size="large"
            onClick={handleSaveSettings}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} sx={{ color: '#0A0A0F' }} /> : <Save />}
            sx={{
              py: 1.5,
              px: 4,
              fontSize: '1rem',
              fontWeight: 700,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6EE7B7, #818CF8)',
              color: '#0A0A0F',
              textTransform: 'none',
              '&:hover': {
                background: 'linear-gradient(135deg, #818CF8, #6EE7B7)',
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 30px rgba(110,231,183,0.3)',
              },
              transition: 'all 0.2s ease',
            }}
          >
            {loading ? 'Saving...' : 'Save All Settings'}
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default SettingsPage;