// src/components/jobs/JobCard.js
import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  Box,
  Avatar,
} from '@mui/material';
import {
  Work,
  AttachMoney,
  Schedule,
  Person,
  LocationOn,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';

const JobCard = ({ job, showActions = true }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isClient = user.role === 'CLIENT';
  const isFreelancer = user.role === 'FREELANCER';

  const getStatusColor = (status) => {
    switch (status) {
      case 'OPEN':
        return 'success';
      case 'IN_PROGRESS':
        return 'primary';
      case 'COMPLETED':
        return 'default';
      case 'CANCELLED':
        return 'error';
      default:
        return 'default';
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'FIXED_PRICE':
        return 'primary';
      case 'HOURLY':
        return 'secondary';
      case 'PART_TIME':
        return 'info';
      case 'FULL_TIME':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" component="div" noWrap>
            {job.title}
          </Typography>
          <Chip
            label={job.status}
            size="small"
            color={getStatusColor(job.status)}
          />
        </Box>
        
        <Typography
          variant="body2"
          color="text.secondary"
          paragraph
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {job.description}
        </Typography>
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Work fontSize="small" color="action" />
            <Chip
              label={job.type}
              size="small"
              color={getTypeColor(job.type)}
              variant="outlined"
            />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AttachMoney fontSize="small" color="action" />
            <Typography variant="body2" fontWeight="medium">
              Budget: ${job.budget}
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Schedule fontSize="small" color="action" />
            <Typography variant="body2">
              Duration: {job.estimatedDuration} days
            </Typography>
          </Box>
          
          {job.skillsRequired && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Person fontSize="small" color="action" />
              <Typography variant="body2">
                Skills: {job.skillsRequired}
              </Typography>
            </Box>
          )}
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocationOn fontSize="small" color="action" />
            <Typography variant="body2">
              Posted: {new Date(job.createdAt).toLocaleDateString()}
            </Typography>
          </Box>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ width: 32, height: 32 }}>
            {job.clientName?.charAt(0) || 'C'}
          </Avatar>
          <Typography variant="body2">
            {job.clientName}
          </Typography>
        </Box>
      </CardContent>
      
      {showActions && (
        <CardActions>
          <Button
            size="small"
            component={Link}
            to={`/jobs/${job.id}`}
            sx={{ flexGrow: 1 }}
          >
            View Details
          </Button>
          
          {isFreelancer && job.status === 'OPEN' && (
            <Button
              size="small"
              variant="contained"
              component={Link}
              to={`/jobs/${job.id}/apply`}
            >
              Apply Now
            </Button>
          )}
          
          {isClient && job.clientId === user.id && (
            <Button
              size="small"
              color="secondary"
              component={Link}
              to={`/jobs/${job.id}/edit`}
            >
              Edit
            </Button>
          )}
        </CardActions>
      )}
    </Card>
  );
};

export default JobCard;