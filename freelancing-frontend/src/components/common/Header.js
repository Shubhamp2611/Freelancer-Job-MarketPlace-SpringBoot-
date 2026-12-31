/* eslint-disable no-unused-vars */
// src/components/common/Header.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Box,
  Avatar,
  Badge,
  InputBase,
  alpha,
  Container,
  Divider,
  ListItemIcon,
  Tooltip,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon as ListItemIconDrawer,
  ListItemText,
  Chip,
  useMediaQuery,
  useTheme,
  Skeleton,
  Collapse,
  Zoom,
  Fade,
  Paper,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Search as SearchIcon,
  Notifications as NotificationsIcon,
  Work as WorkIcon,
  Person as PersonIcon,
  Dashboard as DashboardIcon,
  ExitToApp as ExitToAppIcon,
  Settings as SettingsIcon,
  Help as HelpIcon,
  Add as AddIcon,
  Chat as ChatIcon,
  Home as HomeIcon,
  Description as DescriptionIcon,
  Paid as PaidIcon,
  Business as BusinessIcon,
  Code as CodeIcon,
  Login as LoginIcon,
  HowToReg as HowToRegIcon,
  Brightness4,
  Brightness7,
  Favorite as FavoriteIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Close as CloseIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  NotificationsActive as NotificationsActiveIcon,
  MoreVert as MoreVertIcon,
  Logout as LogoutIcon,
  AccountCircle as AccountCircleIcon,
  BoltRounded,
  ShieldRounded,
  TrendingUpRounded,
} from '@mui/icons-material';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { useTheme as useThemeContext } from '../../contexts/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

// Logo Component
const Logo = () => {
  const theme = useTheme();
  return (
    <Box 
      component={Link} 
      to="/" 
      sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1.5, 
        textDecoration: 'none',
        position: 'relative',
        '&:hover .logo-icon': {
          transform: 'rotate(10deg) scale(1.1)',
        },
      }}
    >
      <Box
        className="logo-icon"
        sx={{
          width: 36,
          height: 36,
          background: 'linear-gradient(135deg, #6EE7B7 0%, #34D399 50%, #818CF8 100%)',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 20px rgba(110,231,183,0.4)',
          position: 'relative',
          transition: 'transform 0.3s ease',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 1,
            background: 'var(--km-cta-bg)',
            borderRadius: '8px',
            opacity: 0.3,
            transition: 'opacity 0.3s ease',
          },
          '&:hover::after': {
            opacity: 0.5,
          }
        }}
      >
        <BoltRounded sx={{ fontSize: 20, color: 'var(--km-accent-contrast)', position: 'relative', zIndex: 1 }} />
      </Box>
      <Typography
        sx={{
          fontFamily: '"Sora", sans-serif',
          fontWeight: 800,
          fontSize: '1.1rem',
          background: 'linear-gradient(135deg, #F1F5F9 30%, #6EE7B7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.02em',
          display: { xs: 'none', sm: 'block' },
        }}
      >
        Kaamly
      </Typography>
      <Typography
        sx={{
          fontFamily: '"Sora", sans-serif',
          fontWeight: 800,
          fontSize: '1.1rem',
          background: 'linear-gradient(135deg, #F1F5F9 30%, #6EE7B7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.02em',
          display: { xs: 'block', sm: 'none' },
        }}
      >
        FH
      </Typography>
    </Box>
  );
};

const Header = () => {
  const theme = useTheme();
  const { toggleTheme, isDarkMode } = useThemeContext();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.down('sm'));
  const searchInputRef = useRef(null);

  const auth = useSelector((state) => state.auth);
  const user = auth?.user;
  const isAuthenticated = !!(user && auth?.token);

  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationAnchor, setNotificationAnchor] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [messagesCount] = useState(0);

  // Get initials from user name
  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Get role-based color
  const getRoleColor = (role) => {
    const colors = {
      ADMIN: '#F87171',
      CLIENT: '#6EE7B7',
      FREELANCER: '#818CF8'
    };
    return colors[role] || 'var(--km-subtle)';
  };

  // Get role icon
  const getRoleIcon = (role) => {
    switch (role) {
      case 'ADMIN':
        return <DashboardIcon fontSize="small" />;
      case 'CLIENT':
        return <BusinessIcon fontSize="small" />;
      case 'FREELANCER':
        return <CodeIcon fontSize="small" />;
      default:
        return <PersonIcon fontSize="small" />;
    }
  };

  // Navigation items with role-based access
  const navItems = [
    { 
      label: 'Home', 
      path: '/', 
      icon: <HomeIcon />, 
      roles: ['CLIENT', 'FREELANCER', 'ADMIN'],
      description: 'Go to dashboard'
    },
    { 
      label: 'Find Work', 
      path: '/jobs', 
      icon: <WorkIcon />, 
      roles: ['FREELANCER'],
      description: 'Browse available jobs'
    },
    { 
      label: 'Post Job', 
      path: '/jobs/create', 
      icon: <AddIcon />, 
      roles: ['CLIENT'],
      highlight: true,
      description: 'Create new job posting'
    },
    { 
      label: 'My Proposals', 
      path: '/my-proposals', 
      icon: <DescriptionIcon />, 
      roles: ['FREELANCER'],
      description: 'Track your proposals'
    },
    { 
      label: 'Contracts', 
      path: '/contracts', 
      icon: <ShieldRounded />, 
      roles: ['CLIENT', 'FREELANCER'],
      description: 'Manage active contracts'
    },
    { 
      label: 'Dashboard', 
      path: '/dashboard', 
      icon: <TrendingUpRounded />, 
      roles: ['CLIENT', 'FREELANCER'],
      description: 'View analytics and stats'
    },
    { 
      label: 'Admin', 
      path: '/admin', 
      icon: <DashboardIcon />, 
      roles: ['ADMIN'],
      description: 'Admin controls'
    },
  ];

  // Filter nav items based on user role
  const filteredNavItems = isAuthenticated 
    ? navItems.filter(item => item.roles.includes(user?.role))
    : [];

  // Check if path is active
  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      setLoading(true);
      // Simulated API call - replace with actual API
      // const response = await api.get('/notifications');
      const mockNotifications = [
        { 
          id: 1, 
          title: 'New Proposal', 
          message: 'John sent a proposal for "E-commerce Website"', 
          time: '5m', 
          read: false, 
          type: 'proposal',
          icon: <WorkIcon />,
          color: '#6EE7B7'
        },
        { 
          id: 2, 
          title: 'Contract Ready', 
          message: 'Your contract with Sarah is approved', 
          time: '1h', 
          read: false, 
          type: 'contract',
          icon: <CheckCircleIcon />,
          color: '#818CF8'
        },
        { 
          id: 3, 
          title: 'Payment Sent', 
          message: '$500 received for Project Alpha', 
          time: '2h', 
          read: true, 
          type: 'payment',
          icon: <PaidIcon />,
          color: '#F87171'
        },
        { 
          id: 4, 
          title: 'Profile Verified', 
          message: 'Your profile is now verified', 
          time: '1d', 
          read: true, 
          type: 'info',
          icon: <InfoIcon />,
          color: 'var(--km-subtle)'
        },
      ];
      
      setNotifications(mockNotifications);
      setUnreadCount(mockNotifications.filter(n => !n.read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Initial fetch and polling
  useEffect(() => {
    fetchNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Menu handlers
  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleNotificationOpen = (event) => setNotificationAnchor(event.currentTarget);
  const handleNotificationClose = () => setNotificationAnchor(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  // Logout handler
  const handleLogout = async () => {
    try {
      // Call logout API
      // await api.post('/auth/logout');
      dispatch(logout());
      handleMenuClose();
      setMobileOpen(false);
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Search handler
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/jobs?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
    }
  };

  // Notification click handler
  const handleNotificationClick = async (notification) => {
    try {
      // Mark as read in backend
      // await api.patch(`/notifications/${notification.id}/read`);
      
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      handleNotificationClose();

      // Navigate based on type
      const routes = {
        proposal: '/my-proposals',
        contract: '/contracts',
        payment: '/profile?tab=payments',
        info: '/notifications',
      };
      
      if (routes[notification.type]) {
        navigate(routes[notification.type]);
      }
    } catch (error) {
      console.error('Error handling notification:', error);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      // await api.post('/notifications/mark-all-read');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // Mobile drawer content
  const drawer = (
    <Box sx={{ 
      width: 280, 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      bgcolor: 'var(--km-accent-contrast)',
    }}>
      <Box sx={{ p: 2.5 }}>
        <Logo />
      </Box>
      
      <Divider sx={{ borderColor: 'var(--km-border)' }} />
      
      {isAuthenticated && user && (
        <Box sx={{ 
          p: 2, 
          display: 'flex', 
          gap: 1.5, 
          alignItems: 'center', 
          borderBottom: '1px solid rgba(148,163,184,0.06)' 
        }}>
          <Avatar 
            sx={{ 
              width: 40, 
              height: 40, 
              background: `linear-gradient(135deg, ${getRoleColor(user.role)}, ${getRoleColor(user.role)}80)`, 
              color: 'var(--km-accent-contrast)', 
              fontWeight: 700, 
              fontSize: '0.875rem' 
            }}
          >
            {getInitials(user.name)}
          </Avatar>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--km-text)' }}>
              {user.name}
            </Typography>
            <Typography variant="caption" sx={{ color: '#475569' }}>
              {user.role?.toLowerCase()}
            </Typography>
          </Box>
        </Box>
      )}

      <List sx={{ p: 1, flex: 1 }}>
        {filteredNavItems.map((item) => (
          <ListItem 
            key={item.label} 
            disablePadding 
            sx={{ mb: 0.5 }}
          >
            <ListItemButton
              component={Link}
              to={item.path}
              onClick={handleDrawerToggle}
              selected={isActive(item.path)}
              sx={{
                borderRadius: '10px',
                py: 1.25,
                background: isActive(item.path) ? 'rgba(110,231,183,0.08)' : 'transparent',
                '&:hover': {
                  background: 'rgba(110,231,183,0.06)',
                },
                '&.Mui-selected': {
                  background: 'rgba(110,231,183,0.08)',
                  '&:hover': {
                    background: 'rgba(110,231,183,0.12)',
                  },
                  '& .MuiListItemIcon-root': {
                    color: '#6EE7B7',
                  },
                },
              }}
            >
              <ListItemIconDrawer sx={{ 
                color: isActive(item.path) ? '#6EE7B7' : '#475569', 
                minWidth: 36 
              }}>
                {item.icon}
              </ListItemIconDrawer>
              <ListItemText 
                primary={item.label}
                secondary={item.description}
                primaryTypographyProps={{ 
                  fontSize: '0.875rem', 
                  fontWeight: isActive(item.path) ? 700 : 600,
                  color: isActive(item.path) ? '#6EE7B7' : 'var(--km-subtle)'
                }}
                secondaryTypographyProps={{
                  fontSize: '0.7rem',
                  color: '#475569'
                }}
              />
              {item.badge && (
                <Chip
                  label={item.badge}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    background: 'rgba(110,231,183,0.1)',
                    color: '#6EE7B7',
                    border: '1px solid rgba(110,231,183,0.2)',
                  }}
                />
              )}
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Box sx={{ p: 1, borderTop: '1px solid rgba(148,163,184,0.06)' }}>
        {isAuthenticated ? (
          <>
            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={Link}
                to="/profile"
                onClick={handleDrawerToggle}
                sx={{
                  borderRadius: '10px',
                  py: 1.25,
                  '&:hover': { background: 'rgba(110,231,183,0.06)' },
                }}
              >
                <ListItemIconDrawer sx={{ color: '#475569', minWidth: 36 }}>
                  <PersonIcon />
                </ListItemIconDrawer>
                <ListItemText 
                  primary="Profile" 
                  primaryTypographyProps={{ fontSize: '0.875rem', color: 'var(--km-subtle)' }}
                />
              </ListItemButton>
            </ListItem>
            
            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={Link}
                to="/settings"
                onClick={handleDrawerToggle}
                sx={{
                  borderRadius: '10px',
                  py: 1.25,
                  '&:hover': { background: 'rgba(110,231,183,0.06)' },
                }}
              >
                <ListItemIconDrawer sx={{ color: '#475569', minWidth: 36 }}>
                  <SettingsIcon />
                </ListItemIconDrawer>
                <ListItemText 
                  primary="Settings" 
                  primaryTypographyProps={{ fontSize: '0.875rem', color: 'var(--km-subtle)' }}
                />
              </ListItemButton>
            </ListItem>

            <ListItem disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  toggleTheme();
                  handleDrawerToggle();
                }}
                sx={{
                  borderRadius: '10px',
                  py: 1.25,
                  '&:hover': { background: 'rgba(110,231,183,0.06)' },
                }}
              >
                <ListItemIconDrawer sx={{ color: '#475569', minWidth: 36 }}>
                  {isDarkMode ? <Brightness7 /> : <Brightness4 />}
                </ListItemIconDrawer>
                <ListItemText 
                  primary={isDarkMode ? 'Light Mode' : 'Dark Mode'} 
                  primaryTypographyProps={{ fontSize: '0.875rem', color: 'var(--km-subtle)' }}
                />
              </ListItemButton>
            </ListItem>

            <ListItem disablePadding>
              <ListItemButton
                onClick={handleLogout}
                sx={{
                  borderRadius: '10px',
                  py: 1.25,
                  '&:hover': { background: 'rgba(248,113,113,0.06)' },
                }}
              >
                <ListItemIconDrawer sx={{ color: '#F87171', minWidth: 36 }}>
                  <LogoutIcon />
                </ListItemIconDrawer>
                <ListItemText 
                  primary="Sign Out" 
                  primaryTypographyProps={{ color: '#F87171', fontWeight: 600, fontSize: '0.875rem' }}
                />
              </ListItemButton>
            </ListItem>
          </>
        ) : (
          <>
            <Button 
              fullWidth 
              component={Link} 
              to="/login" 
              sx={{ 
                mb: 1, 
                color: 'var(--km-subtle)',
                '&:hover': { color: 'var(--km-text)' }
              }}
            >
              Sign In
            </Button>
            <Button 
              fullWidth 
              variant="contained" 
              component={Link} 
              to="/register"
              sx={{
                background: 'var(--km-cta-bg)',
                color: 'var(--km-accent-contrast)',
                fontWeight: 600,
                '&:hover': {
                  background: 'linear-gradient(135deg, #818CF8, #6EE7B7)',
                }
              }}
            >
              Get Started
            </Button>
          </>
        )}
      </Box>
    </Box>
  );

  return (
    <>
      {/* Google Fonts Import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
      `}</style>

      <AppBar 
        position="sticky" 
        elevation={0}
        sx={{
          background: isDarkMode 
            ? 'rgba(10,10,15,0.95)' 
            : 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid rgba(148,163,184,0.1)',
        }}
      >
        <Container maxWidth="xl">
          <Toolbar sx={{ 
            px: { xs: 0 }, 
            gap: 2, 
            minHeight: '64px !important',
          }}>
            {/* Mobile Menu Button */}
            {isMobile && (
              <Zoom in={true}>
                <IconButton 
                  onClick={handleDrawerToggle}
                  sx={{ 
                    color: 'var(--km-subtle)',
                    '&:hover': { color: '#6EE7B7' }
                  }}
                >
                  <MenuIcon />
                </IconButton>
              </Zoom>
            )}

            {/* Logo */}
            <Logo />

            {/* Search Bar - Desktop */}
            {!isMobile && (
              <Fade in={true}>
                <Box 
                  component="form" 
                  onSubmit={handleSearch} 
                  sx={{ 
                    flex: 1, 
                    maxWidth: 420, 
                    mx: 2,
                  }}
                >
                  <Paper
                    elevation={searchFocused ? 4 : 0}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      background: 'var(--km-border)',
                      border: searchFocused 
                        ? '1px solid rgba(110,231,183,0.3)' 
                        : '1px solid rgba(148,163,184,0.1)',
                      borderRadius: '12px',
                      px: 2,
                      py: 0.75,
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        background: 'var(--km-border)',
                        border: '1px solid rgba(110,231,183,0.2)',
                      },
                    }}
                  >
                    <SearchIcon sx={{ 
                      color: searchFocused ? '#6EE7B7' : '#475569', 
                      fontSize: 18, 
                      mr: 1,
                      transition: 'color 0.2s ease',
                    }} />
                    <InputBase
                      inputRef={searchInputRef}
                      placeholder="Search jobs, skills, freelancers..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setSearchFocused(false)}
                      sx={{ 
                        flex: 1, 
                        fontSize: '0.875rem', 
                        color: isDarkMode ? 'var(--km-text)' : '#1E293B',
                        '& input::placeholder': {
                          color: '#475569',
                          opacity: 1,
                        },
                      }}
                    />
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: '#475569', 
                        background: 'rgba(148,163,184,0.1)', 
                        px: 1, 
                        py: 0.25, 
                        borderRadius: '4px',
                        fontFamily: 'monospace',
                      }}
                    >
                      ⌘K
                    </Typography>
                  </Paper>
                </Box>
              </Fade>
            )}

            {/* Desktop Navigation */}
            {isAuthenticated && !isMobile && (
              <Box sx={{ 
                display: 'flex', 
                gap: 0.5, 
                flex: 1,
                alignItems: 'center',
              }}>
                {filteredNavItems.map((item, index) => (
                  <Fade in={true} style={{ transitionDelay: `${index * 50}ms` }} key={item.label}>
                    <Box sx={{ position: 'relative' }}>
                      <Button
                        component={Link}
                        to={item.path}
                        size="small"
                        sx={{
                          px: 2,
                          py: 1,
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: isActive(item.path) ? '#6EE7B7' : 'var(--km-subtle)',
                          background: item.highlight
                            ? 'linear-gradient(135deg, rgba(110,231,183,0.15), rgba(129,140,248,0.1))'
                            : isActive(item.path) ? 'rgba(110,231,183,0.08)' : 'transparent',
                          border: item.highlight ? '1px solid rgba(110,231,183,0.2)' : 'none',
                          position: 'relative',
                          overflow: 'hidden',
                          '&::before': item.highlight ? {
                            content: '""',
                            position: 'absolute',
                            top: 0,
                            left: '-100%',
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(90deg, transparent, rgba(110,231,183,0.2), transparent)',
                            transition: 'left 0.5s ease',
                          } : {},
                          '&:hover': {
                            color: '#6EE7B7',
                            background: 'rgba(110,231,183,0.08)',
                            '&::before': {
                              left: '100%',
                            },
                          },
                        }}
                      >
                        {item.label}
                        {item.badge && (
                          <Chip
                            label={item.badge}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '0.6rem',
                              fontWeight: 700,
                              ml: 1,
                              background: 'rgba(110,231,183,0.1)',
                              color: '#6EE7B7',
                              border: '1px solid rgba(110,231,183,0.2)',
                            }}
                          />
                        )}
                      </Button>
                    </Box>
                  </Fade>
                ))}
              </Box>
            )}

            {/* Right Section */}
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: { xs: 0.5, sm: 1 },
              ml: 'auto',
            }}>
              {/* Theme Toggle */}
              {!isMobile && (
                <Tooltip title={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`} arrow>
                  <IconButton
                    onClick={toggleTheme}
                    sx={{
                      color: 'var(--km-subtle)',
                      transition: 'transform 0.3s ease',
                      '&:hover': {
                        color: '#6EE7B7',
                        transform: 'rotate(180deg)',
                        background: 'rgba(110,231,183,0.08)',
                      },
                    }}
                  >
                    {isDarkMode ? <Brightness7 fontSize="small" /> : <Brightness4 fontSize="small" />}
                  </IconButton>
                </Tooltip>
              )}

              {isAuthenticated ? (
                <>
                  {/* Messages */}
                  <Tooltip title="Messages" arrow>
                    <IconButton
                      onClick={() => navigate('/messages')}
                      sx={{
                        color: 'var(--km-subtle)',
                        '&:hover': { color: '#6EE7B7', background: 'rgba(110,231,183,0.08)' },
                      }}
                    >
                      <Badge
                        badgeContent={messagesCount}
                        sx={{
                          '& .MuiBadge-badge': {
                            background: '#818CF8',
                            color: 'var(--km-accent-contrast)',
                            fontSize: '0.6rem',
                            fontWeight: 700,
                          },
                        }}
                      >
                        <ChatIcon fontSize="small" />
                      </Badge>
                    </IconButton>
                  </Tooltip>

                  {/* Notifications */}
                  <Tooltip title="Notifications" arrow>
                    <IconButton
                      onClick={handleNotificationOpen}
                      sx={{
                        color: 'var(--km-subtle)',
                        '&:hover': { color: '#6EE7B7', background: 'rgba(110,231,183,0.08)' },
                      }}
                    >
                      <Badge
                        badgeContent={unreadCount}
                        sx={{
                          '& .MuiBadge-badge': {
                            background: '#F87171',
                            color: 'var(--km-accent-contrast)',
                            fontSize: '0.6rem',
                            fontWeight: 700,
                            animation: unreadCount > 0 ? 'pulse 2s infinite' : 'none',
                          },
                        }}
                      >
                        <NotificationsIcon fontSize="small" />
                      </Badge>
                    </IconButton>
                  </Tooltip>

                  {/* Role Chip */}
                  {!isMobile && user?.role && (
                    <Chip
                      label={user.role.toLowerCase()}
                      size="small"
                      icon={getRoleIcon(user.role)}
                      sx={{
                        height: 28,
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        background: `${getRoleColor(user.role)}18`,
                        color: getRoleColor(user.role),
                        border: `1px solid ${getRoleColor(user.role)}30`,
                        '& .MuiChip-icon': {
                          color: getRoleColor(user.role),
                          fontSize: '0.9rem',
                        },
                      }}
                    />
                  )}

                  {/* User Menu */}
                  <Tooltip title="Account" arrow>
                    <IconButton
                      onClick={handleMenuOpen}
                      sx={{
                        p: 0.5,
                        transition: 'transform 0.2s ease',
                        '&:hover': {
                          transform: 'scale(1.05)',
                        },
                      }}
                    >
                      <Avatar
                        sx={{
                          width: { xs: 32, sm: 34 },
                          height: { xs: 32, sm: 34 },
                          fontSize: { xs: '0.7rem', sm: '0.75rem' },
                          fontWeight: 700,
                          background: `linear-gradient(135deg, ${getRoleColor(user?.role)}, ${getRoleColor(user?.role)}80)`,
                          color: 'var(--km-accent-contrast)',
                          border: '2px solid rgba(110,231,183,0.2)',
                          transition: 'border-color 0.3s ease',
                          '&:hover': {
                            borderColor: '#6EE7B7',
                          },
                        }}
                      >
                        {getInitials(user?.name)}
                      </Avatar>
                    </IconButton>
                  </Tooltip>

                  {/* User Menu Dropdown */}
                  <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleMenuClose}
                    TransitionComponent={Fade}
                    PaperProps={{
                      sx: {
                        width: 260,
                        mt: 1.5,
                        background: isDarkMode ? 'var(--km-paper)' : '#FFFFFF',
                        border: '1px solid rgba(148,163,184,0.08)',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
                        borderRadius: '14px',
                        overflow: 'visible',
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          top: -8,
                          right: 14,
                          width: 16,
                          height: 16,
                          bgcolor: isDarkMode ? 'var(--km-paper)' : '#FFFFFF',
                          transform: 'rotate(45deg)',
                          borderTop: '1px solid rgba(148,163,184,0.08)',
                          borderLeft: '1px solid rgba(148,163,184,0.08)',
                        },
                      }
                    }}
                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                  >
                    <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDarkMode ? 'var(--km-text)' : 'var(--km-bg)' }}>
                        {user?.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#475569', display: 'block', mt: 0.5 }}>
                        {user?.email}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip
                          label={user?.role?.toLowerCase()}
                          size="small"
                          sx={{
                            height: 22,
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            background: `${getRoleColor(user?.role)}18`,
                            color: getRoleColor(user?.role),
                            border: `1px solid ${getRoleColor(user?.role)}30`,
                          }}
                        />
                      </Box>
                    </Box>

                    {[
                      { label: 'Profile', icon: <PersonIcon fontSize="small" />, path: '/profile' },
                      { label: 'My Earnings', icon: <PaidIcon fontSize="small" />, path: '/profile?tab=payments', roles: ['FREELANCER'] },
                      { label: 'Settings', icon: <SettingsIcon fontSize="small" />, path: '/settings' },
                      { label: 'Help', icon: <HelpIcon fontSize="small" />, path: '/help' },
                    ].map((item) => {
                      if (item.roles && !item.roles.includes(user?.role)) return null;
                      return (
                        <MenuItem 
                          key={item.label} 
                          onClick={() => { handleMenuClose(); navigate(item.path); }}
                          sx={{ 
                            py: 1.25, 
                            px: 2,
                            '&:hover': { background: 'rgba(110,231,183,0.06)' },
                          }}
                        >
                          <ListItemIcon sx={{ color: 'var(--km-subtle)', minWidth: 36 }}>
                            {item.icon}
                          </ListItemIcon>
                          <Typography variant="body2" sx={{ color: isDarkMode ? 'var(--km-text)' : 'var(--km-bg)' }}>
                            {item.label}
                          </Typography>
                        </MenuItem>
                      );
                    })}

                    <Divider sx={{ borderColor: 'var(--km-border)', my: 0.5 }} />

                    <MenuItem 
                      onClick={handleLogout}
                      sx={{ 
                        py: 1.25, 
                        px: 2,
                        '&:hover': { background: 'rgba(248,113,113,0.06)' },
                      }}
                    >
                      <ListItemIcon sx={{ color: '#F87171', minWidth: 36 }}>
                        <LogoutIcon fontSize="small" />
                      </ListItemIcon>
                      <Typography variant="body2" sx={{ color: '#F87171', fontWeight: 600 }}>
                        Sign Out
                      </Typography>
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <>
                  <Button 
                    component={Link} 
                    to="/login" 
                    sx={{ 
                      color: 'var(--km-subtle)', 
                      fontSize: '0.875rem',
                      display: { xs: 'none', sm: 'flex' },
                      '&:hover': { color: 'var(--km-text)' }
                    }}
                  >
                    Sign In
                  </Button>
                  <Button 
                    component={Link} 
                    to="/register" 
                    variant="contained" 
                    size="small"
                    sx={{ 
                      fontSize: '0.875rem', 
                      px: 2.5,
                      background: 'var(--km-cta-bg)',
                      color: 'var(--km-accent-contrast)',
                      fontWeight: 600,
                      display: { xs: 'none', sm: 'flex' },
                      '&:hover': {
                        background: 'linear-gradient(135deg, #818CF8, #6EE7B7)',
                      }
                    }}
                  >
                    Get Started
                  </Button>

                  {/* Mobile Auth Buttons */}
                  <IconButton
                    component={Link}
                    to="/login"
                    sx={{ display: { sm: 'none' }, color: 'var(--km-subtle)' }}
                  >
                    <LoginIcon />
                  </IconButton>
                  <IconButton
                    component={Link}
                    to="/register"
                    sx={{ display: { sm: 'none' }, color: '#6EE7B7' }}
                  >
                    <HowToRegIcon />
                  </IconButton>
                </>
              )}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Notifications Dropdown */}
      <Menu
        anchorEl={notificationAnchor}
        open={Boolean(notificationAnchor)}
        onClose={handleNotificationClose}
        TransitionComponent={Fade}
        PaperProps={{
          sx: {
            width: 360,
            maxHeight: 480,
            mt: 1.5,
            background: isDarkMode ? 'var(--km-paper)' : '#FFFFFF',
            border: '1px solid rgba(148,163,184,0.08)',
            borderRadius: '14px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
            overflow: 'visible',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: -8,
              right: 58,
              width: 16,
              height: 16,
              bgcolor: isDarkMode ? 'var(--km-paper)' : '#FFFFFF',
              transform: 'rotate(45deg)',
              borderTop: '1px solid rgba(148,163,184,0.08)',
              borderLeft: '1px solid rgba(148,163,184,0.08)',
            },
          }
        }}
      >
        <Box sx={{ 
          p: 2, 
          borderBottom: '1px solid rgba(148,163,184,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <NotificationsActiveIcon sx={{ color: '#6EE7B7', fontSize: 20 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isDarkMode ? 'var(--km-text)' : 'var(--km-bg)' }}>
              Notifications
            </Typography>
            {unreadCount > 0 && (
              <Chip
                label={unreadCount}
                size="small"
                sx={{
                  height: 20,
                  minWidth: 20,
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  background: '#F87171',
                  color: 'var(--km-accent-contrast)',
                }}
              />
            )}
          </Box>
          {unreadCount > 0 && (
            <Button
              size="small"
              onClick={markAllAsRead}
              sx={{
                fontSize: '0.7rem',
                color: '#6EE7B7',
                fontWeight: 600,
                textTransform: 'none',
                '&:hover': { background: 'rgba(110,231,183,0.08)' },
              }}
            >
              Mark all read
            </Button>
          )}
        </Box>

        {loading ? (
          <Box sx={{ p: 2 }}>
            <Skeleton variant="text" width="60%" height={24} sx={{ bgcolor: 'rgba(148,163,184,0.1)' }} />
            <Skeleton variant="text" width="80%" height={20} sx={{ mt: 1, bgcolor: 'rgba(148,163,184,0.1)' }} />
            <Skeleton variant="text" width="40%" height={20} sx={{ mt: 1, bgcolor: 'rgba(148,163,184,0.1)' }} />
          </Box>
        ) : notifications.length > 0 ? (
          <Box>
            {notifications.map((notification) => (
              <MenuItem
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                sx={{
                  py: 1.5,
                  px: 2,
                  gap: 1.5,
                  alignItems: 'flex-start',
                  borderLeft: !notification.read ? '3px solid #6EE7B7' : '3px solid transparent',
                  background: !notification.read ? 'rgba(110,231,183,0.02)' : 'transparent',
                  '&:hover': {
                    background: 'rgba(110,231,183,0.06)',
                  },
                }}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: `${notification.color}18`,
                    color: notification.color,
                  }}
                >
                  {notification.icon}
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: notification.read ? 400 : 700,
                        color: isDarkMode ? 'var(--km-text)' : 'var(--km-bg)',
                      }}
                    >
                      {notification.title}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#475569', ml: 1, whiteSpace: 'nowrap' }}>
                      {notification.time}
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ color: 'var(--km-subtle)', display: 'block', mt: 0.25 }}>
                    {notification.message}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
          </Box>
        ) : (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <NotificationsIcon sx={{ color: '#475569', fontSize: 40, mb: 1 }} />
            <Typography variant="body2" sx={{ color: 'var(--km-subtle)' }}>
              No notifications
            </Typography>
          </Box>
        )}

        <Divider sx={{ borderColor: 'var(--km-border)' }} />
        
        <MenuItem
          component={Link}
          to="/notifications"
          onClick={handleNotificationClose}
          sx={{
            py: 1.5,
            justifyContent: 'center',
            '&:hover': { background: 'rgba(110,231,183,0.06)' },
          }}
        >
          <Typography variant="body2" sx={{ color: '#6EE7B7', fontWeight: 600 }}>
            View all notifications
          </Typography>
        </MenuItem>
      </Menu>

      {/* Mobile Drawer */}
      <Drawer
        open={mobileOpen}
        onClose={handleDrawerToggle}
        PaperProps={{
          sx: {
            width: 280,
            background: isDarkMode ? 'var(--km-bg)' : '#FFFFFF',
            borderRight: '1px solid rgba(148,163,184,0.06)',
          }
        }}
      >
        {drawer}
      </Drawer>
    </>
  );
};

export default Header;