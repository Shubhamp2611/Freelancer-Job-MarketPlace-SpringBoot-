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
      OPEN: { bg: 'rgba(110,231,183,0.12)', color: '#6EE7B7', label: 'Open' },
      IN_PROGRESS: { bg: 'rgba(252,211,77,0.12)', color: '#FCD34D', label: 'In Progress' },
      COMPLETED: { bg: 'rgba(129,140,248,0.12)', color: '#818CF8', label: 'Completed' },
      CLOSED: { bg: 'rgba(148,163,184,0.12)', color: '#94A3B8', label: 'Closed' },
      CANCELLED: { bg: 'rgba(248,113,113,0.12)', color: '#F87171', label: 'Cancelled' },
    };
    return colors[status] || colors.OPEN;
  };

  const StatCard = ({ icon, value, label, color, subtitle }) => (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        height: '100%',
        background: 'var(--km-paper)',
        backdropFilter: 'blur(18px)',
        border: '1px solid var(--km-border)',
        borderRadius: '18px',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.2s ease',
        '&:hover': {
          borderColor: `${color}66`,
          transform: 'translateY(-2px)',
        },
      }}
    >
      <Box
        sx={{
          width: 42,
          height: 42,
          borderRadius: '12px',
          background: `${color}1F`,
          border: `1px solid ${color}38`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 2,
        }}
      >
        {React.cloneElement(icon, { sx: { fontSize: 20, color } })}
      </Box>
      <Typography
        variant="h4"
        sx={{ fontWeight: 800, color: 'var(--km-text)', fontVariantNumeric: 'tabular-nums', mb: 0.5 }}
      >
        {value}
      </Typography>
      <Typography variant="body2" sx={{ color: 'var(--km-subtle)', fontWeight: 500 }}>
        {label}
      </Typography>
      {subtitle && (
        <Typography variant="caption" sx={{ color, fontWeight: 600, mt: 0.75, display: 'block' }}>
          {subtitle}
        </Typography>
      )}
    </Paper>
  );

  const JobCard = ({ job }) => {
    const statusInfo = getStatusColor(job.status);
    
    return (
      <Card
        elevation={0}
        sx={{
          cursor: 'pointer',
          borderRadius: '16px',
          background: 'var(--km-surface)',
          border: '1px solid var(--km-border)',
          mb: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            borderColor: 'var(--km-border-strong)',
            transform: 'translateX(2px)',
          },
        }}
        onClick={() => navigate(`/jobs/${job.id}`)}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5, gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--km-text)', mb: 1 }}>
                {job.title}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Chip
                  label={statusInfo.label}
                  size="small"
                  sx={{ bgcolor: statusInfo.bg, color: statusInfo.color, fontWeight: 600 }}
                />
                <Chip
                  label={job.type}
                  size="small"
                  variant="outlined"
                  sx={{ borderColor: 'var(--km-border)', color: 'var(--km-subtle)', fontWeight: 500 }}
                />
              </Box>
            </Box>
            <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: 800, color: 'var(--km-accent-2)', fontVariantNumeric: 'tabular-nums' }}
              >
                ₹{Number(job.budget || 0).toLocaleString()}
              </Typography>
            </Box>
          </Box>

          <Typography
            variant="body2"
            sx={{
              mb: 2,
              color: 'var(--km-subtle)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {job.description}
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1.5, borderTop: '1px solid var(--km-border)' }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <People sx={{ fontSize: 16, color: 'var(--km-muted)' }} />
                <Typography variant="caption" sx={{ color: 'var(--km-subtle)', fontWeight: 600 }}>
                  {job.proposalCount ?? 0} proposals
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Schedule sx={{ fontSize: 16, color: 'var(--km-muted)' }} />
                <Typography variant="caption" sx={{ color: 'var(--km-muted)' }}>
                  {new Date(job.createdAt).toLocaleDateString()}
                </Typography>
              </Box>
            </Box>
            <Button
              endIcon={<ArrowForward sx={{ fontSize: 16 }} />}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                color: 'var(--km-accent)',
                p: 0,
                minWidth: 0,
                '&:hover': { background: 'transparent', opacity: 0.85 },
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
      <Box sx={{ minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg">
          <Box sx={{ mb: 4 }}>
            <Skeleton width="40%" height={40} sx={{ bgcolor: 'var(--km-paper)', mb: 1 }} />
            <Skeleton width="60%" height={24} sx={{ bgcolor: 'var(--km-paper)' }} />
          </Box>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {[1, 2, 3, 4].map(i => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Skeleton variant="rectangular" height={140} sx={{ bgcolor: 'var(--km-paper)', borderRadius: '18px' }} />
              </Grid>
            ))}
          </Grid>
          <Skeleton variant="rectangular" height={280} sx={{ bgcolor: 'var(--km-paper)', borderRadius: '20px' }} />
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ color: 'var(--km-text)', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        {/* Kaamly Hero Header Banner (Aurora in Light / Obsidian Gold in Dark) */}
        <Box
          sx={{
            p: { xs: 3, md: 4 },
            mb: 4,
            borderRadius: '22px',
            background: 'var(--km-hero-bg)',
            border: '1px solid var(--km-border)',
            boxShadow: 'var(--km-shadow)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box>
            <Chip
              label="Kaamly · Razorpay Escrow Protected"
              size="small"
              sx={{
                mb: 1.5,
                bgcolor: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                border: '1px solid rgba(255,255,255,0.22)',
                fontWeight: 700,
              }}
            />
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.02em', mb: 0.5 }}>
              Welcome back, {user?.name || 'Client'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.82)' }}>
              Manage posted jobs, review proposals, and track per-milestone INR escrow
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/jobs/create')}
              sx={{
                background: 'var(--km-cta-bg)',
                color: 'var(--km-accent-contrast)',
                textTransform: 'none',
                fontWeight: 800,
                px: 3,
                py: 1.2,
                borderRadius: '12px',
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
              color="#14B8A6"
              subtitle="Receiving proposals"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<Description />}
              value={stats.totalJobs}
              label="Total Jobs Posted"
              color="#6366F1"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<People />}
              value={stats.pendingProposals}
              label="Pending Proposals"
              color="#F5B041"
              subtitle="Awaiting review"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              icon={<AttachMoney />}
              value={`₹${Number(stats.totalSpent || 0).toLocaleString()}`}
              label="Total Paid"
              color="#14B8A6"
            />
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          {/* Recent Jobs */}
          <Grid item xs={12} lg={8}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: '20px',
                background: 'var(--km-paper)',
                backdropFilter: 'blur(18px)',
                border: '1px solid var(--km-border)',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--km-text)' }}>
                    Your Recent Jobs
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--km-subtle)' }}>
                    Track and manage your job postings
                  </Typography>
                </Box>
                <IconButton sx={{ color: 'var(--km-subtle)' }}>
                  <FilterList />
                </IconButton>
              </Box>

              {recentJobs.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Typography variant="h6" sx={{ color: 'var(--km-subtle)' }} gutterBottom>
                    No jobs posted yet
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--km-muted)' }} paragraph>
                    Create your first job posting to get started
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/jobs/create')}
                    sx={{
                      background: 'var(--km-cta-bg)',
                      color: 'var(--km-accent-contrast)',
                      textTransform: 'none',
                      fontWeight: 700,
                      px: 3,
                      borderRadius: '12px',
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
                  mt: 1,
                  borderRadius: '12px',
                  borderColor: 'var(--km-border)',
                  color: 'var(--km-text)',
                  textTransform: 'none',
                  fontWeight: 600,
                  '&:hover': { borderColor: 'var(--km-accent)' },
                }}
              >
                View All Jobs
              </Button>
            </Paper>
          </Grid>

          {/* Right Sidebar */}
          <Grid item xs={12} lg={4}>
            {/* Activity Summary */}
            <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: '20px', background: 'var(--km-paper)', backdropFilter: 'blur(18px)', border: '1px solid var(--km-border)' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--km-text)', mb: 2.5 }}>
                Activity Summary
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{ p: 2, bgcolor: 'var(--km-surface)', borderRadius: '14px', border: '1px solid var(--km-border)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'rgba(245,176,65,0.16)', color: 'var(--km-warn)', width: 36, height: 36 }}>
                      <Work sx={{ fontSize: 18 }} />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--km-text)' }}>
                        Pending Proposals
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'var(--km-subtle)' }}>
                        {stats.pendingProposals} awaiting review
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                <Box sx={{ p: 2, bgcolor: 'var(--km-surface)', borderRadius: '14px', border: '1px solid var(--km-border)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'rgba(167,139,250,0.16)', color: 'var(--km-accent-3)', width: 36, height: 36 }}>
                      <People sx={{ fontSize: 18 }} />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--km-text)' }}>
                        Active Contracts
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'var(--km-subtle)' }}>
                        {stats.activeContracts} contracts in progress
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                <Box sx={{ p: 2, bgcolor: 'var(--km-surface)', borderRadius: '14px', border: '1px solid var(--km-border)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'rgba(20,184,166,0.16)', color: 'var(--km-accent-2)', width: 36, height: 36 }}>
                      <TrendingUp sx={{ fontSize: 18 }} />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--km-text)' }}>
                        Total Paid
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'var(--km-subtle)' }}>
                        ₹{Number(stats.totalSpent || 0).toLocaleString()} across {stats.activeContracts} active contracts
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Paper>

            {/* Quick Actions */}
            <Paper elevation={0} sx={{ p: 3, borderRadius: '20px', background: 'var(--km-paper)', backdropFilter: 'blur(18px)', border: '1px solid var(--km-border)' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--km-text)', mb: 2.5 }}>
                Quick Actions
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => navigate('/jobs/create')}
                  sx={{
                    background: 'var(--km-cta-bg)',
                    color: 'var(--km-accent-contrast)',
                    textTransform: 'none',
                    fontWeight: 700,
                    py: 1.25,
                    borderRadius: '12px',
                  }}
                >
                  Post a New Job
                </Button>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate('/contracts')}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    py: 1.1,
                    borderRadius: '12px',
                    borderColor: 'var(--km-border)',
                    color: 'var(--km-text)',
                    '&:hover': { borderColor: 'var(--km-accent-3)' },
                  }}
                >
                  Manage Contracts
                </Button>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate('/wallet')}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    py: 1.1,
                    borderRadius: '12px',
                    borderColor: 'var(--km-border)',
                    color: 'var(--km-text)',
                    '&:hover': { borderColor: 'var(--km-accent-2)' },
                  }}
                >
                  Open Wallet & Ledger
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default ClientDashboard;