/* eslint-disable no-unused-vars */
// src/pages/dashboard/AdminDashboard.js
import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Typography,
  Box,
  Chip,
  Avatar,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Skeleton,
  Paper,
} from '@mui/material';
import {
  People,
  Work,
  AttachMoney,
  TrendingUp,
  TrendingDown,
  MoreVert,
  CheckCircle,
  Schedule,
  Flag,
  PersonAdd,
  Shield,
  Security,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

// Dark theme constants (matching the design system)
const DARK = {
  bg: '#0A0A0F',
  paper: '#111118',
  surface: '#16161F',
  border: 'rgba(148,163,184,0.08)',
  text: '#F1F5F9',
  muted: '#475569',
  subtle: '#94A3B8',
};

// Animation variants
const containerVariants = { 
  hidden: { opacity: 0 }, 
  visible: { opacity: 1, transition: { staggerChildren: 0.07 } } 
};

const itemVariants = { 
  hidden: { opacity: 0, y: 20 }, 
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } 
};

// Stat Card Component
const StatCard = ({ icon, value, label, color, trendValue, subtitle }) => (
  <motion.div variants={itemVariants}>
    <Paper
      elevation={0}
      sx={{ 
        p: 3, 
        borderRadius: '16px', 
        background: DARK.paper, 
        border: `1px solid ${DARK.border}`, 
        position: 'relative', 
        overflow: 'hidden', 
        transition: 'all 0.3s ease', 
        '&:hover': { 
          transform: 'translateY(-4px)', 
          borderColor: `${color}40`, 
          boxShadow: `0 20px 40px ${color}18` 
        } 
      }}
    >
      {/* Background gradient */}
      <Box sx={{ 
        position: 'absolute', 
        top: 0, 
        right: 0, 
        width: 120, 
        height: 120, 
        background: `radial-gradient(circle at top right, ${color}12 0%, transparent 70%)` 
      }} />
      
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
        <Box sx={{ 
          width: 42, 
          height: 42, 
          borderRadius: '10px', 
          background: `${color}18`, 
          border: `1px solid ${color}30`, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          color 
        }}>
          {React.cloneElement(icon, { sx: { fontSize: 20 } })}
        </Box>
        
        {trendValue !== undefined && (
          <Chip 
            icon={trendValue > 0 ? <TrendingUp sx={{ fontSize: 13 }} /> : <TrendingDown sx={{ fontSize: 13 }} />}
            label={`${trendValue > 0 ? '+' : ''}${Math.abs(trendValue)}%`} 
            size="small"
            sx={{ 
              background: trendValue > 0 ? 'rgba(110,231,183,0.1)' : 'rgba(248,113,113,0.1)', 
              color: trendValue > 0 ? '#6EE7B7' : '#F87171', 
              fontWeight: 700, 
              fontSize: '0.7rem', 
              '& .MuiChip-icon': { color: 'inherit' } 
            }} 
          />
        )}
      </Box>
      
      <Typography sx={{ 
        fontFamily: '"Sora", sans-serif', 
        fontWeight: 800, 
        fontSize: '2rem', 
        color: DARK.text, 
        letterSpacing: '-0.04em', 
        mb: 0.25 
      }}>
        {value}
      </Typography>
      
      <Typography sx={{ color: DARK.subtle, fontSize: '0.82rem', fontWeight: 600 }}>
        {label}
      </Typography>
      
      {subtitle && (
        <Typography sx={{ color, fontSize: '0.72rem', fontWeight: 600, mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
    </Paper>
  </motion.div>
);

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 1248,
    totalJobs: 456,
    activeContracts: 89,
    totalRevenue: 124500,
    newUsersThisMonth: 156,
    completionRate: 94,
    userSatisfaction: 87,
    paymentSuccessRate: 98,
  });

  useEffect(() => {
    // Simulate loading delay (preserved from original)
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Mock data (preserved from original)
  const [recentUsers] = useState([
    { id: 1, name: 'Sarah Johnson', email: 'sarah@example.com', role: 'FREELANCER', joined: '2 hours ago', status: 'active' },
    { id: 2, name: 'Mike Chen', email: 'mike@example.com', role: 'CLIENT', joined: '5 hours ago', status: 'active' },
    { id: 3, name: 'Emma Wilson', email: 'emma@example.com', role: 'FREELANCER', joined: '1 day ago', status: 'active' },
    { id: 4, name: 'David Brown', email: 'david@example.com', role: 'CLIENT', joined: '2 days ago', status: 'pending' },
    { id: 5, name: 'Alice Cooper', email: 'alice@example.com', role: 'FREELANCER', joined: '3 days ago', status: 'active' },
  ]);

  const [recentJobs] = useState([
    { id: 1, title: 'Full Stack Development', client: 'TechCorp', budget: 5000, proposals: 15, status: 'OPEN' },
    { id: 2, title: 'UI/UX Design Project', client: 'DesignCo', budget: 3200, proposals: 8, status: 'IN_PROGRESS' },
    { id: 3, title: 'Mobile App Development', client: 'AppStart', budget: 8500, proposals: 22, status: 'OPEN' },
    { id: 4, title: 'Content Writing', client: 'MediaGroup', budget: 1200, proposals: 5, status: 'COMPLETED' },
  ]);

  // Role-based colors
  const roleColors = { 
    FREELANCER: '#818CF8', 
    CLIENT: '#6EE7B7', 
    ADMIN: '#F87171' 
  };

  // Job status colors
  const jobStatusColors = { 
    OPEN: '#6EE7B7', 
    IN_PROGRESS: '#818CF8', 
    COMPLETED: '#34D399', 
    CLOSED: '#475569' 
  };

  // Helper functions (preserved from original)
  const getRoleBadge = (role) => {
    const config = {
      FREELANCER: { bg: `${roleColors.FREELANCER}15`, color: roleColors.FREELANCER, label: 'Freelancer' },
      CLIENT: { bg: `${roleColors.CLIENT}15`, color: roleColors.CLIENT, label: 'Client' },
      ADMIN: { bg: `${roleColors.ADMIN}15`, color: roleColors.ADMIN, label: 'Admin' },
    };
    const { bg, color, label } = config[role] || config.FREELANCER;
    return (
      <Chip 
        label={label} 
        size="small" 
        sx={{ 
          bgcolor: bg, 
          color, 
          fontWeight: 700, 
          fontSize: '0.68rem', 
          height: 20 
        }} 
      />
    );
  };

  const getStatusBadge = (status) => {
    const config = {
      OPEN: { bg: 'rgba(110,231,183,0.1)', color: '#6EE7B7', label: 'Open' },
      IN_PROGRESS: { bg: 'rgba(129,140,248,0.1)', color: '#818CF8', label: 'In Progress' },
      COMPLETED: { bg: 'rgba(52,211,153,0.1)', color: '#34D399', label: 'Completed' },
      CLOSED: { bg: 'rgba(71,85,105,0.1)', color: '#475569', label: 'Closed' },
      active: { bg: 'rgba(110,231,183,0.1)', color: '#6EE7B7', label: 'Active' },
      pending: { bg: 'rgba(252,211,77,0.1)', color: '#FCD34D', label: 'Pending' },
    };
    const { bg, color, label } = config[status] || config.OPEN;
    return (
      <Chip 
        label={label} 
        size="small" 
        sx={{ 
          bgcolor: bg, 
          color, 
          fontWeight: 700, 
          fontSize: '0.68rem', 
          height: 20,
          textTransform: 'capitalize',
        }} 
      />
    );
  };

  if (loading) {
    return (
      <Box sx={{ background: DARK.bg, minHeight: '100vh', py: 4 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');`}</style>
        <Container maxWidth="lg">
          {/* Header Skeleton */}
          <Skeleton variant="text" width="30%" height={48} sx={{ bgcolor: DARK.paper, borderRadius: 2, mb: 1 }} />
          <Skeleton variant="text" width="50%" height={24} sx={{ bgcolor: DARK.paper, borderRadius: 2, mb: 4 }} />
          
          {/* Stats Skeleton */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {[1,2,3,4].map(i => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Skeleton variant="rectangular" height={140} sx={{ bgcolor: DARK.paper, borderRadius: '16px' }} />
              </Grid>
            ))}
          </Grid>
          
          {/* Platform Health Skeleton */}
          <Skeleton variant="rectangular" height={120} sx={{ bgcolor: DARK.paper, borderRadius: '20px', mb: 3 }} />
          
          {/* Tables Skeleton */}
          <Grid container spacing={3}>
            <Grid item xs={12} lg={7}>
              <Skeleton variant="rectangular" height={400} sx={{ bgcolor: DARK.paper, borderRadius: '20px' }} />
            </Grid>
            <Grid item xs={12} lg={5}>
              <Skeleton variant="rectangular" height={400} sx={{ bgcolor: DARK.paper, borderRadius: '20px' }} />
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
        background: 'radial-gradient(circle, rgba(248,113,113,0.05) 0%, transparent 70%)', 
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
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 5 }}>
              <Box sx={{ 
                width: 48, 
                height: 48, 
                borderRadius: '14px', 
                background: 'rgba(248,113,113,0.12)', 
                border: '1px solid rgba(248,113,113,0.25)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <Shield sx={{ color: '#F87171', fontSize: 24 }} />
              </Box>
              <Box>
                <Typography sx={{ 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 800, 
                  fontSize: { xs: '1.5rem', md: '2rem' }, 
                  color: DARK.text, 
                  letterSpacing: '-0.03em' 
                }}>
                  Admin Dashboard
                </Typography>
                <Typography sx={{ color: DARK.muted, fontSize: '0.9rem' }}>
                  Monitor and manage your marketplace platform
                </Typography>
              </Box>
            </Box>
          </motion.div>

          {/* Stats Grid */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard 
                icon={<People />} 
                value={stats.totalUsers.toLocaleString()} 
                label="Total Users" 
                color="#6EE7B7" 
                trendValue={12.5} 
                subtitle={`+${stats.newUsersThisMonth} this month`} 
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard 
                icon={<Work />} 
                value={stats.totalJobs} 
                label="Total Jobs" 
                color="#818CF8" 
                trendValue={8.3} 
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard 
                icon={<Schedule />} 
                value={stats.activeContracts} 
                label="Active Contracts" 
                color="#FCD34D" 
                trendValue={-3} 
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard 
                icon={<AttachMoney />} 
                value={`$${stats.totalRevenue.toLocaleString()}`} 
                label="Total Revenue" 
                color="#F87171" 
                trendValue={18} 
              />
            </Grid>
          </Grid>

          {/* Platform Health */}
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
              <Typography sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                color: DARK.text, 
                fontSize: '1.05rem', 
                mb: 3 
              }}>
                Platform Health
              </Typography>
              
              <Grid container spacing={4}>
                {[
                  { label: 'Job Completion Rate', value: stats.completionRate, color: '#6EE7B7' },
                  { label: 'User Satisfaction', value: stats.userSatisfaction, color: '#818CF8' },
                  { label: 'Payment Success Rate', value: stats.paymentSuccessRate, color: '#FCD34D' },
                ].map(({ label, value, color }) => (
                  <Grid item xs={12} sm={4} key={label}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography sx={{ color: DARK.subtle, fontSize: '0.82rem', fontWeight: 600 }}>
                        {label}
                      </Typography>
                      <Typography sx={{ color, fontSize: '0.82rem', fontWeight: 700 }}>
                        {value}%
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={value} 
                      sx={{ 
                        height: 6, 
                        borderRadius: 3, 
                        background: 'rgba(148,163,184,0.08)', 
                        '& .MuiLinearProgress-bar': { 
                          background: `linear-gradient(90deg, ${color}aa, ${color})`, 
                          borderRadius: 3 
                        } 
                      }} 
                    />
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </motion.div>

          <Grid container spacing={3}>
            {/* Recent Users Table */}
            <Grid item xs={12} lg={7}>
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
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Box>
                      <Typography sx={{ 
                        fontFamily: '"Sora", sans-serif', 
                        fontWeight: 700, 
                        color: DARK.text, 
                        fontSize: '1.05rem' 
                      }}>
                        Recent Users
                      </Typography>
                      <Typography sx={{ color: DARK.muted, fontSize: '0.78rem', mt: 0.25 }}>
                        Latest signups on the platform
                      </Typography>
                    </Box>
                    <Chip 
                      icon={<PersonAdd sx={{ fontSize: 14 }} />}
                      label={`${stats.newUsersThisMonth} this month`} 
                      size="small" 
                      sx={{ 
                        background: 'rgba(110,231,183,0.1)', 
                        color: '#6EE7B7', 
                        fontWeight: 600, 
                        fontSize: '0.72rem' 
                      }} 
                    />
                  </Box>

                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          {['User', 'Role', 'Status', 'Joined', ''].map(h => (
                            <TableCell 
                              key={h} 
                              sx={{ 
                                color: DARK.muted, 
                                fontWeight: 700, 
                                fontSize: '0.72rem', 
                                textTransform: 'uppercase', 
                                letterSpacing: '0.06em', 
                                borderBottom: `1px solid ${DARK.border}`, 
                                py: 1.5 
                              }}
                            >
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {recentUsers.map(user => (
                          <TableRow 
                            key={user.id} 
                            sx={{ 
                              '& td': { borderBottom: `1px solid ${DARK.border}` }, 
                              '&:last-child td': { borderBottom: 'none' }, 
                              '&:hover': { background: DARK.surface } 
                            }}
                          >
                            <TableCell sx={{ py: 2 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Avatar sx={{ 
                                  width: 32, 
                                  height: 32, 
                                  fontSize: '0.8rem', 
                                  fontFamily: '"Sora", sans-serif', 
                                  fontWeight: 700, 
                                  background: `linear-gradient(135deg, ${roleColors[user.role]}, ${roleColors[user.role]}99)` 
                                }}>
                                  {user.name[0]}
                                </Avatar>
                                <Box>
                                  <Typography sx={{ color: DARK.text, fontWeight: 600, fontSize: '0.85rem' }}>
                                    {user.name}
                                  </Typography>
                                  <Typography sx={{ color: DARK.muted, fontSize: '0.72rem' }}>
                                    {user.email}
                                  </Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>
                              {getRoleBadge(user.role)}
                            </TableCell>
                            <TableCell>
                              <Chip 
                                label={user.status} 
                                size="small" 
                                sx={{ 
                                  background: user.status === 'active' ? 'rgba(110,231,183,0.1)' : 'rgba(252,211,77,0.1)', 
                                  color: user.status === 'active' ? '#6EE7B7' : '#FCD34D', 
                                  fontWeight: 700, 
                                  fontSize: '0.68rem', 
                                  height: 20, 
                                  textTransform: 'capitalize' 
                                }} 
                              />
                            </TableCell>
                            <TableCell sx={{ color: DARK.muted, fontSize: '0.78rem' }}>
                              {user.joined}
                            </TableCell>
                            <TableCell>
                              <IconButton size="small" sx={{ color: DARK.muted }}>
                                <MoreVert fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </motion.div>
            </Grid>

            {/* Recent Jobs */}
            <Grid item xs={12} lg={5}>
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
                    fontSize: '1.05rem', 
                    mb: 3 
                  }}>
                    Recent Job Posts
                  </Typography>

                  {recentJobs.map(job => (
                    <Box 
                      key={job.id} 
                      sx={{ 
                        p: 2.5, 
                        borderRadius: '12px', 
                        background: DARK.surface, 
                        border: `1px solid ${DARK.border}`, 
                        mb: 2,
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          borderColor: 'rgba(110,231,183,0.3)',
                          transform: 'translateX(4px)',
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography sx={{ 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 700, 
                          color: DARK.text, 
                          fontSize: '0.88rem', 
                          flex: 1, 
                          pr: 1 
                        }}>
                          {job.title}
                        </Typography>
                        <Chip 
                          label={job.status.replace('_', ' ')} 
                          size="small" 
                          sx={{ 
                            background: `${jobStatusColors[job.status]}15`, 
                            color: jobStatusColors[job.status], 
                            fontWeight: 700, 
                            fontSize: '0.65rem', 
                            height: 20, 
                            flexShrink: 0 
                          }} 
                        />
                      </Box>

                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                          <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
                            {job.client}
                          </Typography>
                          <Typography sx={{ color: DARK.muted, fontSize: '0.75rem' }}>
                            {job.proposals} proposals
                          </Typography>
                        </Box>
                        <Typography sx={{ 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 800, 
                          color: '#6EE7B7', 
                          fontSize: '0.95rem' 
                        }}>
                          ${job.budget.toLocaleString()}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Paper>
              </motion.div>
            </Grid>
          </Grid>
        </motion.div>
      </Container>
    </Box>
  );
};

export default AdminDashboard;