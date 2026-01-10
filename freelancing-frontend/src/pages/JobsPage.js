import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent,
  Chip,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Search, Add, Work, AccessTime, AttachMoney, Person } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { jobAPI } from '../api/jobAPI';

const JobsPage = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(userData);
    fetchJobs('open');
  }, []);

  const fetchJobs = async (filter) => {
    try {
      setLoading(true);
      let response;
      
      if (filter === 'my-jobs') {
        response = await jobAPI.getJobs('my-jobs');
      } else {
        response = await jobAPI.getJobs(filter);
      }
      
      setJobs(response.data || []);
    } catch (err) {
      setError('Failed to fetch jobs');
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    if (newValue === 0) {
      fetchJobs('open');
    } else if (newValue === 1) {
      fetchJobs('my-jobs');
    }
  };

  const handleSearch = async () => {
    try {
      setLoading(true);
      const response = await jobAPI.searchJobs(searchTerm);
      setJobs(response.data || []);
    } catch (err) {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleJobClick = (jobId) => {
    navigate(`/jobs/${jobId}`);
  };

  if (loading && jobs.length === 0) {
    return (
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', p: 4 }}>
          <CircularProgress />
          <Typography>Loading jobs...</Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3, alignItems: 'center' }}>
        <Typography variant="h4">Find Jobs</Typography>
        {user?.role === 'CLIENT' && (
          <Button 
            variant="contained" 
            startIcon={<Add />}
            onClick={() => navigate('/jobs/create')}
          >
            Post a Job
          </Button>
        )}
      </Box>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField
            fullWidth
            placeholder="Search jobs by title, skills, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
          <Button 
            variant="contained" 
            onClick={handleSearch}
            disabled={loading}
          >
            Search
          </Button>
        </Box>
        
        <Tabs value={tabValue} onChange={handleTabChange} sx={{ mb: 2 }}>
          <Tab label="All Open Jobs" />
          <Tab label="My Jobs" />
        </Tabs>
      </Paper>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {jobs.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary" gutterBottom>
            {tabValue === 0 ? 'No open jobs found' : 'You have not posted any jobs yet'}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {tabValue === 0 
              ? 'Check back later or post a job if you are a client.'
              : 'Click "Post a Job" to create your first job posting.'
            }
          </Typography>
          {tabValue === 1 && user?.role === 'CLIENT' && (
            <Button 
              variant="contained" 
              startIcon={<Add />}
              onClick={() => navigate('/jobs/create')}
              sx={{ mt: 2 }}
            >
              Post Your First Job
            </Button>
          )}
        </Paper>
      ) : (
        <>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {tabValue === 0 ? 'Open Jobs' : 'My Jobs'} ({jobs.length})
          </Typography>
          
          <Grid container spacing={3}>
            {jobs.map((job) => (
              <Grid item xs={12} key={job.id}>
                <Card 
                  sx={{ 
                    cursor: 'pointer',
                    '&:hover': { 
                      boxShadow: 6,
                      transform: 'translateY(-2px)',
                      transition: 'all 0.2s'
                    }
                  }}
                  onClick={() => handleJobClick(job.id)}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          {job.title}
                        </Typography>
                        <Typography variant="body2" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Person fontSize="small" />
                          {job.clientName || 'Unknown Client'}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ textAlign: 'right' }}>
                        <Chip 
                          label={`$${job.budget}`} 
                          color="primary" 
                          icon={<AttachMoney />}
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="caption" display="block" color="textSecondary">
                          {new Date(job.createdAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                    </Box>
                    
                    <Typography variant="body2" color="textSecondary" paragraph>
                      {job.description.substring(0, 200)}...
                    </Typography>
                    
                    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                      <Chip 
                        label={job.type} 
                        size="small" 
                        variant="outlined" 
                        icon={<Work fontSize="small" />}
                      />
                      <Chip 
                        icon={<AccessTime fontSize="small" />}
                        label={`${job.estimatedDuration || 'N/A'} days`} 
                        size="small" 
                        variant="outlined" 
                      />
                      <Chip 
                        label={job.status}
                        size="small"
                        color={
                          job.status === 'OPEN' ? 'success' :
                          job.status === 'IN_PROGRESS' ? 'warning' :
                          job.status === 'COMPLETED' ? 'primary' : 'default'
                        }
                      />
                    </Box>
                    
                    {job.skillsRequired && (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="caption" color="textSecondary">
                          Skills: {job.skillsRequired}
                        </Typography>
                      </Box>
                    )}
                    
                    {job.proposalCount > 0 && tabValue === 1 && (
                      <Alert severity="info" sx={{ mt: 1 }}>
                        {job.proposalCount} proposal{job.proposalCount > 1 ? 's' : ''} received
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Container>
  );
};

export default JobsPage;