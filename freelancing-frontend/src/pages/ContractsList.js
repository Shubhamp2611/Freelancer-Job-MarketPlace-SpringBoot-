/* eslint-disable no-unused-vars */
// src/pages/ContractsList.js
import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Chip,
  Button,
  Tabs,
  Tab,
  Alert,
  Skeleton,
  Avatar,
  Paper,
  Card,
  CardContent,
} from '@mui/material';
import {
  AttachMoney,
  AccessTime,
  Person,
  CheckCircle,
  HourglassEmpty,
  Description,
  ArrowForward,
  Cancel,
  Pending,
  Work,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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

// Status configuration
const statusConfig = {
  PENDING: { 
    color: '#FCD34D', 
    bg: 'rgba(252,211,77,0.1)',   
    icon: <Pending sx={{ fontSize: 14 }} />,      
    label: 'Pending' 
  },
  ACTIVE: { 
    color: '#6EE7B7', 
    bg: 'rgba(110,231,183,0.1)',  
    icon: <HourglassEmpty sx={{ fontSize: 14 }} />, 
    label: 'Active' 
  },
  IN_PROGRESS: { 
    color: '#818CF8', 
    bg: 'rgba(129,140,248,0.1)',  
    icon: <AccessTime sx={{ fontSize: 14 }} />,    
    label: 'In Progress' 
  },
  COMPLETED: { 
    color: '#34D399', 
    bg: 'rgba(52,211,153,0.1)',   
    icon: <CheckCircle sx={{ fontSize: 14 }} />,   
    label: 'Completed' 
  },
  CANCELLED: { 
    color: '#F87171', 
    bg: 'rgba(248,113,113,0.1)',  
    icon: <Cancel sx={{ fontSize: 14 }} />,        
    label: 'Cancelled' 
  },
};

// Animation variants
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
};

// Contract Card Component
const ContractCard = ({ contract, navigate, userRole }) => {
  const s = statusConfig[contract.status] || statusConfig.PENDING;
  
  // Determine the other party's name based on user role
  const otherPartyName = userRole === 'CLIENT' 
    ? contract.freelancerName 
    : contract.clientName;
  
  const otherPartyInitial = otherPartyName ? otherPartyName[0] : 'U';

  return (
    <motion.div variants={itemVariants} whileHover={{ y: -2 }}>
      <Paper
        elevation={0}
        onClick={() => navigate(`/contracts/${contract.id}`)}
        sx={{ 
          p: 3, 
          borderRadius: '16px', 
          background: DARK.paper, 
          border: `1px solid ${DARK.border}`, 
          cursor: 'pointer', 
          transition: 'all 0.25s ease', 
          '&:hover': { 
            borderColor: `${s.color}30`, 
            boxShadow: `0 8px 32px ${s.bg}` 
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
              mb: 1 
            }}>
              {contract.jobTitle || contract.title || 'Contract'}
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip 
                label={s.label} 
                size="small" 
                icon={React.cloneElement(s.icon, { sx: { fontSize: 12, color: `${s.color} !important` } })}
                sx={{ 
                  background: s.bg, 
                  color: s.color, 
                  fontWeight: 700, 
                  fontSize: '0.7rem', 
                  height: 22 
                }} 
              />
              
              {/* Contract ID Chip */}
              <Chip 
                label={`#${contract.id?.substring(0, 8) || 'N/A'}`} 
                size="small"
                sx={{ 
                  background: DARK.surface, 
                  color: DARK.subtle, 
                  fontWeight: 600, 
                  fontSize: '0.7rem', 
                  height: 22 
                }} 
              />
            </Box>
          </Box>
          
          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              color: '#6EE7B7', 
              fontSize: '1.25rem' 
            }}>
              ${(contract.totalAmount || contract.amount || 0).toLocaleString()}
            </Typography>
            <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
              Total value
            </Typography>
          </Box>
        </Box>

        {/* Contract Details */}
        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mb: 2 }}>
          {/* Other Party */}
          {otherPartyName && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Avatar sx={{ 
                width: 24, 
                height: 24, 
                bgcolor: userRole === 'CLIENT' ? '#6EE7B7' : '#818CF8', 
                fontSize: '0.7rem',
                color: '#0A0A0F',
                fontWeight: 700,
              }}>
                {otherPartyInitial}
              </Avatar>
              <Box>
                <Typography sx={{ color: DARK.subtle, fontSize: '0.7rem', fontWeight: 600 }}>
                  {userRole === 'CLIENT' ? 'Freelancer' : 'Client'}
                </Typography>
                <Typography sx={{ color: DARK.text, fontSize: '0.85rem', fontWeight: 500 }}>
                  {otherPartyName}
                </Typography>
              </Box>
            </Box>
          )}

          {/* Start Date */}
          {contract.startDate && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AccessTime sx={{ fontSize: 14, color: DARK.muted }} />
              <Box>
                <Typography sx={{ color: DARK.subtle, fontSize: '0.7rem', fontWeight: 600 }}>
                  Started
                </Typography>
                <Typography sx={{ color: DARK.text, fontSize: '0.85rem' }}>
                  {new Date(contract.startDate).toLocaleDateString()}
                </Typography>
              </Box>
            </Box>
          )}

          {/* End Date / Due Date */}
          {contract.endDate && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Description sx={{ fontSize: 14, color: DARK.muted }} />
              <Box>
                <Typography sx={{ color: DARK.subtle, fontSize: '0.7rem', fontWeight: 600 }}>
                  Due
                </Typography>
                <Typography sx={{ color: DARK.text, fontSize: '0.85rem' }}>
                  {new Date(contract.endDate).toLocaleDateString()}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>

        {/* Job Description Preview */}
        {contract.jobDescription && (
          <Typography sx={{ 
            color: DARK.muted, 
            fontSize: '0.85rem', 
            mb: 2, 
            display: '-webkit-box', 
            WebkitLineClamp: 2, 
            WebkitBoxOrient: 'vertical', 
            overflow: 'hidden' 
          }}>
            {contract.jobDescription}
          </Typography>
        )}

        {/* Footer */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          pt: 2, 
          borderTop: `1px solid ${DARK.border}` 
        }}>
          <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
            Created: {new Date(contract.createdAt).toLocaleDateString()}
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: s.color }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>
              View Contract
            </Typography>
            <ArrowForward sx={{ fontSize: 14 }} />
          </Box>
        </Box>
      </Paper>
    </motion.div>
  );
};

// Summary Card Component
const SummaryCard = ({ label, value, color }) => (
  <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
    <Paper
      elevation={0}
      sx={{ 
        p: 2.5, 
        borderRadius: '14px', 
        background: DARK.paper, 
        border: `1px solid ${DARK.border}`, 
        textAlign: 'center',
        transition: 'all 0.25s ease',
        '&:hover': {
          borderColor: `${color}40`,
          boxShadow: `0 4px 20px rgba(0,0,0,0.3)`,
        }
      }}
    >
      <Typography sx={{ 
        fontFamily: '"Sora", sans-serif', 
        fontWeight: 800, 
        color, 
        fontSize: '1.8rem' 
      }}>
        {value}
      </Typography>
      <Typography sx={{ 
        color: DARK.muted, 
        fontSize: '0.78rem', 
        fontWeight: 600 
      }}>
        {label}
      </Typography>
    </Paper>
  </motion.div>
);

const ContractsList = () => {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(userData);
    fetchContracts();
  }, []);

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const response = await contractAPI.getMyContracts();
      setContracts(response.data || []);
    } catch (err) {
      setError('Failed to fetch contracts');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  // Filter contracts based on selected tab
  const tabFilters = ['', 'ACTIVE', 'IN_PROGRESS', 'COMPLETED'];
  const filteredContracts = tabValue === 0 
    ? contracts 
    : contracts.filter(c => c.status === tabFilters[tabValue]);

  // Calculate counts for each status
  const tabCounts = {
    all: contracts.length,
    active: contracts.filter(c => c.status === 'ACTIVE').length,
    inProgress: contracts.filter(c => c.status === 'IN_PROGRESS').length,
    completed: contracts.filter(c => c.status === 'COMPLETED').length,
  };

  const userRole = user?.role || 'FREELANCER';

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
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <Box sx={{ mb: 4 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              fontSize: { xs: '1.6rem', md: '2rem' }, 
              color: DARK.text, 
              letterSpacing: '-0.03em', 
              mb: 0.5 
            }}>
              My Contracts
            </Typography>
            <Typography sx={{ color: DARK.muted }}>
              Manage your active and past contracts
            </Typography>
          </Box>

          {/* Summary Cards */}
          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="All Contracts" value={tabCounts.all} color="#94A3B8" />
            </Grid>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="Active" value={tabCounts.active} color="#6EE7B7" />
            </Grid>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="In Progress" value={tabCounts.inProgress} color="#818CF8" />
            </Grid>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="Completed" value={tabCounts.completed} color="#34D399" />
            </Grid>
          </Grid>

          {/* Tabs */}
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
                  borderRadius: 1,
                  height: 3,
                } 
              }}
            >
              <Tab label={`All (${tabCounts.all})`} />
              <Tab label={`Active (${tabCounts.active})`} />
              <Tab label={`In Progress (${tabCounts.inProgress})`} />
              <Tab label={`Completed (${tabCounts.completed})`} />
            </Tabs>
          </Paper>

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
                onClick={fetchContracts} 
                sx={{ ml: 2, color: '#FCA5A5', textDecoration: 'underline' }}
              >
                Retry
              </Button>
            </Alert>
          )}

          {/* Content */}
          {loading ? (
            <Grid container spacing={3}>
              {[1,2,3,4].map(i => (
                <Grid item xs={12} md={6} key={i}>
                  <Skeleton 
                    variant="rectangular" 
                    height={220} 
                    sx={{ 
                      bgcolor: DARK.paper, 
                      borderRadius: '16px',
                      transform: 'none',
                    }} 
                  />
                </Grid>
              ))}
            </Grid>
          ) : filteredContracts.length === 0 ? (
            /* Empty State */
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
                <Description sx={{ fontSize: 32, color: '#6EE7B7' }} />
              </Box>
              
              <Typography sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                color: DARK.text, 
                fontSize: '1.2rem', 
                mb: 1 
              }}>
                No contracts found
              </Typography>
              
              <Typography sx={{ color: DARK.muted, mb: 3 }}>
                {tabValue === 0 
                  ? userRole === 'CLIENT' 
                    ? 'Accept proposals on your jobs to create contracts'
                    : 'Clients will create contracts when they accept your proposals'
                  : `No ${tabFilters[tabValue]?.toLowerCase().replace('_', ' ')} contracts`
                }
              </Typography>
              
              {tabValue === 0 && (
                <Button 
                  variant="contained" 
                  onClick={() => navigate(userRole === 'CLIENT' ? '/jobs' : '/jobs')}
                  sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '10px', 
                    background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                    color: '#fff',
                    textTransform: 'none',
                    px: 4,
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 4px 20px rgba(129,140,248,0.4)',
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  {userRole === 'CLIENT' ? 'View My Jobs' : 'Browse Jobs'}
                </Button>
              )}
            </Paper>
          ) : (
            /* Contract Cards */
            <motion.div 
              initial="hidden" 
              animate="visible" 
              variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            >
              <Grid container spacing={3}>
                {filteredContracts.map(contract => (
                  <Grid item xs={12} md={6} key={contract.id}>
                    <ContractCard 
                      contract={contract} 
                      navigate={navigate} 
                      userRole={userRole}
                    />
                  </Grid>
                ))}
              </Grid>
            </motion.div>
          )}
        </motion.div>
      </Container>
    </Box>
  );
};

export default ContractsList;