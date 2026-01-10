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
import { Add, Work, Description, AttachMoney, People } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { jobAPI } from '../api/jobAPI';

const ClientDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeJobs: 0,
    totalJobs: 0,
    pendingProposals: 0,
    activeContracts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentJobs, setRecentJobs] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch client's jobs
      const response = await jobAPI.getJobs('my-jobs');
      const jobs = response.data || [];
      
      // For now, use mock stats until we have proposal/contract endpoints
      const activeJobs = jobs.filter(job => job.status === 'OPEN').length;
      
      setStats({
        activeJobs,
        totalJobs: jobs.length,
        pendingProposals: Math.floor(Math.random() * 5), // Mock for now
        activeContracts: Math.floor(Math.random() * 3), // Mock for now
      });
      
      // Get recent jobs
      setRecentJobs(jobs.slice(0, 3));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'OPEN': return 'success';
      case 'IN_PROGRESS': return 'warning';
      case 'COMPLETED': return 'primary';
      default: return 'default';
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
        <Typography variant="h4">Client Dashboard</Typography>
        <Button 
          variant="contained" 
          startIcon={<Add />}
          onClick={() => navigate('/jobs/create')}
        >
          Post New Job
        </Button>
      </Box>
      
      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Work sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
            <Typography variant="h4">{stats.activeJobs}</Typography>
            <Typography variant="body2" color="textSecondary">
              Active Jobs
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Description sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
            <Typography variant="h4">{stats.totalJobs}</Typography>
            <Typography variant="body2" color="textSecondary">
              Total Jobs
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <People sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
            <Typography variant="h4">{stats.pendingProposals}</Typography>
            <Typography variant="body2" color="textSecondary">
              Pending Proposals
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <AttachMoney sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
            <Typography variant="h4">{stats.activeContracts}</Typography>
            <Typography variant="body2" color="textSecondary">
              Active Contracts
            </Typography>
          </Paper>
        </Grid>
      </Grid>
      
      {/* Recent Jobs Section */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">Recent Jobs</Typography>
          <Button onClick={() => navigate('/jobs')}>
            View All Jobs
          </Button>
        </Box>
        
        {recentJobs.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No jobs posted yet
            </Typography>
            <Typography variant="body2" color="textSecondary" paragraph>
              Create your first job posting to get started
            </Typography>
            <Button 
              variant="contained" 
              startIcon={<Add />}
              onClick={() => navigate('/jobs/create')}
            >
              Post Your First Job
            </Button>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {recentJobs.map((job) => (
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
                          label={job.status} 
                          size="small"
                          color={getStatusColor(job.status)}
                        />
                        <Chip 
                          label={job.type} 
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                      
                      <Typography variant="caption" color="textSecondary">
                        Created: {new Date(job.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>
      
      {/* Quick Actions */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/jobs/create')}
            >
              Post New Job
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => navigate('/jobs')}
            >
              Browse Jobs
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => navigate('/contracts')}
            >
              View Contracts
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => navigate('/profile')}
            >
              Edit Profile
            </Button>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default ClientDashboard;