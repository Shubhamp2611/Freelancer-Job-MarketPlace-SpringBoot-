/* eslint-disable no-unused-vars */
// src/pages/dashboard/FreelancerDashboard.js
import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Typography,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Avatar,
  IconButton,
  Tooltip,
  Skeleton,
  LinearProgress,
  Paper,
} from '@mui/material';
import {
  Work,
  AttachMoney,
  Star,
  Description,
  TrendingUp,
  Notifications,
  Search,
  FilterList,
  ArrowForward,
  Schedule,
  CheckCircle,
  Pending,
  Visibility,
  PersonOutline,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { jobAPI } from '../api/jobAPI';
import { proposalAPI } from '../api/proposalAPI';
import { contractAPI } from '../api/contractAPI';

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

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }
};

// Proposal status mapping
const proposalStatusMap = {
  PENDING: { 
    color: '#FCD34D', 
    bg: 'rgba(252,211,77,0.1)', 
    icon: <Pending sx={{ fontSize: 14 }} />, 
    label: 'Pending Review' 
  },
  ACCEPTED: { 
    color: '#6EE7B7', 
    bg: 'rgba(110,231,183,0.1)', 
    icon: <CheckCircle sx={{ fontSize: 14 }} />, 
    label: 'Accepted' 
  },
  REJECTED: { 
    color: '#F87171', 
    bg: 'rgba(248,113,113,0.1)', 
    icon: <CheckCircle sx={{ fontSize: 14 }} />, 
    label: 'Rejected' 
  },
  UNDER_REVIEW: { 
    color: '#818CF8', 
    bg: 'rgba(129,140,248,0.1)', 
    icon: <Visibility sx={{ fontSize: 14 }} />, 
    label: 'Under Review' 
  },
  SHORTLISTED: { 
    color: '#10b981', 
    bg: 'rgba(16,185,129,0.1)', 
    icon: <CheckCircle sx={{ fontSize: 14 }} />, 
    label: 'Shortlisted' 
  },
  VIEWED: { 
    color: '#3b82f6', 
    bg: 'rgba(59,130,246,0.1)', 
    icon: <Visibility sx={{ fontSize: 14 }} />, 
    label: 'Viewed' 
  },
};

// Stat Card Component
const StatCard = ({ icon, value, label, color, trend, trendValue }) => (
  <motion.div variants={itemVariants}>
    <Paper
      elevation={0}
      sx={{
        p: 3,
        height: '100%',
        background: DARK.paper,
        border: `1px solid ${DARK.border}`,
        borderRadius: '16px',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          borderColor: `${color}40`,
          boxShadow: `0 20px 40px rgba(0,0,0,0.4)`,
        },
      }}
    >
      <Box sx={{ 
        position: 'absolute', 
        top: 0, 
        right: 0, 
        width: 120, 
        height: 120, 
        background: `radial-gradient(circle at top right, ${color}15 0%, transparent 70%)` 
      }} />
      
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ 
          width: 42, 
          height: 42, 
          borderRadius: '10px', 
          background: `${color}15`, 
          border: `1px solid ${color}30`, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          color, 
          mb: 2 
        }}>
          {React.cloneElement(icon, { sx: { fontSize: 20 } })}
        </Box>
        
        <Typography sx={{ 
          fontFamily: '"Sora", sans-serif', 
          fontWeight: 800, 
          fontSize: '1.8rem', 
          color: DARK.text, 
          letterSpacing: '-0.03em' 
        }}>
          {value}
        </Typography>
        
        <Typography sx={{ 
          color: DARK.subtle, 
          fontSize: '0.82rem', 
          fontWeight: 600, 
          mt: 0.25 
        }}>
          {label}
        </Typography>
      </Box>
      
      {trend && (
        <Chip
          label={`${trendValue > 0 ? '+' : ''}${trendValue}%`}
          size="small"
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: trendValue > 0 ? 'rgba(110,231,183,0.1)' : 'rgba(248,113,113,0.1)',
            color: trendValue > 0 ? '#6EE7B7' : '#F87171',
            fontWeight: 700,
            fontSize: '0.65rem',
            height: 20,
          }} 
        />
      )}
    </Paper>
  </motion.div>
);

// Job Card Component
const JobCard = ({ job, navigate }) => {
  // Process skills
  const skills = job.skillsRequired 
    ? (typeof job.skillsRequired === 'string' 
      ? job.skillsRequired.split(',').map(s => s.trim()).filter(Boolean)
      : job.skillsRequired)
    : job.skills || [];

  return (
    <motion.div whileHover={{ x: 4 }} transition={{ duration: 0.2 }}>
      <Paper
        elevation={0}
        onClick={() => navigate(`/jobs/${job.id}`)}
        sx={{ 
          p: 2.5, 
          borderRadius: '12px', 
          background: DARK.surface, 
          border: `1px solid ${DARK.border}`, 
          mb: 2, 
          cursor: 'pointer', 
          transition: 'all 0.25s ease', 
          '&:hover': { 
            borderColor: 'rgba(129,140,248,0.3)', 
            background: 'rgba(22,22,31,0.8)' 
          } 
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Box sx={{ flex: 1, pr: 2 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 700, 
              color: DARK.text, 
              fontSize: '0.95rem', 
              mb: 1 
            }}>
              {job.title}
            </Typography>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 20, height: 20, bgcolor: '#818CF8', fontSize: '0.65rem' }}>
                {(job.client?.name || job.clientName || 'C')[0]}
              </Avatar>
              <Typography sx={{ color: DARK.muted, fontSize: '0.78rem' }}>
                {job.client?.name || job.clientName || 'Client'} • Posted {new Date(job.createdAt).toLocaleDateString()}
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              color: '#6EE7B7', 
              fontSize: '1.1rem' 
            }}>
              ₹{(job.budget || 0).toLocaleString()}
            </Typography>
            <Chip 
              label={job.type || 'Fixed'} 
              size="small" 
              sx={{ 
                background: 'rgba(129,140,248,0.1)', 
                color: '#818CF8', 
                fontWeight: 600, 
                fontSize: '0.65rem', 
                height: 20, 
                mt: 0.5 
              }} 
            />
          </Box>
        </Box>

        <Typography sx={{ 
          color: DARK.muted, 
          fontSize: '0.82rem', 
          mb: 1.5, 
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
            {skills.slice(0, 3).map(skill => (
              <Chip 
                key={skill} 
                label={skill} 
                size="small" 
                sx={{ 
                  background: 'rgba(110,231,183,0.08)', 
                  color: '#6EE7B7', 
                  fontWeight: 600, 
                  fontSize: '0.65rem', 
                  height: 20 
                }} 
              />
            ))}
            {skills.length > 3 && (
              <Chip 
                label={`+${skills.length - 3}`} 
                size="small" 
                sx={{ 
                  background: 'rgba(148,163,184,0.08)', 
                  color: DARK.subtle, 
                  fontWeight: 600, 
                  fontSize: '0.65rem', 
                  height: 20 
                }} 
              />
            )}
          </Box>
        )}

        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          mt: 2, 
          pt: 2, 
          borderTop: `1px solid ${DARK.border}` 
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Schedule sx={{ fontSize: 12, color: DARK.muted }} />
              <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
                {job.estimatedDuration || 'N/A'} days
              </Typography>
            </Box>
            
            {job.proposalCount > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Description sx={{ fontSize: 12, color: DARK.muted }} />
                <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
                  {job.proposalCount} proposals
                </Typography>
              </Box>
            )}
          </Box>
          
          <Button 
            size="small" 
            endIcon={<ArrowForward sx={{ fontSize: 14 }} />}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/jobs/${job.id}/propose`);
            }}
            sx={{ 
              color: '#818CF8', 
              fontWeight: 700, 
              textTransform: 'none', 
              fontSize: '0.78rem', 
              p: 0, 
              minWidth: 0, 
              '&:hover': { background: 'transparent' } 
            }}
          >
            Apply Now
          </Button>
        </Box>
      </Paper>
    </motion.div>
  );
};

const FreelancerDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeContracts: 0,
    pendingProposals: 0,
    totalEarnings: 0,
    rating: 0,
    completionRate: 0,
    profileCompletion: 0,
    responseTime: '—',
  });
  const [loading, setLoading] = useState(true);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [activeProposals, setActiveProposals] = useState([]);
  const [user, setUser] = useState(null);
  const [contracts, setContracts] = useState([]);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(userData);
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch open jobs
      const jobsResponse = await jobAPI.getJobs('open');
      const allJobs = jobsResponse.data || [];
      
      // Fetch proposals
      let myProposals = [];
      try {
        const proposalsResponse = await proposalAPI.getMyProposals();
        myProposals = proposalsResponse.data || [];
      } catch (err) {
        console.log('Proposals endpoint not available yet');
      }
      
      // Fetch contracts
      let myContracts = [];
      try {
        const contractsResponse = await contractAPI.getMyContracts();
        myContracts = contractsResponse.data || [];
        setContracts(myContracts);
      } catch (err) {
        console.log('Contracts endpoint not available yet');
      }
      
      // Get recommended jobs (limit to 3)
      const recommended = allJobs.slice(0, 3);
      
      // Calculate real stats
      const activeContractsCount = myContracts.filter(c => 
        c.status === 'ACTIVE' || c.status === 'IN_PROGRESS'
      ).length;
      
      const pendingProposalsCount = myProposals.filter(p => 
        p.status === 'PENDING' || p.status === 'UNDER_REVIEW'
      ).length;
      
      const totalEarnings = myContracts
        .reduce((sum, c) => sum + Number(c.amountPaidToFreelancer || 0), 0);
      const completedContracts = myContracts.filter(c => c.status === 'COMPLETED');
      const ratedContracts = completedContracts.filter(c => Number(c.clientRating) > 0);
      const avgRating = ratedContracts.length > 0
        ? (ratedContracts.reduce((sum, c) => sum + Number(c.clientRating), 0) / ratedContracts.length).toFixed(1)
        : '—';
      const completionRate = myContracts.length > 0
        ? Math.round((completedContracts.length / myContracts.length) * 100)
        : 0;
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      const filledFields = [storedUser.name, storedUser.email, storedUser.role].filter(Boolean).length;
      const profileCompletion = Math.round((filledFields / 3) * 100);
      
      setStats({
        activeContracts: activeContractsCount,
        pendingProposals: pendingProposalsCount,
        totalEarnings,
        rating: avgRating,
        completionRate,
        profileCompletion,
        responseTime: '—',
      });
      
      setRecommendedJobs(recommended);
      
      // Set active proposals from API
      setActiveProposals(myProposals.slice(0, 3).map(p => ({
        id: p.id,
        job: p.jobTitle || 'Untitled Job',
        status: p.status || 'PENDING',
        sent: p.submittedAt ? new Date(p.submittedAt).toLocaleDateString() : 'Recently',
        bid: p.proposedPrice || 0
      })));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ background: DARK.bg, minHeight: '100vh', py: 4 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');`}</style>
        <Container maxWidth="lg">
          {/* Header Skeleton */}
          <Skeleton variant="text" width="40%" height={48} sx={{ bgcolor: DARK.paper, borderRadius: 2, mb: 1 }} />
          <Skeleton variant="text" width="60%" height={24} sx={{ bgcolor: DARK.paper, borderRadius: 2, mb: 4 }} />
          
          {/* Stats Skeleton */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {[1, 2, 3, 4].map(i => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Skeleton variant="rectangular" height={140} sx={{ bgcolor: DARK.paper, borderRadius: '16px' }} />
              </Grid>
            ))}
          </Grid>
          
          {/* Performance Skeleton */}
          <Skeleton variant="rectangular" height={100} sx={{ bgcolor: DARK.paper, borderRadius: '20px', mb: 3 }} />
          
          {/* Main Content Skeleton */}
          <Grid container spacing={3}>
            <Grid item xs={12} lg={8}>
              <Skeleton variant="rectangular" height={500} sx={{ bgcolor: DARK.paper, borderRadius: '20px' }} />
            </Grid>
            <Grid item xs={12} lg={4}>
              <Skeleton variant="rectangular" height={300} sx={{ bgcolor: DARK.paper, borderRadius: '20px', mb: 3 }} />
              <Skeleton variant="rectangular" height={200} sx={{ bgcolor: DARK.paper, borderRadius: '20px' }} />
            </Grid>
          </Grid>
        </Container>
      </Box>
    );
  }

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
        <motion.div 
          variants={containerVariants} 
          initial="hidden" 
          animate="visible"
        >
          {/* Header */}
          <motion.div variants={itemVariants}>
            <Box sx={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              mb: 5, 
              alignItems: 'center', 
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
                  Welcome back, {user?.name?.split(' ')[0] || 'Freelancer'}! 👋
                </Typography>
                <Typography sx={{ color: DARK.muted, fontSize: '0.95rem' }}>
                  Here's what's happening with your work today
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Tooltip title="Notifications" arrow>
                  <IconButton
                    sx={{
                      background: DARK.paper,
                      border: `1px solid ${DARK.border}`,
                      borderRadius: '10px',
                      '&:hover': { 
                        borderColor: 'rgba(110,231,183,0.3)',
                        background: DARK.surface,
                      },
                    }}
                  >
                    <Notifications sx={{ color: DARK.subtle, fontSize: 20 }} />
                  </IconButton>
                </Tooltip>
                
                <Button 
                  variant="contained" 
                  startIcon={<Search />} 
                  onClick={() => navigate('/jobs')}
                  sx={{ 
                    py: 1.5, 
                    px: 3, 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '12px', 
                    background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                    color: '#fff', 
                    boxShadow: '0 0 30px rgba(129,140,248,0.25)', 
                    '&:hover': { 
                      boxShadow: '0 0 40px rgba(129,140,248,0.4)',
                      transform: 'translateY(-2px)',
                    },
                    textTransform: 'none',
                  }}
                >
                  Find Jobs
                </Button>
              </Box>
            </Box>
          </motion.div>

          {/* Stats Grid */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                icon={<Work />}
                value={stats.activeContracts}
                label="Active Contracts"
                color="#6EE7B7"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                icon={<Description />}
                value={stats.pendingProposals}
                label="Pending Proposals"
                color="#818CF8"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                icon={<AttachMoney />}
                value={`₹${Number(stats.totalEarnings || 0).toLocaleString()}`}
                label="Total Earnings"
                color="#FCD34D"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                icon={<Star />}
                value={stats.rating}
                label="Client Rating"
                color="#F87171"
              />
            </Grid>
          </Grid>

          {/* Profile Performance */}
          <motion.div variants={itemVariants}>
            <Paper
              elevation={0}
              sx={{ 
                background: DARK.paper, 
                border: `1px solid ${DARK.border}`, 
                borderRadius: '20px', 
                p: 3, 
                mb: 3, 
                display: 'flex', 
                gap: 4, 
                flexWrap: 'wrap', 
                alignItems: 'center' 
              }}
            >
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography sx={{ color: DARK.subtle, fontSize: '0.82rem', fontWeight: 600 }}>
                    Profile Completion
                  </Typography>
                  <Typography sx={{ color: '#6EE7B7', fontSize: '0.82rem', fontWeight: 700 }}>
                    {stats.profileCompletion}%
                  </Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={stats.profileCompletion} 
                  sx={{ 
                    height: 6, 
                    borderRadius: 3, 
                    background: 'rgba(148,163,184,0.08)', 
                    '& .MuiLinearProgress-bar': { 
                      background: 'linear-gradient(90deg, #6EE7B7, #34D399)', 
                      borderRadius: 3 
                    } 
                  }} 
                />
              </Box>
              
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography sx={{ color: DARK.subtle, fontSize: '0.82rem', fontWeight: 600 }}>
                    Job Success Score
                  </Typography>
                  <Typography sx={{ color: '#818CF8', fontSize: '0.82rem', fontWeight: 700 }}>
                    {stats.completionRate}%
                  </Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={stats.completionRate} 
                  sx={{ 
                    height: 6, 
                    borderRadius: 3, 
                    background: 'rgba(148,163,184,0.08)', 
                    '& .MuiLinearProgress-bar': { 
                      background: 'linear-gradient(90deg, #818CF8, #6366F1)', 
                      borderRadius: 3 
                    } 
                  }} 
                />
              </Box>
              
              <Box sx={{ display: 'flex', gap: 3 }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 800, 
                    color: '#6EE7B7', 
                    fontSize: '1.2rem' 
                  }}>
                    {stats.responseTime}
                  </Typography>
                  <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
                    Avg Response
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 800, 
                    color: '#FCD34D', 
                    fontSize: '1.2rem' 
                  }}>
                    —
                  </Typography>
                  <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
                    Ranking
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 800, 
                    color: '#F87171', 
                    fontSize: '1.2rem' 
                  }}>
                    {stats.completionRate}%
                  </Typography>
                  <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
                    Completed
                  </Typography>
                </Box>
              </Box>
            </Paper>
          </motion.div>

          <Grid container spacing={3}>
            {/* Recommended Jobs */}
            <Grid item xs={12} lg={8}>
              <motion.div variants={itemVariants}>
                <Paper
                  elevation={0}
                  sx={{ 
                    background: DARK.paper, 
                    border: `1px solid ${DARK.border}`, 
                    borderRadius: '20px', 
                    p: 3 
                  }}
                >
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    mb: 3 
                  }}>
                    <Box>
                      <Typography sx={{ 
                        fontFamily: '"Sora", sans-serif', 
                        fontWeight: 700, 
                        color: DARK.text, 
                        fontSize: '1.1rem' 
                      }}>
                        Recommended For You
                      </Typography>
                      <Typography sx={{ color: DARK.muted, fontSize: '0.82rem', mt: 0.25 }}>
                        Jobs matching your skills and preferences
                      </Typography>
                    </Box>
                    <Button 
                      size="small" 
                      endIcon={<ArrowForward sx={{ fontSize: 14 }} />} 
                      onClick={() => navigate('/jobs')}
                      sx={{ 
                        color: '#818CF8', 
                        fontWeight: 600, 
                        textTransform: 'none', 
                        fontSize: '0.82rem' 
                      }}
                    >
                      Browse All
                    </Button>
                  </Box>

                  {recommendedJobs.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 6 }}>
                      <Typography sx={{ color: DARK.subtle, mb: 2, fontSize: '0.95rem' }}>
                        No jobs available at the moment
                      </Typography>
                      <Typography sx={{ color: DARK.muted, mb: 3, fontSize: '0.85rem' }}>
                        Check back later for new opportunities
                      </Typography>
                      <Button 
                        variant="contained" 
                        onClick={() => navigate('/jobs')} 
                        sx={{ 
                          background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 700, 
                          borderRadius: '10px',
                          textTransform: 'none',
                          px: 4,
                        }}
                      >
                        Browse All Jobs
                      </Button>
                    </Box>
                  ) : (
                    <>
                      {recommendedJobs.map((job) => (
                        <JobCard key={job.id} job={job} navigate={navigate} />
                      ))}
                    </>
                  )}
                </Paper>
              </motion.div>
            </Grid>

            {/* Right Sidebar */}
            <Grid item xs={12} lg={4}>
              {/* Active Proposals */}
              <motion.div variants={itemVariants}>
                <Paper
                  elevation={0}
                  sx={{ 
                    background: DARK.paper, 
                    border: `1px solid ${DARK.border}`, 
                    borderRadius: '20px', 
                    p: 3, 
                    mb: 3 
                  }}
                >
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    mb: 3 
                  }}>
                    <Typography sx={{ 
                      fontFamily: '"Sora", sans-serif', 
                      fontWeight: 700, 
                      color: DARK.text, 
                      fontSize: '1rem' 
                    }}>
                      Active Proposals
                    </Typography>
                    <Button 
                      size="small" 
                      onClick={() => navigate('/my-proposals')} 
                      sx={{ 
                        color: '#818CF8', 
                        fontWeight: 600, 
                        textTransform: 'none', 
                        fontSize: '0.75rem' 
                      }}
                    >
                      View all
                    </Button>
                  </Box>

                  {activeProposals.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <Typography sx={{ color: DARK.subtle, fontSize: '0.875rem', mb: 2 }}>
                        No proposals submitted yet
                      </Typography>
                      <Button 
                        variant="contained" 
                        size="small" 
                        onClick={() => navigate('/jobs')} 
                        sx={{ 
                          background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 700, 
                          borderRadius: '8px', 
                          fontSize: '0.8rem',
                          textTransform: 'none',
                        }}
                      >
                        Find Jobs
                      </Button>
                    </Box>
                  ) : (
                    activeProposals.map(p => {
                      const s = proposalStatusMap[p.status] || proposalStatusMap.PENDING;
                      return (
                        <Box 
                          key={p.id} 
                          sx={{ 
                            p: 2, 
                            borderRadius: '10px', 
                            background: DARK.surface, 
                            border: `1px solid ${DARK.border}`, 
                            mb: 2,
                            cursor: 'pointer',
                            '&:hover': {
                              borderColor: 'rgba(129,140,248,0.3)',
                            },
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => navigate(`/my-proposals/${p.id}`)}
                        >
                          <Typography sx={{ 
                            fontFamily: '"Sora", sans-serif', 
                            fontWeight: 600, 
                            color: DARK.text, 
                            fontSize: '0.85rem', 
                            mb: 1 
                          }}>
                            {p.job}
                          </Typography>
                          
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Chip 
                              label={s.label} 
                              size="small" 
                              icon={React.cloneElement(s.icon, { sx: { fontSize: 12, color: s.color + ' !important' } })} 
                              sx={{ 
                                background: s.bg, 
                                color: s.color, 
                                fontWeight: 600, 
                                fontSize: '0.68rem', 
                                height: 20 
                              }} 
                            />
                            <Typography sx={{ 
                              fontFamily: '"Sora", sans-serif', 
                              fontWeight: 700, 
                              color: '#6EE7B7', 
                              fontSize: '0.88rem' 
                            }}>
                              ₹{p.bid}
                            </Typography>
                          </Box>
                          
                          <Typography sx={{ color: DARK.muted, fontSize: '0.72rem', mt: 1 }}>
                            Sent {p.sent}
                          </Typography>
                        </Box>
                      );
                    })
                  )}
                </Paper>
              </motion.div>

              {/* Quick Actions */}
              <motion.div variants={itemVariants}>
                <Paper
                  elevation={0}
                  sx={{ 
                    background: DARK.paper, 
                    border: `1px solid ${DARK.border}`, 
                    borderRadius: '20px', 
                    p: 3 
                  }}
                >
                  <Typography sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    color: DARK.text, 
                    fontSize: '1rem', 
                    mb: 3 
                  }}>
                    Quick Actions
                  </Typography>
                  
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {[
                      { label: 'Browse Jobs', path: '/jobs', primary: true },
                      { label: 'My Contracts', path: '/contracts' },
                      { label: 'Edit Profile', path: '/profile' },
                      { label: 'Settings', path: '/settings' },
                      { label: 'View Proposals', path: '/my-proposals' },
                    ].map(({ label, path, primary }) => (
                      <Button 
                        key={label} 
                        fullWidth 
                        variant={primary ? 'contained' : 'outlined'} 
                        onClick={() => navigate(path)}
                        sx={{ 
                          py: 1.25, 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 700, 
                          borderRadius: '10px', 
                          textTransform: 'none', 
                          fontSize: '0.85rem',
                          ...(primary ? { 
                            background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                            color: '#fff', 
                            '&:hover': { 
                              boxShadow: '0 0 30px rgba(129,140,248,0.3)',
                              transform: 'translateY(-1px)',
                            } 
                          } : { 
                            borderColor: DARK.border, 
                            color: DARK.subtle, 
                            '&:hover': { 
                              borderColor: 'rgba(129,140,248,0.3)', 
                              color: '#818CF8', 
                              background: 'rgba(129,140,248,0.04)' 
                            } 
                          }),
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {label}
                      </Button>
                    ))}
                  </Box>
                </Paper>
              </motion.div>
            </Grid>
          </Grid>
        </motion.div>
      </Container>
    </Box>
  );
};

export default FreelancerDashboard;