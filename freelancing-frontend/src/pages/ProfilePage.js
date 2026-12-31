/* eslint-disable no-unused-vars */
// src/pages/ProfilePage.js
import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Typography,
  Box,
  Avatar,
  Button,
  TextField,
  Alert,
  CircularProgress,
  Chip,
  Paper,
  InputAdornment,
  IconButton,
  Divider,
  Skeleton,
} from '@mui/material';
import {
  Edit,
  Save,
  Cancel,
  Work,
  AttachMoney,
  Star,
  LocationOn,
  Phone,
  Email,
  Person,
  VerifiedUser,
  Add,
  Business,
  Code,
  CalendarMonth,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { profileAPI } from '../api/profileAPI';
import { API_BASE_URL } from '../utils/constants';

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
  '& .MuiInputBase-input, & .MuiInputBase-inputMultiline': { 
    color: DARK.text, 
    fontSize: '0.9rem' 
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

// Info Field Component (from Claude)
const InfoField = ({ icon, label, value }) => (
  <Box sx={{ 
    display: 'flex', 
    alignItems: 'center', 
    gap: 2, 
    py: 2, 
    borderBottom: `1px solid ${DARK.border}`, 
    '&:last-child': { borderBottom: 'none' } 
  }}>
    <Box sx={{ 
      width: 36, 
      height: 36, 
      borderRadius: '10px', 
      background: 'rgba(110,231,183,0.08)', 
      border: `1px solid rgba(110,231,183,0.15)`, 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      color: '#6EE7B7', 
      flexShrink: 0 
    }}>
      {React.cloneElement(icon, { sx: { fontSize: 18 } })}
    </Box>
    <Box>
      <Typography sx={{ 
        color: DARK.muted, 
        fontSize: '0.72rem', 
        fontWeight: 600, 
        textTransform: 'uppercase', 
        letterSpacing: '0.05em' 
      }}>
        {label}
      </Typography>
      <Typography sx={{ 
        color: value ? DARK.text : DARK.muted, 
        fontSize: '0.9rem', 
        fontStyle: value ? 'normal' : 'italic' 
      }}>
        {value || 'Not specified'}
      </Typography>
    </Box>
  </Box>
);

// Stats Card Component (preserved from original with styling)
const StatsCard = ({ icon, value, label, color }) => (
  <Paper 
    elevation={0}
    sx={{ 
      p: 2, 
      textAlign: 'center',
      background: DARK.surface,
      border: `1px solid ${DARK.border}`,
      borderRadius: '12px',
      transition: 'all 0.2s ease',
      '&:hover': {
        borderColor: 'rgba(110,231,183,0.3)',
        transform: 'translateY(-2px)',
      }
    }}
  >
    <Box sx={{ 
      width: 40, 
      height: 40, 
      borderRadius: '10px', 
      background: `${color}15`, 
      border: `1px solid ${color}30`, 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      color: color,
      margin: '0 auto',
      mb: 1
    }}>
      {React.cloneElement(icon, { sx: { fontSize: 20 } })}
    </Box>
    <Typography sx={{ 
      fontFamily: '"Sora", sans-serif', 
      fontWeight: 800, 
      color: DARK.text, 
      fontSize: '1.2rem' 
    }}>
      {value}
    </Typography>
    <Typography sx={{ color: DARK.muted, fontSize: '0.7rem', fontWeight: 600 }}>
      {label}
    </Typography>
  </Paper>
);

const ProfilePage = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await profileAPI.getProfile();
      const userData = response.data;
      setUser(userData);
      setEditData({
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        location: userData.location || '',
        bio: userData.bio || '',
        skills: userData.skills || '',
      });
      localStorage.setItem('user', JSON.stringify(userData));
    } catch (err) {
      setError('Failed to load profile');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditToggle = () => {
    if (editing) {
      setEditData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        location: user.location || '',
        bio: user.bio || '',
        skills: user.skills || '',
      });
    }
    setEditing(!editing);
    setError('');
    setSuccess('');
  };

  const handleInputChange = (e) => {
    setEditData({
      ...editData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async () => {
    try {
      setSaveLoading(true);
      setError('');
      setSuccess('');
      
      await profileAPI.updateProfile(editData);
      await fetchProfile(); // Refresh profile data
      setSuccess('Profile updated successfully!');
      setEditing(false);
      
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaveLoading(false);
    }
  };

  const handlePictureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      setSuccess('');
      await profileAPI.uploadProfilePicture(file);
      await fetchProfile();
      setSuccess('Profile picture updated.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to upload profile picture');
    } finally {
      e.target.value = '';
    }
  };

  const avatarSrc = user?.profilePictureUrl
    ? `${API_BASE_URL.replace(/\/api\/?$/, '')}${user.profilePictureUrl}`
    : undefined;

  // Process skills
  const skills = user?.skills 
    ? (typeof user.skills === 'string' 
      ? user.skills.split(',').map(s => s.trim()).filter(Boolean) 
      : user.skills) 
    : [];

  // Role-based styling
  const roleColor = user?.role === 'CLIENT' 
    ? '#6EE7B7' 
    : user?.role === 'ADMIN' 
      ? '#F87171' 
      : '#818CF8';
  
  const roleLabel = user?.role === 'CLIENT' 
    ? 'Client' 
    : user?.role === 'ADMIN' 
      ? 'Admin' 
      : 'Freelancer';

  const roleIcon = user?.role === 'CLIENT' 
    ? <Business /> 
    : user?.role === 'ADMIN' 
      ? <VerifiedUser /> 
      : <Code />;

  if (loading) {
    return (
      <Box sx={{ background: DARK.bg, minHeight: '100vh', py: 4 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');`}</style>
        <Container maxWidth="lg">
          <Grid container spacing={3}>
            <Grid item xs={12} lg={4}>
              <Skeleton 
                variant="rectangular" 
                height={500} 
                sx={{ 
                  bgcolor: DARK.paper, 
                  borderRadius: '20px',
                  transform: 'none',
                }} 
              />
            </Grid>
            <Grid item xs={12} lg={8}>
              <Skeleton 
                variant="rectangular" 
                height={400} 
                sx={{ 
                  bgcolor: DARK.paper, 
                  borderRadius: '20px',
                  transform: 'none',
                }} 
              />
            </Grid>
          </Grid>
        </Container>
      </Box>
    );
  }

  if (!user) {
    return (
      <Box sx={{ background: DARK.bg, minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg">
          <Alert 
            severity="error"
            sx={{ 
              borderRadius: '12px',
              background: 'rgba(248,113,113,0.08)', 
              border: '1px solid rgba(248,113,113,0.2)', 
              color: '#FCA5A5',
            }}
          >
            Failed to load profile data
          </Alert>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ background: DARK.bg, minHeight: '100vh', py: 4, position: 'relative', overflow: 'hidden' }}>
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

      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        {/* Alerts */}
        {(error || success) && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
          >
            <Alert 
              severity={error ? 'error' : 'success'} 
              onClose={() => { setError(''); setSuccess(''); }}
              sx={{ 
                mb: 3, 
                borderRadius: '12px',
                ...(error ? { 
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
              {error || success}
            </Alert>
          </motion.div>
        )}

        <Grid container spacing={3}>
          {/* Profile Card - Left Column */}
          <Grid item xs={12} lg={4}>
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.5 }}
            >
              <Paper 
                elevation={0}
                sx={{ 
                  background: DARK.paper, 
                  border: `1px solid ${DARK.border}`, 
                  borderRadius: '20px', 
                  p: 3, 
                  textAlign: 'center', 
                  position: 'relative', 
                  overflow: 'hidden',
                  backdropFilter: 'blur(20px)',
                }}
              >
                {/* Background gradient */}
                <Box sx={{ 
                  position: 'absolute', 
                  top: 0, 
                  left: 0, 
                  right: 0, 
                  height: 100, 
                  background: `linear-gradient(135deg, ${roleColor}15 0%, transparent 100%)` 
                }} />

                <Box sx={{ position: 'relative', zIndex: 1 }}>
                  <Avatar 
                    src={avatarSrc}
                    sx={{ 
                      width: 100, 
                      height: 100, 
                      mx: 'auto', 
                      mb: 1.5, 
                      fontSize: '2.5rem', 
                      fontFamily: '"Sora", sans-serif', 
                      fontWeight: 800, 
                      background: `linear-gradient(135deg, ${roleColor}, ${roleColor}99)`, 
                      boxShadow: `0 0 30px ${roleColor}40`,
                      border: `3px solid ${roleColor}30`,
                    }}
                  >
                    {(user?.name || 'U')[0].toUpperCase()}
                  </Avatar>

                  <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                    <Button component="label" size="small" variant="outlined" sx={{ textTransform: 'none', color: DARK.subtle, borderColor: DARK.border }}>
                      Upload Photo
                      <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={handlePictureUpload} />
                    </Button>
                    <Button component={Link} to="/wallet" size="small" variant="outlined" sx={{ textTransform: 'none', color: '#6EE7B7', borderColor: 'rgba(110,231,183,0.3)' }}>
                      Wallet & Ledger
                    </Button>
                  </Box>

                  <Typography sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 800, 
                    fontSize: '1.4rem', 
                    color: DARK.text, 
                    mb: 0.5 
                  }}>
                    {user?.name || 'User'}
                  </Typography>
                  
                  <Chip 
                    icon={roleIcon}
                    label={roleLabel} 
                    size="small" 
                    sx={{ 
                      background: `${roleColor}18`, 
                      color: roleColor, 
                      fontWeight: 700, 
                      fontSize: '0.75rem', 
                      border: `1px solid ${roleColor}30`,
                      mb: 2,
                      '& .MuiChip-icon': { color: roleColor, fontSize: '1rem' }
                    }} 
                  />

                  <Typography variant="body2" sx={{ color: DARK.muted, mb: 2 }}>
                    Member since {new Date(user.createdAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long' 
                    })}
                  </Typography>

                  {/* Stats Row */}
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'center', 
                    gap: 4, 
                    my: 3, 
                    py: 2, 
                    borderTop: `1px solid ${DARK.border}`, 
                    borderBottom: `1px solid ${DARK.border}` 
                  }}>
                    {[
                      { label: 'Rating', value: user?.rating ? `${user.rating}★` : 'N/A' },
                      { label: 'Jobs', value: user?.totalJobs || '0' },
                      { label: 'Earned', value: `₹${user?.totalEarnings || 0}` },
                    ].map(({ label, value }) => (
                      <Box key={label}>
                        <Typography sx={{ 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 800, 
                          color: DARK.text, 
                          fontSize: '1.1rem' 
                        }}>
                          {value}
                        </Typography>
                        <Typography sx={{ color: DARK.muted, fontSize: '0.72rem', fontWeight: 600 }}>
                          {label}
                        </Typography>
                      </Box>
                    ))}
                  </Box>

                  {/* Contact Info */}
                  <InfoField icon={<Email />} label="Email" value={user?.email} />
                  <InfoField icon={<Phone />} label="Phone" value={user?.phone} />
                  <InfoField icon={<LocationOn />} label="Location" value={user?.location} />

                  {/* Edit Button */}
                  <Button 
                    fullWidth 
                    variant="contained" 
                    startIcon={editing ? <Cancel /> : <Edit />} 
                    onClick={handleEditToggle}
                    sx={{ 
                      mt: 3, 
                      py: 1.5, 
                      fontFamily: '"Sora", sans-serif', 
                      fontWeight: 700, 
                      borderRadius: '12px', 
                      textTransform: 'none',
                      ...(editing ? { 
                        background: 'rgba(248,113,113,0.15)', 
                        color: '#F87171', 
                        border: '1px solid rgba(248,113,113,0.3)', 
                        boxShadow: 'none',
                        '&:hover': {
                          background: 'rgba(248,113,113,0.25)',
                        }
                      } : { 
                        background: `linear-gradient(135deg, ${roleColor}, ${roleColor}cc)`, 
                        color: '#0A0A0F',
                        '&:hover': {
                          background: `linear-gradient(135deg, ${roleColor}cc, ${roleColor})`,
                          transform: 'translateY(-1px)',
                          boxShadow: `0 4px 20px ${roleColor}40`,
                        }
                      })
                    }}
                  >
                    {editing ? 'Cancel Editing' : 'Edit Profile'}
                  </Button>
                </Box>
              </Paper>
            </motion.div>
          </Grid>

          {/* Edit / Info Panel - Right Column */}
          <Grid item xs={12} lg={8}>
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Paper 
                elevation={0}
                sx={{ 
                  background: DARK.paper, 
                  border: `1px solid ${DARK.border}`, 
                  borderRadius: '20px', 
                  p: 3,
                  backdropFilter: 'blur(20px)',
                }}
              >
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  mb: 3,
                  pb: 2,
                  borderBottom: `1px solid ${DARK.border}` 
                }}>
                  <Box>
                    <Typography sx={{ 
                      fontFamily: '"Sora", sans-serif', 
                      fontWeight: 700, 
                      color: DARK.text, 
                      fontSize: '1.1rem' 
                    }}>
                      {editing ? 'Edit Profile' : 'Profile Details'}
                    </Typography>
                    <Typography sx={{ color: DARK.muted, fontSize: '0.82rem' }}>
                      {editing ? 'Make changes to your profile' : 'Your public profile information'}
                    </Typography>
                  </Box>
                  {editing && (
                    <Button 
                      variant="contained" 
                      startIcon={saveLoading ? <CircularProgress size={16} sx={{ color: '#0A0A0F' }} /> : <Save />}
                      onClick={handleSave} 
                      disabled={saveLoading}
                      sx={{ 
                        py: 1.25, 
                        px: 2.5, 
                        fontFamily: '"Sora", sans-serif', 
                        fontWeight: 700, 
                        borderRadius: '12px', 
                        textTransform: 'none', 
                        background: 'linear-gradient(135deg, #6EE7B7, #34D399)', 
                        color: '#0A0A0F',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #34D399, #6EE7B7)',
                        }
                      }}
                    >
                      {saveLoading ? 'Saving...' : 'Save Changes'}
                    </Button>
                  )}
                </Box>

                <AnimatePresence mode="wait">
                  {editing ? (
                    <motion.div 
                      key="editing" 
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }} 
                      exit={{ opacity: 0 }}
                    >
                      <Grid container spacing={2.5}>
                        <Grid item xs={12} sm={6}>
                          <Typography sx={labelSx}>Full Name</Typography>
                          <TextField
                            fullWidth
                            name="name"
                            value={editData.name || ''}
                            onChange={handleInputChange}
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
                            value={editData.email || ''}
                            onChange={handleInputChange}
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

                        <Grid item xs={12} sm={6}>
                          <Typography sx={labelSx}>Phone Number</Typography>
                          <TextField
                            fullWidth
                            name="phone"
                            value={editData.phone || ''}
                            onChange={handleInputChange}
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

                        <Grid item xs={12} sm={6}>
                          <Typography sx={labelSx}>Location</Typography>
                          <TextField
                            fullWidth
                            name="location"
                            value={editData.location || ''}
                            onChange={handleInputChange}
                            placeholder="City, Country"
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <LocationOn sx={{ color: DARK.muted, fontSize: 18 }} />
                                </InputAdornment>
                              ),
                            }}
                            sx={inputSx}
                          />
                        </Grid>

                        <Grid item xs={12}>
                          <Typography sx={labelSx}>Bio</Typography>
                          <TextField
                            fullWidth
                            name="bio"
                            multiline
                            rows={3}
                            value={editData.bio || ''}
                            onChange={handleInputChange}
                            placeholder="Tell clients about yourself..."
                            sx={inputSx}
                          />
                        </Grid>

                        <Grid item xs={12}>
                          <Typography sx={labelSx}>Skills (comma-separated)</Typography>
                          <TextField
                            fullWidth
                            name="skills"
                            value={editData.skills || ''}
                            onChange={handleInputChange}
                            placeholder="React, Node.js, Python, UI/UX..."
                            sx={inputSx}
                          />
                        </Grid>
                      </Grid>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="viewing" 
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }} 
                      exit={{ opacity: 0 }}
                    >
                      {/* Bio Section */}
                      <Box sx={{ mb: 4 }}>
                        <Typography sx={{ 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 700, 
                          color: DARK.subtle, 
                          fontSize: '0.72rem', 
                          letterSpacing: '0.08em', 
                          textTransform: 'uppercase', 
                          mb: 2 
                        }}>
                          About
                        </Typography>
                        <Typography sx={{ 
                          color: user?.bio ? DARK.text : DARK.muted, 
                          fontSize: '0.9rem', 
                          lineHeight: 1.7, 
                          fontStyle: user?.bio ? 'normal' : 'italic' 
                        }}>
                          {user?.bio || 'No bio added yet. Click Edit Profile to add one.'}
                        </Typography>
                      </Box>

                      {/* Skills */}
                      <Box sx={{ mb: 4 }}>
                        <Typography sx={{ 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 700, 
                          color: DARK.subtle, 
                          fontSize: '0.72rem', 
                          letterSpacing: '0.08em', 
                          textTransform: 'uppercase', 
                          mb: 2 
                        }}>
                          Skills
                        </Typography>
                        {skills.length > 0 ? (
                          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            {skills.map((skill, i) => (
                              <Chip 
                                key={i} 
                                label={skill} 
                                sx={{ 
                                  background: 'rgba(129,140,248,0.1)', 
                                  color: '#818CF8', 
                                  fontWeight: 600, 
                                  fontSize: '0.82rem', 
                                  border: '1px solid rgba(129,140,248,0.2)' 
                                }} 
                              />
                            ))}
                          </Box>
                        ) : (
                          <Typography sx={{ color: DARK.muted, fontSize: '0.875rem', fontStyle: 'italic' }}>
                            No skills listed yet.
                          </Typography>
                        )}
                      </Box>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Paper>
            </motion.div>
          </Grid>

          {/* Stats Section - Full Width */}
          <Grid item xs={12}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Paper 
                elevation={0}
                sx={{ 
                  background: DARK.paper, 
                  border: `1px solid ${DARK.border}`, 
                  borderRadius: '20px', 
                  p: 3,
                  backdropFilter: 'blur(20px)',
                }}
              >
                <Typography sx={{ 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 700, 
                  color: DARK.text, 
                  fontSize: '1.1rem',
                  mb: 3 
                }}>
                  Profile Statistics
                </Typography>

                <Grid container spacing={2}>
                  {user.role === 'FREELANCER' ? (
                    <>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<Work />}
                          value={user.completedJobs || 0}
                          label="Completed Jobs"
                          color="#6EE7B7"
                        />
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<AttachMoney />}
                          value={`₹${user.totalEarnings || 0}`}
                          label="Total Earnings"
                          color="#FCD34D"
                        />
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<Star />}
                          value={user.rating || 'N/A'}
                          label="Rating"
                          color="#818CF8"
                        />
                      </Grid>
                    </>
                  ) : user.role === 'CLIENT' ? (
                    <>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<Work />}
                          value={user.postedJobs || 0}
                          label="Jobs Posted"
                          color="#6EE7B7"
                        />
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<AttachMoney />}
                          value={`₹${user.totalSpent || 0}`}
                          label="Total Spent"
                          color="#FCD34D"
                        />
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<Star />}
                          value={user.clientRating || 'N/A'}
                          label="Client Rating"
                          color="#818CF8"
                        />
                      </Grid>
                    </>
                  ) : (
                    // Admin stats
                    <>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<Work />}
                          value={user.totalUsers || 0}
                          label="Total Users"
                          color="#F87171"
                        />
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<AttachMoney />}
                          value={`$${user.totalRevenue || 0}`}
                          label="Platform Revenue"
                          color="#FCD34D"
                        />
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <StatsCard 
                          icon={<Star />}
                          value={user.activeJobs || 0}
                          label="Active Jobs"
                          color="#818CF8"
                        />
                      </Grid>
                    </>
                  )}
                  
                  <Grid item xs={6} sm={3}>
                    <StatsCard 
                      icon={<CalendarMonth />}
                      value={new Date(user.createdAt).getFullYear()}
                      label="Member Since"
                      color="#94A3B8"
                    />
                  </Grid>
                </Grid>
              </Paper>
            </motion.div>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default ProfilePage;