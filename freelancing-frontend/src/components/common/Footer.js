/* eslint-disable no-unused-vars */
// src/components/common/Footer.js
import React from 'react';
import {
  Box,
  Container,
  Grid,
  Typography,
  Link as MuiLink,
  IconButton,
  Divider,
  Stack,
  Tooltip,
  Chip,
  alpha,
  useTheme,
} from '@mui/material';
import {
  Facebook,
  Twitter,
  LinkedIn,
  GitHub,
  Instagram,
  Email,
  Phone,
  LocationOn,
  Work,
  School,
  Security,
  BoltRounded,
  Code,
  Verified,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';

// Dark theme constants
const DARK = {
  bg: 'var(--km-bg)',
  paper: 'var(--km-paper)',
  surface: 'var(--km-surface)',
  border: 'var(--km-border)',
  text: 'var(--km-text)',
  muted: 'var(--km-muted)',
  subtle: 'var(--km-subtle)',
};

const Footer = () => {
  const theme = useTheme();
  const currentYear = new Date().getFullYear();
  const isDarkMode = theme.palette.mode === 'dark';

  const footerSections = [
    {
      title: 'Platform',
      links: [
        { text: 'Find Jobs', to: '/jobs' },
        { text: 'Post a Job', to: '/jobs/create' },
        { text: 'Contracts', to: '/contracts' },
        { text: 'My Proposals', to: '/my-proposals' },
        { text: 'Success Stories', to: '/success-stories' },
      ],
    },
    {
      title: 'Account',
      links: [
        { text: 'Profile', to: '/profile' },
        { text: 'Settings', to: '/settings' },
        { text: 'My Earnings', to: '/profile?tab=payments' },
        { text: 'Help Center', to: '/help' },
        { text: 'Sign In', to: '/login' },
      ],
    },
    {
      title: 'Resources',
      links: [
        { text: 'Freelancer Guide', to: '/guide/freelancer' },
        { text: 'Client Guide', to: '/guide/client' },
        { text: 'Community', to: '/community' },
        { text: 'Blog', to: '/blog' },
        { text: 'FAQs', to: '/faqs' },
      ],
    },
    {
      title: 'Company',
      links: [
        { text: 'About Us', to: '/about' },
        { text: 'Contact', to: '/contact' },
        { text: 'Privacy Policy', to: '/privacy' },
        { text: 'Terms of Service', to: '/terms' },
        { text: 'Security', to: '/security' },
      ],
    },
  ];

  const socialLinks = [
    { 
      icon: <Facebook />, 
      url: 'https://facebook.com', 
      label: 'Facebook',
      description: 'Follow us on Facebook',
      color: '#1877F2'
    },
    { 
      icon: <Twitter />, 
      url: 'https://twitter.com', 
      label: 'Twitter',
      description: 'Follow us on Twitter',
      color: '#1DA1F2'
    },
    { 
      icon: <LinkedIn />, 
      url: 'https://linkedin.com', 
      label: 'LinkedIn',
      description: 'Connect on LinkedIn',
      color: '#0A66C2'
    },
    { 
      icon: <GitHub />, 
      url: 'https://github.com/yourusername/freelance-marketplace', 
      label: 'GitHub',
      description: 'View source code',
      color: '#333'
    },
    { 
      icon: <Instagram />, 
      url: 'https://instagram.com', 
      label: 'Instagram',
      description: 'Follow us on Instagram',
      color: '#E4405F'
    },
  ];

  const contactInfo = [
    { 
      icon: <Email />, 
      label: 'Email Support', 
      value: 'support@kaamly.in',
      href: 'mailto:support@kaamly.in'
    },
    { 
      icon: <Phone />, 
      label: 'Phone (US)', 
      value: '+1 (888) 123-4567',
      href: 'tel:+18881234567'
    },
    { 
      icon: <LocationOn />, 
      label: 'HQ Location', 
      value: 'San Francisco, CA'
    },
  ];

  const techStack = [
    { label: 'React', icon: '⚛️' },
    { label: 'Spring Boot', icon: '🍃' },
    { label: 'Material-UI', icon: '🎨' },
    { label: 'MySQL', icon: '🗄️' },
    { label: 'Redux', icon: '🔄' },
    { label: 'JWT', icon: '🔐' },
  ];

  return (
    <>
      {/* Google Fonts Import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      <Box
        component="footer"
        sx={{
          backgroundColor: isDarkMode ? DARK.paper : '#1a1a1a',
          color: 'white',
          pt: 8,
          pb: 4,
          mt: 'auto',
          borderTop: isDarkMode ? `1px solid ${DARK.border}` : 'none',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '1px',
            background: 'linear-gradient(90deg, transparent, #6EE7B7, #818CF8, transparent)',
          },
        }}
      >
        <Container maxWidth="xl">
          <Grid container spacing={4}>
            {/* Brand Section */}
            <Grid item xs={12} md={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{
                  width: 40,
                  height: 40,
                  background: 'linear-gradient(135deg, #6EE7B7 0%, #34D399 50%, #818CF8 100%)',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 20px rgba(110,231,183,0.3)',
                  position: 'relative',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: 1,
                    background: 'linear-gradient(135deg, #6EE7B7, #818CF8)',
                    borderRadius: '10px',
                    opacity: 0.3,
                  }
                }}>
                  <BoltRounded sx={{ fontSize: 22, color: '#0A0A0F', position: 'relative', zIndex: 1 }} />
                </Box>
                <Typography sx={{
                  fontFamily: '"Sora", sans-serif',
                  fontWeight: 800,
                  fontSize: '1.3rem',
                  background: 'linear-gradient(135deg, #F1F5F9 30%, #6EE7B7 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.02em',
                }}>
                  Kaamly
                </Typography>
              </Box>
              
              <Typography 
                variant="body2" 
                sx={{ 
                  color: isDarkMode ? DARK.muted : '#999', 
                  mb: 3, 
                  maxWidth: 300,
                  lineHeight: 1.7,
                  fontSize: '0.9rem',
                }}
              >
                The modern platform connecting top freelancers with ambitious clients. 
                Build, collaborate, and grow your career with us.
              </Typography>
              
              {/* Tech Stack */}
              <Box sx={{ mb: 3 }}>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    fontWeight: 700, 
                    color: isDarkMode ? DARK.subtle : '#999', 
                    display: 'block', 
                    mb: 1,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    fontSize: '0.7rem',
                  }}
                >
                  Built with
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {techStack.map((tech) => (
                    <Chip
                      key={tech.label}
                      label={`${tech.icon} ${tech.label}`}
                      size="small"
                      sx={{
                        height: 24,
                        background: isDarkMode ? DARK.surface : 'rgba(255,255,255,0.1)',
                        color: isDarkMode ? DARK.subtle : '#999',
                        border: `1px solid ${isDarkMode ? DARK.border : 'rgba(255,255,255,0.1)'}`,
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        '&:hover': {
                          borderColor: '#6EE7B7',
                          color: '#6EE7B7',
                        },
                        transition: 'all 0.2s ease',
                      }}
                    />
                  ))}
                </Box>
              </Box>

              {/* Social Links */}
              <Stack direction="row" spacing={1}>
                {socialLinks.map((social) => (
                  <Tooltip key={social.label} title={social.description} arrow>
                    <IconButton
                      component="a"
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        width: 36,
                        height: 36,
                        background: isDarkMode ? DARK.surface : 'rgba(255,255,255,0.1)',
                        border: `1px solid ${isDarkMode ? DARK.border : 'rgba(255,255,255,0.1)'}`,
                        borderRadius: '10px',
                        color: isDarkMode ? DARK.subtle : '#999',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          background: isDarkMode ? 'rgba(110,231,183,0.1)' : social.color,
                          borderColor: '#6EE7B7',
                          color: isDarkMode ? '#6EE7B7' : 'white',
                          transform: 'translateY(-2px)',
                        },
                      }}
                    >
                      {social.icon}
                    </IconButton>
                  </Tooltip>
                ))}
              </Stack>
            </Grid>

            {/* Links Sections */}
            {footerSections.map((section) => (
              <Grid item xs={6} sm={4} md={2} key={section.title}>
                <Typography 
                  variant="subtitle2" 
                  sx={{ 
                    fontFamily: '"Sora", sans-serif',
                    fontWeight: 700, 
                    mb: 2, 
                    color: isDarkMode ? DARK.text : 'white',
                    textTransform: 'uppercase',
                    fontSize: '0.8rem',
                    letterSpacing: '0.06em',
                  }}
                >
                  {section.title}
                </Typography>
                <Stack spacing={1}>
                  {section.links.map((link) => (
                    <MuiLink
                      key={link.text}
                      component={Link}
                      to={link.to}
                      sx={{
                        color: isDarkMode ? DARK.muted : '#999',
                        textDecoration: 'none',
                        fontSize: '0.85rem',
                        transition: 'color 0.2s ease',
                        '&:hover': {
                          color: '#6EE7B7',
                          transform: 'translateX(4px)',
                        },
                        display: 'inline-block',
                      }}
                    >
                      {link.text}
                    </MuiLink>
                  ))}
                </Stack>
              </Grid>
            ))}

            {/* Contact Info */}
            <Grid item xs={12} md={2}>
              <Typography 
                variant="subtitle2" 
                sx={{ 
                  fontFamily: '"Sora", sans-serif',
                  fontWeight: 700, 
                  mb: 2, 
                  color: isDarkMode ? DARK.text : 'white',
                  textTransform: 'uppercase',
                  fontSize: '0.8rem',
                  letterSpacing: '0.06em',
                }}
              >
                Contact
              </Typography>
              <Stack spacing={2}>
                {contactInfo.map((contact, index) => (
                  <Box key={index} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                    <Box sx={{ 
                      color: '#6EE7B7', 
                      display: 'flex',
                      alignItems: 'center',
                      minWidth: 20,
                      mt: 0.5,
                    }}>
                      {contact.icon}
                    </Box>
                    <Box>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          color: isDarkMode ? DARK.muted : '#999', 
                          display: 'block',
                          fontSize: '0.7rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {contact.label}
                      </Typography>
                      {contact.href ? (
                        <MuiLink
                          href={contact.href}
                          sx={{ 
                            color: isDarkMode ? DARK.text : 'white', 
                            textDecoration: 'none',
                            fontSize: '0.85rem',
                            fontWeight: 500,
                            '&:hover': { color: '#6EE7B7' },
                            wordBreak: 'break-word',
                          }}
                        >
                          {contact.value}
                        </MuiLink>
                      ) : (
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            color: isDarkMode ? DARK.text : 'white', 
                            fontSize: '0.85rem',
                            fontWeight: 500,
                          }}
                        >
                          {contact.value}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                ))}
              </Stack>

              {/* Platform Status */}
              <Box 
                sx={{ 
                  mt: 3, 
                  p: 2, 
                  background: isDarkMode ? DARK.surface : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${isDarkMode ? DARK.border : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: '12px',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Verified sx={{ color: '#6EE7B7', fontSize: 16 }} />
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      fontWeight: 700, 
                      color: '#6EE7B7',
                      textTransform: 'uppercase',
                      fontSize: '0.7rem',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Platform Status
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: isDarkMode ? DARK.muted : '#999', display: 'block' }}>
                  ✓ 24/7 Online
                </Typography>
                <Typography variant="caption" sx={{ color: isDarkMode ? DARK.muted : '#999', display: 'block' }}>
                  ✓ Secure & Reliable
                </Typography>
                <Typography variant="caption" sx={{ color: isDarkMode ? DARK.muted : '#999', display: 'block', mt: 1, fontStyle: 'italic' }}>
                  v2.0.0
                </Typography>
              </Box>
            </Grid>
          </Grid>

          <Divider sx={{ borderColor: isDarkMode ? DARK.border : 'rgba(255,255,255,0.1)', my: 4 }} />

          {/* Bottom Bar */}
          <Box sx={{ 
            display: 'flex', 
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: 2,
            textAlign: { xs: 'center', sm: 'left' }
          }}>
            <Box>
              <Typography variant="body2" sx={{ color: isDarkMode ? DARK.muted : '#999', fontSize: '0.85rem' }}>
                © {currentYear} Kaamly. All rights reserved.
              </Typography>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: isDarkMode ? DARK.muted : '#999', 
                  display: 'block', 
                  mt: 0.5,
                  fontSize: '0.75rem',
                }}
              >
                Built with <span style={{ color: '#6EE7B7' }}>React</span> & Material-UI
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
              {['Privacy', 'Terms', 'Cookies', 'Security'].map((item) => (
                <MuiLink
                  key={item}
                  component={Link}
                  to={`/${item.toLowerCase()}`}
                  sx={{ 
                    color: isDarkMode ? DARK.muted : '#999', 
                    textDecoration: 'none', 
                    fontSize: '0.85rem',
                    transition: 'color 0.2s ease',
                    '&:hover': { color: '#6EE7B7' },
                  }}
                >
                  {item}
                </MuiLink>
              ))}
            </Box>
          </Box>
        </Container>
      </Box>
    </>
  );
};

export default Footer;