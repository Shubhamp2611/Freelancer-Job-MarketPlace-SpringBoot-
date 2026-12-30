import React, { useState, useEffect, useRef } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Button,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  Avatar,
  IconButton,
  Tooltip,
  Skeleton,
  Alert,
} from '@mui/material';
import {
  Add,
  Work,
  Description,
  AttachMoney,
  People,
  TrendingUp,
  Notifications,
  FilterList,
  ArrowForward,
  Schedule,
  MoreVert,
  Refresh,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { jobAPI } from '../api/jobAPI';
import { proposalAPI } from '../api/proposalAPI';
import { contractAPI } from '../api/contractAPI';

const ClientDashboard = () => {
  const navigate = useNavigate();
  const isMountedRef = useRef(true);
  const retryCountRef = useRef(0);
  
  const [stats, setStats] = useState({
    activeJobs: 0,
    totalJobs: 0,
    pendingProposals: 0,
    activeContracts: 0,
    totalSpent: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentJobs, setRecentJobs] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    if (isMountedRef.current) {
      setUser(userData);
    }
    fetchDashboardData();
    
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchDashboardData = async (attempt = 1) => {
    try {
      if (!isMountedRef.current) return;
      setLoading(true);
      setError(null);
      
      // Fetch client's jobs, contracts, and pending proposal counts
      const [response, contractsRes] = await Promise.all([
        jobAPI.getJobs('my-jobs'),
        contractAPI.getMyContracts().catch(() => ({ data: [] })),
      ]);
      const jobs = response.data || [];
      const contracts = contractsRes.data || [];
      const proposalCounts = await Promise.all(
        jobs.map(async (job) => {
          try {
            const propRes = await proposalAPI.getProposalsForJob(job.id);
            const list = propRes.data || [];
            return {
              id: job.id,
              total: list.length,
              pending: list.filter((p) => p.status === 'PENDING').length,
            };
          } catch {
            return { id: job.id, total: 0, pending: 0 };
          }
        })
      );
      const countByJobId = Object.fromEntries(proposalCounts.map((c) => [c.id, c.total]));
      const jobsWithCounts = jobs.map((job) => ({ ...job, proposalCount: countByJobId[job.id] || 0 }));
      
      if (!isMountedRef.current) return;
      
      const activeJobs = jobs.filter(job => job.status === 'OPEN').length;
      const pendingProposals = proposalCounts.reduce((sum, c) => sum + c.pending, 0);
      const activeContracts = contracts.filter(c => c.status === 'ACTIVE').length;
      const totalSpent = contracts
        .filter(c => c.escrowFunded)
        .reduce((sum, c) => sum + Number(c.amountPaidToFreelancer || 0), 0);
      
      setStats({
        activeJobs,
        totalJobs: jobs.length,
        pendingProposals,
        activeContracts,
        totalSpent,
      });
      
      setRecentJobs(jobsWithCounts.slice(0, 3));
      retryCountRef.current = 0;
    } catch (error) {
      if (!isMountedRef.current) return;
      
      console.error('Error fetching dashboard data:', error);
      
      // Handle 429 rate limit with retry logic
      if (error.response?.status === 429) {
        const maxRetries = 3;
        const retryDelay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Exponential backoff: 1s, 2s, 4s...
        
        if (attempt < maxRetries) {
          console.log(`Rate limited. Retrying in ${retryDelay}ms... (Attempt ${attempt}/${maxRetries})`);
          setError(`API rate limited. Retrying in ${retryDelay / 1000}s...`);
          retryCountRef.current = attempt;
          
          // Auto-retry after delay
          setTimeout(() => {
            if (isMountedRef.current) {
              fetchDashboardData(attempt + 1);
            }
          }, retryDelay);
        } else {
          setError('Service temporarily unavailable due to high traffic. Please try again in a moment.');
        }
      } else if (error.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
      } else {
        setError('Failed to load dashboard data. Please try again.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRetrying(false);
      }
    }
  };

  const handleRetry = () => {
    setRetrying(true);
    retryCountRef.current = 0;
    fetchDashboardData();
  };

  const getStatusColor = (status) => {
    const colors = {
      OPEN: { bg: '#10b98115', color: '#10b981', label: 'Open' },
      IN_PROGRESS: { bg: '#f59e0b15', color: '#f59e0b', label: 'In Progress' },
      COMPLETED: { bg: '#6366f115', color: '#6366f1', label: 'Completed' },
      CLOSED: { bg: '#6b728015', color: '#6b7280', label: 'Closed' },
    };
    return colors[status] || colors.OPEN;
  };

  const StatCard = ({ icon, value, label, color, subtitle }) => (
    <Paper
      sx={{
        p: 3,
        height: '100%',
        background: `linear-gradient(135deg, ${color}15 0%, ${color}05 100%)`,
        border: `1px solid ${color}30`,
        borderRadius: 3,
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-8px)',
          boxShadow: '0 12px 24px rgba(0,0,0,0.1)',
        },
      }}
    >
      <Box sx={{ position: 'absolute', top: -20, right: -20, opacity: 0.1, fontSize: 80 }}>
        {icon}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        {React.cloneElement(icon, { sx: { fontSize: 32, color } })}
      </Box>
      <Typography variant="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
        {label}
      </Typography>
      {subtitle && (
        <Typography variant="caption" sx={{ color, fontWeight: 600, mt: 1, display: 'block' }}>
          {subtitle}
        </Typography>
      )}
    </Paper>
  );

  const JobCard = ({ job }) => {
    const statusInfo = getStatusColor(job.status);
    
    return (
      <Card
        sx={{
          cursor: 'pointer',
          borderRadius: 3,
          border: '1px solid #e5e7eb',
          mb: 2,
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: '0 20px 40px rgba(0,0,0,0.08)',
            borderColor: '#6366f1',
            transform: 'translateX(4px)',
          },
        }}
        onClick={() => navigate(`/jobs/${job.id}`)}
      >
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                {job.title}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Chip
                  label={statusInfo.label}
                  size="small"
                  sx={{ bgcolor: statusInfo.bg, color: statusInfo.color, fontWeight: 600 }}
                />
                <Chip
                  label={job.type}
                  size="small"
                  variant="outlined"
                  sx={{ borderColor: '#e5e7eb', fontWeight: 500 }}
                />
              </Box>
            </Box>
            <Box sx={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#6366f1', mb: 0.5 }}>
                ₹{Number(job.budget || 0).toLocaleString()}
              </Typography>
              <IconButton size="small">
                <MoreVert fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mb: 2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {job.description}
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 2, borderTop: '1px solid #e5e7eb' }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <People sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  {job.proposalCount ?? 0} proposals
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Schedule sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography variant="caption" color="text.secondary">
                  {new Date(job.createdAt).toLocaleDateString()}
                </Typography>
              </Box>
            </Box>
            <Button
              endIcon={<ArrowForward />}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                color: '#6366f1',
              }}
            >
              View Details
            </Button>
          </Box>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <Box sx={{ bgcolor: '#f9fafb', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg">
          {/* Header Skeleton */}
          <Box sx={{ mb: 4 }}>
            <Skeleton width="40%" height={40} sx={{ mb: 1 }} />
            <Skeleton width="60%" height={24} />
          </Box>

          {/* Stats Skeleton */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {[1, 2, 3, 4].map(i => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Skeleton
                  variant="rectangular"
                  height={140}
                  sx={{ borderRadius: 3 }}
                />
              </Grid>
            ))}
          </Grid>

          {/* Recent Jobs Skeleton */}
          <Box sx={{ mb: 4 }}>
            <Skeleton width="25%" height={32} sx={{ mb: 2 }} />
            {[1, 2, 3].map(i => (
              <Skeleton
                key={i}
                variant="rectangular"
                height={120}
                sx={{ borderRadius: 2, mb: 2 }}
              />
            ))}
          </Box>

          {/* Proposals Skeleton */}
          <Box>
            <Skeleton width="25%" height={32} sx={{ mb: 2 }} />
            {[1, 2].map(i => (
              <Skeleton
                key={i}
                variant="rectangular"
                height={100}
                sx={{ borderRadius: 2, mb: 2 }}
              />
            ))}
          </Box>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#f9fafb', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4, alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
              Welcome back, {user?.name || 'Client'}! 👋
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage your projects and find the perfect talent
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Notifications">
              <IconButton
                sx={{
                  bgcolor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  '&:hover': { bgcolor: '#f9fafb' },
                }}
              >
                <Notifications />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/jobs/create')}
              sx={{
                background: 'linear-gradient(45deg, #10b981, #059669)',
                textTransform: 'none',
                fontWeight: 600,
                px: 3,
                borderRadius: 3,
                boxShadow: '0 4px 12px rgba(16,185,129,0.3)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #059669, #047857)',
                },
              }}
            >
              Post New Job
            </Button>
          </Box>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert
            severity="warning"
            onClose={handleRetry}
            action={
              <Button
                color="inherit"
                size="small"
                startIcon={<Refresh />}
                onClick={handleRetry}
                disabled={retrying}
              >
                {retrying ? 'Retrying...' : 'Retry'}
              </Button>
            }
            sx={{ mb: 3 }}
          >
            {error} {retryCountRef.current > 0 && `(Attempt ${retryCountRef.current})`}
          </Alert>
        )}

        {/* Stats Grid */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<Work />}
              value={stats.activeJobs}
              label="Active Jobs"
              color="#10b981"
              subtitle="Receiving proposals"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<Description />}
              value={stats.totalJobs}
              label="Total Jobs Posted"
              color="#6366f1"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<People />}
              value={stats.pendingProposals}
              label="Pending Proposals"
              color="#f59e0b"
              subtitle="Awaiting review"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<AttachMoney />}
              value={`₹${Number(stats.totalSpent || 0).toLocaleString()}`}
              label="Total Paid"
              color="#8b5cf6"
            />
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          {/* Recent Jobs */}
          <Grid item xs={12} lg={8}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                border: '1px solid #e5e7eb',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Your Recent Jobs
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Track and manage your job postings
                  </Typography>
                </Box>
                <IconButton>
                  <FilterList />
                </IconButton>
              </Box>

              {recentJobs.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No jobs posted yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    Create your first job posting to get started
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/jobs/create')}
                    sx={{
                      background: 'linear-gradient(45deg, #10b981, #059669)',
                      textTransform: 'none',
                      fontWeight: 600,
                      px: 4,
                      borderRadius: 3,
                    }}
                  >
                    Post Your First Job
                  </Button>
                </Box>
              ) : (
                <>
                  {recentJobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </>
              )}

              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate('/jobs')}
                sx={{
                  mt: 2,
                  borderRadius: 3,
                  borderColor: '#e5e7eb',
                  color: 'text.primary',
                  textTransform: 'none',
                  fontWeight: 600,
                  '&:hover': { borderColor: '#6366f1', bgcolor: '#6366f105' },
                }}
              >
                View All Jobs
              </Button>
            </Paper>
          </Grid>

          {/* Right Sidebar */}
          <Grid item xs={12} lg={4}>
            {/* Activity Summary */}
            <Paper sx={{ p: 3, mb: 3, borderRadius: 3, border: '1px solid #e5e7eb' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Activity Summary
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box
                  sx={{
                    p: 2,
                    bgcolor: '#f9fafb',
                    borderRadius: 3,
                    border: '1px solid #e5e7eb',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                    <Avatar sx={{ bgcolor: '#10b98115', color: '#10b981', width: 40, height: 40 }}>
                      <Work />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Pending Proposals
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {stats.pendingProposals} awaiting review
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                <Box
                  sx={{
                    p: 2,
                    bgcolor: '#f9fafb',
                    borderRadius: 3,
                    border: '1px solid #e5e7eb',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                    <Avatar sx={{ bgcolor: '#6366f115', color: '#6366f1', width: 40, height: 40 }}>
                      <People />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Active Contracts
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {stats.activeContracts} contracts in progress
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                <Box
                  sx={{
                    p: 2,
                    bgcolor: '#f9fafb',
                    borderRadius: 3,
                    border: '1px solid #e5e7eb',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                    <Avatar sx={{ bgcolor: '#f59e0b15', color: '#f59e0b', width: 40, height: 40 }}>
                      <TrendingUp />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Total Paid
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        ₹{Number(stats.totalSpent || 0).toLocaleString()} across {stats.activeContracts} active contracts
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Paper>

            {/* Quick Actions */}
            <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid #e5e7eb' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Quick Actions
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/jobs/create')}
                    sx={{
                      background: 'linear-gradient(45deg, #6366f1, #8b5cf6)',
                      textTransform: 'none',
                      fontWeight: 600,
                      py: 1.5,
                      borderRadius: 3,
                    }}
                  >
                    Post New Job
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate('/jobs')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      borderRadius: 3,
                      borderColor: '#e5e7eb',
                      '&:hover': { borderColor: '#6366f1' },
                    }}
                  >
                    Browse Jobs
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate('/contracts')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      borderRadius: 3,
                      borderColor: '#e5e7eb',
                      '&:hover': { borderColor: '#6366f1' },
                    }}
                  >
                    Contracts
                  </Button>
                </Grid>
                <Grid item xs={12}>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => navigate('/profile')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      borderRadius: 3,
                      borderColor: '#e5e7eb',
                      '&:hover': { borderColor: '#6366f1' },
                    }}
                  >
                    Edit Profile
                  </Button>
                </Grid>
              </Grid>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default ClientDashboard;