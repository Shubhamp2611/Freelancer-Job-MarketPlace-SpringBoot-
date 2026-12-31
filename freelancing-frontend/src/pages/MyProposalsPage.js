/* eslint-disable no-unused-vars */
// src/pages/MyProposalsPage.js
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
  Divider,
} from '@mui/material';
import {
  Description,
  AttachMoney,
  AccessTime,
  ArrowForward,
  CheckCircle,
  Cancel,
  Pending,
  Visibility,
  HourglassEmpty,
  Work,
  Person,
  Email,
  Phone,
  LocationOn,
  Business,
  Code,
  Star,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { proposalAPI } from '../api/proposalAPI';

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

// Status configuration for proposals
const statusConfig = {
  PENDING: { 
    color: '#FCD34D', 
    bg: 'rgba(252,211,77,0.1)',   
    icon: <Pending sx={{ fontSize: 14 }} />,        
    label: 'Pending' 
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
    icon: <Cancel sx={{ fontSize: 14 }} />,         
    label: 'Rejected' 
  },
  UNDER_REVIEW: { 
    color: '#818CF8', 
    bg: 'rgba(129,140,248,0.1)',  
    icon: <Visibility sx={{ fontSize: 14 }} />,     
    label: 'Under Review' 
  },
  WITHDRAWN: { 
    color: '#475569', 
    bg: 'rgba(71,85,105,0.1)',    
    icon: <HourglassEmpty sx={{ fontSize: 14 }} />, 
    label: 'Withdrawn' 
  },
};

// Animation variants
const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
};

// Freelancer Proposal Card (from Claude's design)
const FreelancerProposalCard = ({ proposal, navigate }) => {
  const s = statusConfig[proposal.status] || statusConfig.PENDING;
  
  return (
    <motion.div variants={itemVariants} whileHover={{ y: -2 }}>
      <Paper 
        elevation={0}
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
        onClick={() => navigate(`/jobs/${proposal.jobId}`)}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flex: 1, pr: 2 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 700, 
              color: DARK.text, 
              fontSize: '1rem', 
              mb: 1 
            }}>
              {proposal.jobTitle || 'Job Title'}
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
              {proposal.jobType && (
                <Chip 
                  label={proposal.jobType} 
                  size="small"
                  sx={{ 
                    background: 'rgba(148,163,184,0.1)', 
                    color: DARK.subtle, 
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
              ${(proposal.proposedPrice || proposal.bidAmount || 0).toLocaleString()}
            </Typography>
            <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
              Your bid
            </Typography>
          </Box>
        </Box>

        {proposal.coverLetter && (
          <Typography sx={{ 
            color: DARK.muted, 
            fontSize: '0.85rem', 
            mb: 2, 
            display: '-webkit-box', 
            WebkitLineClamp: 2, 
            WebkitBoxOrient: 'vertical', 
            overflow: 'hidden' 
          }}>
            {proposal.coverLetter}
          </Typography>
        )}

        {/* Client Info (if available) */}
        {proposal.clientName && (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1, 
            mb: 2,
            p: 1.5,
            background: DARK.surface,
            borderRadius: '8px',
          }}>
            <Avatar 
              sx={{ 
                width: 24, 
                height: 24, 
                fontSize: '0.75rem',
                background: 'rgba(110,231,183,0.1)',
                color: '#6EE7B7',
              }}
            >
              {proposal.clientName[0]}
            </Avatar>
            <Typography sx={{ color: DARK.text, fontSize: '0.8rem' }}>
              {proposal.clientName}
            </Typography>
            {proposal.clientRating && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 'auto' }}>
                <Star sx={{ fontSize: 12, color: '#FCD34D' }} />
                <Typography sx={{ color: DARK.subtle, fontSize: '0.7rem' }}>
                  {proposal.clientRating}
                </Typography>
              </Box>
            )}
          </Box>
        )}

        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          pt: 2, 
          borderTop: `1px solid ${DARK.border}` 
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <AccessTime sx={{ fontSize: 14, color: DARK.muted }} />
            <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
              Submitted {proposal.submittedAt ? new Date(proposal.submittedAt).toLocaleDateString() : 'Recently'}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: s.color }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>View Job</Typography>
            <ArrowForward sx={{ fontSize: 14 }} />
          </Box>
        </Box>
      </Paper>
    </motion.div>
  );
};

// Client Proposal Card (receiving proposals from freelancers)
const ClientProposalCard = ({ proposal, navigate }) => {
  const s = statusConfig[proposal.status] || statusConfig.PENDING;
  
  return (
    <motion.div variants={itemVariants} whileHover={{ y: -2 }}>
      <Paper 
        elevation={0}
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
        onClick={() => navigate(`/proposals/${proposal.id}`)}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flex: 1, pr: 2 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 700, 
              color: DARK.text, 
              fontSize: '1rem', 
              mb: 1 
            }}>
              {proposal.jobTitle || 'Job Title'}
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
            </Box>
          </Box>
          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              color: '#6EE7B7', 
              fontSize: '1.25rem' 
            }}>
              ${(proposal.proposedPrice || proposal.bidAmount || 0).toLocaleString()}
            </Typography>
            <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
              Bid amount
            </Typography>
          </Box>
        </Box>

        {/* Freelancer Info */}
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 2, 
          mb: 2,
          p: 1.5,
          background: DARK.surface,
          borderRadius: '8px',
        }}>
          <Avatar 
            sx={{ 
              width: 32, 
              height: 32, 
              fontSize: '0.875rem',
              background: 'rgba(129,140,248,0.1)',
              color: '#818CF8',
            }}
          >
            {proposal.freelancerName?.[0] || 'F'}
          </Avatar>
          <Box>
            <Typography sx={{ color: DARK.text, fontSize: '0.85rem', fontWeight: 600 }}>
              {proposal.freelancerName || 'Freelancer'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {proposal.freelancerRating && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Star sx={{ fontSize: 12, color: '#FCD34D' }} />
                  <Typography sx={{ color: DARK.subtle, fontSize: '0.7rem' }}>
                    {proposal.freelancerRating}
                  </Typography>
                </Box>
              )}
              {proposal.freelancerSkills && (
                <Typography sx={{ color: DARK.muted, fontSize: '0.7rem' }}>
                  {proposal.freelancerSkills.slice(0, 3).join(', ')}
                  {proposal.freelancerSkills.length > 3 && '...'}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>

        {proposal.coverLetter && (
          <Typography sx={{ 
            color: DARK.muted, 
            fontSize: '0.85rem', 
            mb: 2, 
            display: '-webkit-box', 
            WebkitLineClamp: 2, 
            WebkitBoxOrient: 'vertical', 
            overflow: 'hidden' 
          }}>
            {proposal.coverLetter}
          </Typography>
        )}

        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          pt: 2, 
          borderTop: `1px solid ${DARK.border}` 
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <AccessTime sx={{ fontSize: 14, color: DARK.muted }} />
            <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
              Received {proposal.submittedAt ? new Date(proposal.submittedAt).toLocaleDateString() : 'Recently'}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: s.color }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>View Details</Typography>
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
          borderColor: `${color}30`,
          boxShadow: `0 4px 20px ${color}20`,
        } 
      }}
    >
      <Typography sx={{ 
        fontFamily: '"Sora", sans-serif', 
        fontWeight: 800, 
        color, 
        fontSize: '2rem' 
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

// Main Component
const MyProposalsPage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState({ role: 'FREELANCER' });
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);

  // Get user from localStorage (preserved from original)
  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      setUser(storedUser);
    } catch (err) {
      console.error('Failed to parse user:', err);
    }
  }, []);

  // Fetch proposals based on role
  useEffect(() => {
    fetchProposals();
  }, [user.role]);

  const fetchProposals = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Different API endpoints based on role
      let response;
      if (user.role === 'CLIENT') {
        response = await proposalAPI.getReceivedProposals(); // Proposals received from freelancers
      } else {
        response = await proposalAPI.getMyProposals(); // Proposals submitted by freelancer
      }
      
      setProposals(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load proposals');
    } finally {
      setLoading(false);
    }
  };

  // Tab configuration
  const tabFilters = ['', 'PENDING', 'ACCEPTED', 'REJECTED', 'UNDER_REVIEW'];
  const filteredProposals = tabValue === 0 ? proposals : proposals.filter(p => p.status === tabFilters[tabValue]);

  // Counts for summary cards
  const counts = {
    all: proposals.length,
    pending: proposals.filter(p => p.status === 'PENDING').length,
    accepted: proposals.filter(p => p.status === 'ACCEPTED').length,
    rejected: proposals.filter(p => p.status === 'REJECTED').length,
    underReview: proposals.filter(p => p.status === 'UNDER_REVIEW').length,
  };

  const isFreelancer = user.role === 'FREELANCER';
  const isClient = user.role === 'CLIENT';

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
                {isClient ? 'Received Proposals' : 'My Proposals'}
              </Typography>
              <Typography sx={{ color: DARK.muted }}>
                {isClient 
                  ? 'Review proposals from freelancers for your jobs'
                  : 'Track the status of all your submitted proposals'
                }
              </Typography>
            </Box>
            
            <Button 
              variant="contained" 
              onClick={() => navigate(isClient ? '/jobs/create' : '/jobs')}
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
                transition: 'all 0.2s ease',
              }}
            >
              {isClient ? 'Post a Job' : 'Find More Jobs'}
            </Button>
          </Box>

          {/* Summary Cards */}
          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="All" value={counts.all} color={DARK.subtle} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="Pending" value={counts.pending} color="#FCD34D" />
            </Grid>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="Accepted" value={counts.accepted} color="#6EE7B7" />
            </Grid>
            <Grid item xs={6} sm={3}>
              <SummaryCard label="Rejected" value={counts.rejected} color="#F87171" />
            </Grid>
          </Grid>

          {/* Tabs */}
          <Paper 
            elevation={0}
            sx={{ 
              background: DARK.paper, 
              border: `1px solid ${DARK.border}`, 
              borderRadius: '12px', 
              mb: 4,
              p: 1,
            }}
          >
            <Tabs 
              value={tabValue} 
              onChange={(_, v) => setTabValue(v)} 
              variant="scrollable"
              scrollButtons="auto"
              sx={{ 
                '& .MuiTab-root': { 
                  color: DARK.subtle, 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 600, 
                  textTransform: 'none', 
                  fontSize: '0.85rem',
                  minHeight: 48,
                }, 
                '& .Mui-selected': { 
                  color: '#818CF8 !important' 
                }, 
                '& .MuiTabs-indicator': { 
                  background: '#818CF8', 
                  borderRadius: 1,
                  height: 3,
                } 
              }}
            >
              <Tab label={`All (${counts.all})`} />
              <Tab label={`Pending (${counts.pending})`} />
              <Tab label={`Accepted (${counts.accepted})`} />
              <Tab label={`Rejected (${counts.rejected})`} />
              {counts.underReview > 0 && (
                <Tab label={`Under Review (${counts.underReview})`} />
              )}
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
          ) : filteredProposals.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 12 }}>
              <Box sx={{ 
                width: 72, 
                height: 72, 
                borderRadius: '20px', 
                background: 'rgba(129,140,248,0.08)', 
                border: '1px solid rgba(129,140,248,0.15)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                mx: 'auto', 
                mb: 3 
              }}>
                <Description sx={{ fontSize: 32, color: '#818CF8' }} />
              </Box>
              <Typography sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                color: DARK.text, 
                fontSize: '1.1rem', 
                mb: 1 
              }}>
                No proposals here
              </Typography>
              <Typography sx={{ color: DARK.muted, mb: 3 }}>
                {tabValue === 0 
                  ? (isClient 
                      ? "You haven't received any proposals yet" 
                      : "You haven't submitted any proposals yet"
                    )
                  : `No ${tabFilters[tabValue]?.toLowerCase().replace('_', ' ')} proposals`
                }
              </Typography>
              {tabValue === 0 && (
                <Button 
                  variant="contained" 
                  onClick={() => navigate(isClient ? '/jobs/create' : '/jobs')}
                  sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '10px', 
                    background: 'linear-gradient(135deg, #818CF8, #6366F1)', 
                    color: '#fff',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 4px 20px rgba(129,140,248,0.4)',
                    },
                  }}
                >
                  {isClient ? 'Post a Job' : 'Browse Jobs'}
                </Button>
              )}
            </Box>
          ) : (
            <motion.div 
              initial="hidden" 
              animate="visible" 
              variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            >
              <Grid container spacing={3}>
                {filteredProposals.map(proposal => (
                  <Grid item xs={12} md={6} key={proposal.id}>
                    {isClient ? (
                      <ClientProposalCard proposal={proposal} navigate={navigate} />
                    ) : (
                      <FreelancerProposalCard proposal={proposal} navigate={navigate} />
                    )}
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

export default MyProposalsPage;