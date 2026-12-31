/* eslint-disable no-unused-vars */
// src/pages/JobsPage.js
import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  TextField,
  InputAdornment,
  Grid,
  Chip,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  Skeleton,
  MenuItem,
  Select,
  Paper,
  Divider,
} from '@mui/material';
import {
  Search,
  Add,
  Work,
  AccessTime,
  AttachMoney,
  Person,
  HowToVote,
  FilterList,
  TuneRounded,
  ArrowForward,
  Business,
  Code,
  LocationOn,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { jobAPI } from '../api/jobAPI';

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

// Status color configuration
const statusColors = {
  OPEN: { color: '#6EE7B7', bg: 'rgba(110,231,183,0.1)', label: 'Open' },
  IN_PROGRESS: { color: '#FCD34D', bg: 'rgba(252,211,77,0.1)', label: 'In Progress' },
  COMPLETED: { color: '#818CF8', bg: 'rgba(129,140,248,0.1)', label: 'Completed' },
  CLOSED: { color: '#475569', bg: 'rgba(71,85,105,0.1)', label: 'Closed' },
};

// Animation variants
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
};

// Job Card Component (from Claude with original data fields)
const JobCard = ({ job, navigate, isClient, userRole }) => {
  const s = statusColors[job.status] || statusColors.OPEN;
  
  // Process skills (handle both array and string formats)
  const skills = job.skillsRequired 
    ? (typeof job.skillsRequired === 'string' 
      ? job.skillsRequired.split(',').map(s => s.trim()).filter(Boolean)
      : job.skillsRequired)
    : job.skills || [];

  return (
    <motion.div layout variants={itemVariants} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
      <Paper
        elevation={0}
        onClick={() => navigate(`/jobs/${job.id}`)}
        sx={{ 
          p: 3, 
          borderRadius: '16px', 
          background: DARK.paper, 
          border: `1px solid ${DARK.border}`, 
          cursor: 'pointer', 
          transition: 'all 0.25s ease', 
          '&:hover': { 
            borderColor: 'rgba(110,231,183,0.25)', 
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)' 
          } 
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flex: 1, pr: 2 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 700, 
              color: DARK.text, 
              fontSize: '1.1rem', 
              mb: 1, 
              lineHeight: 1.3 
            }}>
              {job.title}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip 
                label={s.label} 
                size="small" 
                sx={{ 
                  background: s.bg, 
                  color: s.color, 
                  fontWeight: 700, 
                  fontSize: '0.7rem', 
                  height: 22 
                }} 
              />
              {job.type && (
                <Chip 
                  label={job.type} 
                  size="small" 
                  sx={{ 
                    background: 'rgba(148,163,184,0.08)', 
                    color: DARK.subtle, 
                    fontWeight: 600, 
                    fontSize: '0.7rem', 
                    height: 22 
                  }} 
                />
              )}
              {job.experienceLevel && (
                <Chip 
                  label={job.experienceLevel} 
                  size="small" 
                  sx={{ 
                    background: 'rgba(129,140,248,0.08)', 
                    color: '#818CF8', 
                    fontWeight: 600, 
                    fontSize: '0.7rem', 
                    height: 22 
                  }} 
                />
              )}
            </Box>
          </Box>
          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              color: '#6EE7B7', 
              fontSize: '1.25rem' 
            }}>
              ₹{(job.budget || 0).toLocaleString()}
            </Typography>
            {job.budgetType && (
              <Typography sx={{ color: DARK.muted, fontSize: '0.7rem' }}>
                {job.budgetType}
              </Typography>
            )}
          </Box>
        </Box>

        {/* Description */}
        <Typography sx={{ 
          color: DARK.muted, 
          fontSize: '0.85rem', 
          mb: 2, 
          display: '-webkit-box', 
          WebkitLineClamp: 2, 
          WebkitBoxOrient: 'vertical', 
          overflow: 'hidden' 
        }}>
          {job.description || 'No description provided'}
        </Typography>

        {/* Skills */}
        {skills.length > 0 && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {skills.slice(0, 5).map(skill => (
              <Chip 
                key={skill} 
                label={skill} 
                size="small" 
                sx={{ 
                  background: 'rgba(129,140,248,0.08)', 
                  color: '#818CF8', 
                  fontWeight: 600, 
                  fontSize: '0.68rem', 
                  height: 20 
                }} 
              />
            ))}
            {skills.length > 5 && (
              <Chip 
                label={`+${skills.length - 5}`} 
                size="small" 
                sx={{ 
                  background: 'rgba(148,163,184,0.08)', 
                  color: DARK.subtle, 
                  fontWeight: 600, 
                  fontSize: '0.68rem', 
                  height: 20 
                }} 
              />
            )}
          </Box>
        )}

        {/* Footer */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          pt: 2, 
          borderTop: `1px solid ${DARK.border}` 
        }}>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            {/* Proposals Count */}
            {typeof job.proposalCount !== 'undefined' && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <HowToVote sx={{ fontSize: 14, color: DARK.subtle }} />
                <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
                  {job.proposalCount} proposal{job.proposalCount !== 1 ? 's' : ''}
                </Typography>
              </Box>
            )}

            {/* Posted Date */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AccessTime sx={{ fontSize: 14, color: DARK.subtle }} />
              <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
                {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'Recently'}
              </Typography>
            </Box>

            {/* Client Name */}
            {(job.clientName || job.client?.name) && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Person sx={{ fontSize: 14, color: DARK.subtle }} />
                <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
                  {job.clientName || job.client?.name}
                </Typography>
              </Box>
            )}

            {/* Location */}
            {job.location && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <LocationOn sx={{ fontSize: 14, color: DARK.subtle }} />
                <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
                  {job.location}
                </Typography>
              </Box>
            )}
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#6EE7B7' }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>
              {isClient ? 'View Details' : (userRole === 'FREELANCER' && job.status === 'OPEN' ? 'Apply Now' : 'View')}
            </Typography>
            <ArrowForward sx={{ fontSize: 14 }} />
          </Box>
        </Box>
      </Paper>
    </motion.div>
  );
};

// Main Component
const JobsPage = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [user, setUser] = useState(null);
  const [sortBy, setSortBy] = useState('newest');

  // Load user from localStorage
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(userData);
    
    // Load initial jobs based on user role (preserved from original)
    if (userData.role === 'FREELANCER') {
      fetchAvailableJobs();
    } else if (userData.role === 'CLIENT') {
      fetchMyJobs();
    } else {
      fetchAllJobs();
    }
  }, []);

  // Fetch available jobs for freelancers
  const fetchAvailableJobs = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await jobAPI.getAvailableJobs(); // Uses /jobs/open
      setJobs(response.data || []);
    } catch (err) {
      console.error('Error fetching available jobs:', err);
      setError(err.response?.data?.message || 'Failed to load available jobs');
    } finally {
      setLoading(false);
    }
  };

  // Fetch my jobs for clients
  const fetchMyJobs = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await jobAPI.getMyJobs();
      setJobs(response.data || []);
    } catch (err) {
      console.error('Error fetching my jobs:', err);
      setError(err.response?.data?.message || 'Failed to load your jobs');
    } finally {
      setLoading(false);
    }
  };

  // Fetch all jobs (for admin or unauthenticated users)
  const fetchAllJobs = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await jobAPI.getJobs('all');
      setJobs(response.data || []);
    } catch (err) {
      console.error('Error fetching all jobs:', err);
      setError(err.response?.data?.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    setLoading(true);
    
    if (user?.role === 'FREELANCER') {
      if (newValue === 0) {
        fetchAvailableJobs(); // Available Jobs
      } else {
        // For Applied Jobs - TODO: Implement API endpoint
        fetchAvailableJobs(); // Placeholder
      }
    } else if (user?.role === 'CLIENT') {
      if (newValue === 0) {
        fetchMyJobs(); // My Jobs
      } else {
        fetchAllJobs(); // Marketplace / All Jobs
      }
    } else {
      fetchAllJobs();
    }
  };

  // Handle search
  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      // Reset search
      if (user?.role === 'FREELANCER') fetchAvailableJobs();
      else if (user?.role === 'CLIENT') fetchMyJobs();
      else fetchAllJobs();
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await jobAPI.searchJobs(searchTerm);
      setJobs(response.data || []);
    } catch (err) {
      console.error('Search error:', err);
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort jobs
  const filteredJobs = jobs
    .filter(job => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        (job.title || '').toLowerCase().includes(term) ||
        (job.description || '').toLowerCase().includes(term) ||
        (job.skillsRequired || '').toLowerCase().includes(term) ||
        (job.skills || []).some(skill => skill.toLowerCase().includes(term))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'budget_high') return (b.budget || 0) - (a.budget || 0);
      if (sortBy === 'budget_low') return (a.budget || 0) - (b.budget || 0);
      return 0;
    });

  const isClient = user?.role === 'CLIENT';
  const isFreelancer = user?.role === 'FREELANCER';

  // Get tab labels based on role (preserved from original)
  const getTabLabels = () => {
    if (isFreelancer) {
      return ['Available Jobs', 'Applied Jobs'];
    } else if (isClient) {
      return ['My Jobs', 'Marketplace'];
    }
    return ['All Jobs', 'Featured'];
  };

  const tabLabels = getTabLabels();

  return (
    <Box sx={{ 
      background: DARK.bg, 
      minHeight: '100vh', 
      py: 4,
      position: 'relative',
      overflow: 'hidden',
    }}>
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

      {/* Google Fonts Import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5 }}
        >
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            mb: 4, 
            flexWrap: 'wrap', 
            gap: 2 
          }}>
            <Box>
              <Typography sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 800, 
                fontSize: { xs: '1.6rem', md: '2rem' }, 
                color: DARK.text, 
                letterSpacing: '-0.03em', 
                mb: 0.5 
              }}>
                {isClient ? 'Hire Talent' : isFreelancer ? 'Find Work' : 'Browse Jobs'}
              </Typography>
              <Typography sx={{ color: DARK.muted, fontSize: '0.95rem' }}>
                {isClient 
                  ? `${filteredJobs.length} job${filteredJobs.length !== 1 ? 's' : ''} posted` 
                  : isFreelancer 
                    ? `${filteredJobs.length} opportunities available` 
                    : `Discover ${filteredJobs.length} jobs`}
              </Typography>
            </Box>
            
            {/* Action Buttons */}
            {isClient && (
              <Button 
                variant="contained" 
                startIcon={<Add />} 
                onClick={() => navigate('/jobs/create')}
                sx={{ 
                  py: 1.5, 
                  px: 3, 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 700, 
                  borderRadius: '12px', 
                  background: 'linear-gradient(135deg, #6EE7B7, #34D399)', 
                  color: '#0A0A0F', 
                  boxShadow: '0 0 30px rgba(110,231,183,0.25)', 
                  '&:hover': { 
                    boxShadow: '0 0 40px rgba(110,231,183,0.4)',
                    transform: 'translateY(-2px)',
                  },
                  transition: 'all 0.2s ease',
                }}
              >
                Post a Job
              </Button>
            )}
            
            {isFreelancer && (
              <Button 
                variant="outlined"
                startIcon={<HowToVote />}
                onClick={() => navigate('/my-proposals')}
                sx={{ 
                  py: 1.5, 
                  px: 3, 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 700, 
                  borderRadius: '12px',
                  borderColor: 'rgba(110,231,183,0.3)',
                  color: '#6EE7B7',
                  '&:hover': {
                    borderColor: '#6EE7B7',
                    background: 'rgba(110,231,183,0.08)',
                  }
                }}
              >
                My Proposals
              </Button>
            )}
          </Box>

          {/* Tabs */}
          {user && (
            <Paper 
              elevation={0}
              sx={{ 
                background: DARK.paper, 
                border: `1px solid ${DARK.border}`, 
                borderRadius: '12px', 
                mb: 3,
                p: 1,
              }}
            >
              <Tabs 
                value={tabValue} 
                onChange={handleTabChange}
                variant="scrollable"
                scrollButtons="auto"
                sx={{ 
                  '& .MuiTab-root': { 
                    color: DARK.subtle, 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 600, 
                    textTransform: 'none', 
                    fontSize: '0.88rem', 
                    minHeight: 48,
                  }, 
                  '& .Mui-selected': { 
                    color: '#6EE7B7 !important' 
                  }, 
                  '& .MuiTabs-indicator': { 
                    background: '#6EE7B7', 
                    height: 3, 
                    borderRadius: 1,
                  } 
                }}
              >
                {tabLabels.map((label, index) => (
                  <Tab key={index} label={label} />
                ))}
              </Tabs>
            </Paper>
          )}

          {/* Search + Filter Bar */}
          <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
            <TextField
              fullWidth
              placeholder={
                isClient ? 'Search jobs in marketplace...' :
                isFreelancer ? 'Search jobs by title, skills, or keywords...' :
                'Search all jobs...'
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: DARK.subtle, fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={{ 
                flex: 1, 
                minWidth: 200, 
                '& .MuiOutlinedInput-root': { 
                  background: DARK.paper, 
                  borderRadius: '12px', 
                  '& fieldset': { borderColor: DARK.border }, 
                  '&:hover fieldset': { borderColor: 'rgba(110,231,183,0.3)' }, 
                  '&.Mui-focused fieldset': { borderColor: '#6EE7B7' } 
                }, 
                '& input': { 
                  color: DARK.text, 
                  py: 1.4, 
                  fontSize: '0.9rem' 
                } 
              }}
            />
            
            <Select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)} 
              displayEmpty
              sx={{ 
                minWidth: 160, 
                background: DARK.paper, 
                borderRadius: '12px', 
                color: DARK.text, 
                fontSize: '0.88rem', 
                '& .MuiOutlinedInput-notchedOutline': { borderColor: DARK.border }, 
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(110,231,183,0.3)' }, 
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#6EE7B7' }, 
                '& .MuiSvgIcon-root': { color: DARK.subtle } 
              }}
            >
              <MenuItem value="newest">Newest First</MenuItem>
              <MenuItem value="budget_high">Budget: High to Low</MenuItem>
              <MenuItem value="budget_low">Budget: Low to High</MenuItem>
            </Select>

            <Button 
              variant="contained" 
              onClick={handleSearch}
              disabled={loading}
              sx={{ 
                px: 3, 
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #6EE7B7, #34D399)',
                color: '#0A0A0F',
                fontWeight: 600,
                '&:hover': {
                  background: 'linear-gradient(135deg, #34D399, #6EE7B7)',
                }
              }}
            >
              Search
            </Button>
            
            <Button 
              variant="outlined"
              onClick={() => {
                setSearchTerm('');
                setSortBy('newest');
                if (user?.role === 'FREELANCER') fetchAvailableJobs();
                else if (user?.role === 'CLIENT') fetchMyJobs();
                else fetchAllJobs();
              }}
              sx={{ 
                borderRadius: '12px',
                borderColor: DARK.border,
                color: DARK.subtle,
                '&:hover': {
                  borderColor: '#6EE7B7',
                  color: '#6EE7B7',
                }
              }}
            >
              Reset
            </Button>
          </Box>
        </motion.div>

        {/* Error Alert */}
        {error && (
          <Alert 
            severity="error" 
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
            <Button 
              size="small" 
              onClick={
                user?.role === 'FREELANCER' ? fetchAvailableJobs : 
                user?.role === 'CLIENT' ? fetchMyJobs : 
                fetchAllJobs
              } 
              sx={{ ml: 2, color: '#FCA5A5', textDecoration: 'underline' }}
            >
              Retry
            </Button>
          </Alert>
        )}

        {/* Loading State */}
        {loading ? (
          <Grid container spacing={3}>
            {[1,2,3,4,5,6].map(i => (
              <Grid item xs={12} md={6} key={i}>
                <Skeleton 
                  variant="rectangular" 
                  height={240} 
                  sx={{ 
                    bgcolor: DARK.paper, 
                    borderRadius: '16px',
                    transform: 'none',
                  }} 
                />
              </Grid>
            ))}
          </Grid>
        ) : filteredJobs.length === 0 ? (
          /* Empty State */
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Paper 
              elevation={0}
              sx={{ 
                textAlign: 'center', 
                py: 12, 
                px: 3,
                background: DARK.paper, 
                border: `1px solid ${DARK.border}`, 
                borderRadius: '20px',
              }}
            >
              <Box sx={{ 
                width: 72, 
                height: 72, 
                borderRadius: '20px', 
                background: 'rgba(110,231,183,0.08)', 
                border: '1px solid rgba(110,231,183,0.15)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                mx: 'auto', 
                mb: 3 
              }}>
                <Work sx={{ fontSize: 32, color: '#6EE7B7' }} />
              </Box>
              <Typography sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                color: DARK.text, 
                fontSize: '1.2rem', 
                mb: 1 
              }}>
                {searchTerm ? 'No jobs match your search' : 'No jobs available'}
              </Typography>
              <Typography sx={{ color: DARK.muted, mb: 3 }}>
                {searchTerm 
                  ? 'Try different keywords or filters' 
                  : isClient 
                    ? 'Post your first job to get started' 
                    : isFreelancer 
                      ? 'Check back later for new opportunities' 
                      : 'No jobs found in the system'}
              </Typography>
              {isClient && tabValue === 0 && (
                <Button 
                  variant="contained" 
                  startIcon={<Add />} 
                  onClick={() => navigate('/jobs/create')}
                  sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '10px', 
                    background: 'linear-gradient(135deg, #6EE7B7, #34D399)', 
                    color: '#0A0A0F',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 4px 20px rgba(110,231,183,0.3)',
                    },
                  }}
                >
                  Post Your First Job
                </Button>
              )}
              {isFreelancer && tabValue === 1 && (
                <Button 
                  variant="contained" 
                  onClick={() => {
                    setTabValue(0);
                    fetchAvailableJobs();
                  }}
                  sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '10px', 
                    background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                    color: '#FFFFFF',
                  }}
                >
                  Browse Available Jobs
                </Button>
              )}
            </Paper>
          </motion.div>
        ) : (
          /* Job Listings */
          <motion.div 
            initial="hidden" 
            animate="visible" 
            variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
          >
            <Grid container spacing={3}>
              {filteredJobs.map(job => (
                <Grid item xs={12} md={6} key={job.id}>
                  <JobCard 
                    job={job} 
                    navigate={navigate} 
                    isClient={isClient}
                    userRole={user?.role}
                  />
                </Grid>
              ))}
            </Grid>
          </motion.div>
        )}
      </Container>
    </Box>
  );
};

export default JobsPage;