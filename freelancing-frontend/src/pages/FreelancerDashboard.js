import React, { useState, useEffect } from 'react';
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
} from '@mui/material';
import { Work, AttachMoney, Star, Description, TrendingUp } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { jobAPI } from '../api/jobAPI';
import { proposalAPI } from '../api/proposalAPI';

const FreelancerDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeContracts: 0,
    pendingProposals: 0,
    totalEarnings: 0,
    rating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [user, setUser] = useState(null);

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
      
      // Fetch proposals (if endpoint exists)
      let myProposals = [];
      try {
        const proposalsResponse = await proposalAPI.getMyProposals();
        myProposals = proposalsResponse.data || [];
      } catch (err) {
        console.log('Proposals endpoint not available yet');
      }
      
      // Get recommended jobs (limit to 3)
      const recommended = allJobs.slice(0, 3);
      
      // Calculate stats (mock for now)
      setStats({
        activeContracts: Math.floor(Math.random() * 3),
        pendingProposals: myProposals.filter(p => p.status === 'PENDING').length,
        totalEarnings: 0, // Will come from contracts
        rating: 4.5, // Will come from user profile
      });
      
      setRecommendedJobs(recommended);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', p: 4 }}>
          <CircularProgress />
          <Typography>Loading dashboard...</Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4, alignItems: 'center' }}>
        <Typography variant="h4">Freelancer Dashboard</Typography>
        <Button 
          variant="contained" 
          onClick={() => navigate('/jobs')}
        >
          Find Jobs
        </Button>
      </Box>
      
      {/* Welcome Banner */}
      <Paper sx={{ p: 3, mb: 4, bgcolor: 'primary.light', color: 'white' }}>
        <Typography variant="h5" gutterBottom>
          Welcome back, {user?.name || 'Freelancer'}!
        </Typography>
        <Typography variant="body1">
          {stats.activeContracts > 0 
            ? `You have ${stats.activeContracts} active contracts. Keep up the great work!`
            : 'Browse available jobs to start earning today.'
          }
        </Typography>
      </Paper>
      
      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Work sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
            <Typography variant="h4">{stats.activeContracts}</Typography>
            <Typography variant="body2" color="textSecondary">
              Active Contracts
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Description sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
            <Typography variant="h4">{stats.pendingProposals}</Typography>
            <Typography variant="body2" color="textSecondary">
              Pending Proposals
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <AttachMoney sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
            <Typography variant="h4">${stats.totalEarnings}</Typography>
            <Typography variant="body2" color="textSecondary">
              Total Earnings
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Star sx={{ fontSize: 40, color: 'warning.main', mb: 1 }} />
            <Typography variant="h4">{stats.rating}</Typography>
            <Typography variant="body2" color="textSecondary">
              Your Rating
            </Typography>
          </Paper>
        </Grid>
      </Grid>
      
      {/* Recommended Jobs */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">Recommended Jobs</Typography>
          <Button onClick={() => navigate('/jobs')}>
            View All Jobs
          </Button>
        </Box>
        
        {recommendedJobs.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No jobs available at the moment
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Check back later for new job postings
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {recommendedJobs.map((job) => (
              <Grid item xs={12} key={job.id}>
                <Card 
                  sx={{ 
                    cursor: 'pointer',
                    '&:hover': { boxShadow: 3 }
                  }}
                  onClick={() => navigate(`/jobs/${job.id}`)}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Typography variant="h6">{job.title}</Typography>
                      <Chip 
                        label={`$${job.budget}`} 
                        color="primary" 
                        size="small"
                      />
                    </Box>
                    
                    <Typography variant="body2" color="textSecondary" noWrap sx={{ mb: 2 }}>
                      {job.description.substring(0, 100)}...
                    </Typography>
                    
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Chip 
                          label={job.type} 
                          size="small"
                          variant="outlined"
                        />
                        <Chip 
                          label={`${job.estimatedDuration || 'N/A'} days`}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                      
                      <Typography variant="caption" color="textSecondary">
                        Posted: {new Date(job.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>
      
      {/* Quick Stats */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <TrendingUp sx={{ mr: 1 }} /> Your Performance
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
              <Box>
                <Typography variant="h4">95%</Typography>
                <Typography variant="caption" color="textSecondary">On-time Delivery</Typography>
              </Box>
              <Box>
                <Typography variant="h4">4.8</Typography>
                <Typography variant="caption" color="textSecondary">Client Rating</Typography>
              </Box>
              <Box>
                <Typography variant="h4">100%</Typography>
                <Typography variant="caption" color="textSecondary">Repeat Clients</Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => navigate('/jobs')}
                >
                  Browse Jobs
                </Button>
              </Grid>
              <Grid item xs={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate('/my-proposals')}
                >
                  My Proposals
                </Button>
              </Grid>
              <Grid item xs={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate('/contracts')}
                >
                  My Contracts
                </Button>
              </Grid>
              <Grid item xs={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate('/profile')}
                >
                  Update Profile
                </Button>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default FreelancerDashboard;