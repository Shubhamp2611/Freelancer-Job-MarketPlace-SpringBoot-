import React from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';

const MyProposalsPage = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <Container maxWidth="lg">
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h4" gutterBottom>
          {user.role === 'FREELANCER' ? 'My Proposals' : 'Job Proposals'}
        </Typography>
        
        <Typography variant="body1" paragraph>
          {user.role === 'FREELANCER' 
            ? 'View and manage proposals you have submitted to jobs.'
            : 'View proposals submitted to your jobs.'
          }
        </Typography>
        
        <Box sx={{ mt: 3 }}>
          <Button
            variant="contained"
            onClick={() => navigate('/jobs')}
            sx={{ mr: 2 }}
          >
            Browse Jobs
          </Button>
          
          {user.role === 'CLIENT' && (
            <Button
              variant="outlined"
              onClick={() => navigate('/jobs/create')}
            >
              Post New Job
            </Button>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default MyProposalsPage;