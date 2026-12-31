/* eslint-disable no-unused-vars */
// src/pages/HelpPage.js
import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  TextField,
  InputAdornment,
  Button,
  Paper,
} from '@mui/material';
import {
  ExpandMore,
  Search,
  HelpOutline,
  BoltRounded,
  Email,
  Phone,
  Chat,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';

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

// FAQ data (merged from both versions)
const faqs = [
  {
    category: 'Getting Started',
    questions: [
      {
        q: 'How do I create an account?',
        a: 'Click on the Register button on the login page. Fill in your details and choose your role (Client or Freelancer). Verify your email to activate your account.',
      },
      {
        q: 'What is the difference between Client and Freelancer roles?',
        a: 'Clients post jobs and hire freelancers to complete them. Freelancers browse available jobs and submit proposals to work on them.',
      },
      {
        q: 'How do I reset my password?',
        a: 'Click on "Forgot Password" on the login page. Enter your email address and follow the instructions sent to your email.',
      },
    ],
  },
  {
    category: 'Job Management',
    questions: [
      {
        q: 'How do I post a job as a client?',
        a: 'Navigate to the Jobs section and click "Post New Job". Fill out the title, description, budget, and required skills. Your job will be visible to freelancers immediately.',
      },
      {
        q: 'Can I edit a job after posting?',
        a: 'Yes, you can edit job details until you accept proposals. Once a proposal is accepted, further edits are limited.',
      },
      {
        q: 'How do I search for jobs as a freelancer?',
        a: 'Go to the Jobs page and use the search and filter options to find relevant jobs. You can filter by category, budget, and skill requirements.',
      },
    ],
  },
  {
    category: 'Proposals & Contracts',
    questions: [
      {
        q: 'How do I submit a proposal?',
        a: 'Find a job you\'re interested in and click "Submit Proposal". Provide your bid amount, timeline, and a cover letter. Freelancers can submit tailored proposals to showcase their skills.',
      },
      {
        q: 'Can I submit multiple proposals for the same job?',
        a: 'Yes, you can submit multiple proposals, but each proposal should be tailored to the job requirements. Quality is better than quantity!',
      },
      {
        q: 'How are contracts managed?',
        a: 'After accepting a proposal, a contract is automatically created. Both parties can track progress, communicate, and manage deliverables through the Contracts section.',
      },
      {
        q: 'How are contracts created?',
        a: 'Once a client accepts your proposal, a contract is automatically created. Both parties review and accept the contract terms before work begins.',
      },
    ],
  },
  {
    category: 'Payments & Escrow',
    questions: [
      {
        q: 'How does the escrow system work?',
        a: 'Payments are held securely in escrow until work is completed. When a contract starts, the client funds the job amount to escrow. The freelancer receives payment after completing milestones and client approval.',
      },
      {
        q: 'What payment methods do you accept?',
        a: 'We accept credit cards, debit cards, and bank transfers. Payments are processed securely through our payment gateway with industry-standard encryption.',
      },
      {
        q: 'What fees does Kaamly charge?',
        a: 'We charge a 5% service fee on successful job completion. This helps us maintain the platform, provide 24/7 support, and ensure secure transactions. There are no hidden fees.',
      },
      {
        q: 'Can I work with freelancers internationally?',
        a: 'Yes! Kaamly connects clients and freelancers from around the world. We handle currency conversion and international payments seamlessly.',
      },
    ],
  },
  {
    category: 'Account & Security',
    questions: [
      {
        q: 'How do I verify my identity?',
        a: 'Go to Settings > Verification. Upload a government-issued ID and wait for our team to verify it. This helps build trust in our community.',
      },
      {
        q: 'Is my personal information safe?',
        a: 'Yes, we use industry-standard encryption and security measures to protect your data. Your information is never shared without your consent.',
      },
      {
        q: 'How do I enable two-factor authentication?',
        a: 'Go to Settings > Security. Enable Two-Factor Authentication and follow the setup instructions for an extra layer of security.',
      },
      {
        q: 'How do I edit my profile?',
        a: 'Navigate to Profile from the menu. Click "Edit Profile" to update your name, bio, skills, location, and contact information.',
      },
    ],
  },
  {
    category: 'Support & Disputes',
    questions: [
      {
        q: 'What if I have a dispute with a freelancer/client?',
        a: 'Contact our support team immediately. We have a dispute resolution process to help mediate and find a fair outcome for both parties. We\'re here to help!',
      },
      {
        q: 'How do I contact support?',
        a: 'You can reach us via email at support@kaamly.in, through the chat widget, or by phone at +1 (888) 123-4567. Our team is available 24/7.',
      },
    ],
  },
];

// Categories for filtering
const categories = ['All', 'Getting Started', 'Job Management', 'Proposals & Contracts', 'Payments & Escrow', 'Account & Security', 'Support & Disputes'];

const HelpPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [expanded, setExpanded] = useState(false);

  // Filter FAQs based on search and category
  const filteredFaqs = faqs
    .filter(category => activeCategory === 'All' || category.category === activeCategory)
    .map(category => ({
      ...category,
      questions: category.questions.filter(
        item =>
          item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.a.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter(category => category.questions.length > 0);

  const handleAccordionChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  return (
    <Box sx={{ 
      background: DARK.bg, 
      minHeight: '100vh', 
      py: 6,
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

      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5 }}
        >
          {/* Hero Section */}
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Box sx={{ 
                width: 80, 
                height: 80, 
                borderRadius: '20px', 
                background: 'rgba(110,231,183,0.1)', 
                border: '1px solid rgba(110,231,183,0.2)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                mx: 'auto', 
                mb: 3 
              }}>
                <HelpOutline sx={{ fontSize: 40, color: '#6EE7B7' }} />
              </Box>
            </motion.div>
            
            <Typography sx={{ 
              fontFamily: '"Sora", sans-serif', 
              fontWeight: 800, 
              fontSize: { xs: '2rem', md: '2.8rem' }, 
              color: DARK.text, 
              letterSpacing: '-0.04em', 
              mb: 1.5,
              background: 'linear-gradient(135deg, #F1F5F9 30%, #6EE7B7 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              How can we help?
            </Typography>
            <Typography sx={{ color: DARK.muted, fontSize: '1rem', mb: 4 }}>
              Browse FAQs or search for answers below
            </Typography>

            {/* Search Bar */}
            <TextField 
              fullWidth 
              placeholder="Search for answers..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{ 
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: DARK.muted, fontSize: 20 }} />
                  </InputAdornment>
                ) 
              }}
              sx={{ 
                maxWidth: 560, 
                mx: 'auto', 
                display: 'block', 
                '& .MuiOutlinedInput-root': { 
                  background: DARK.paper, 
                  borderRadius: '14px', 
                  '& fieldset': { borderColor: DARK.border }, 
                  '&:hover fieldset': { borderColor: 'rgba(110,231,183,0.3)' }, 
                  '&.Mui-focused fieldset': { borderColor: '#6EE7B7' } 
                }, 
                '& input': { 
                  color: DARK.text, 
                  py: 1.75, 
                  fontSize: '0.95rem',
                  '&::placeholder': {
                    color: DARK.muted,
                    opacity: 1,
                  }
                } 
              }} 
            />
          </Box>

          {/* Categories */}
          <Box sx={{ 
            display: 'flex', 
            gap: 1, 
            flexWrap: 'wrap', 
            mb: 4, 
            justifyContent: 'center',
            p: 1,
            background: DARK.surface,
            borderRadius: '12px',
            border: `1px solid ${DARK.border}`,
          }}>
            {categories.map(cat => (
              <Chip 
                key={cat} 
                label={cat} 
                onClick={() => setActiveCategory(cat)} 
                clickable
                sx={{ 
                  fontFamily: '"Sora", sans-serif', 
                  fontWeight: 600, 
                  fontSize: '0.82rem', 
                  background: activeCategory === cat ? 'rgba(110,231,183,0.15)' : 'transparent', 
                  color: activeCategory === cat ? '#6EE7B7' : DARK.subtle, 
                  border: `1px solid ${activeCategory === cat ? 'rgba(110,231,183,0.3)' : 'transparent'}`,
                  '&:hover': { 
                    background: 'rgba(110,231,183,0.1)', 
                    borderColor: 'rgba(110,231,183,0.25)' 
                  },
                  transition: 'all 0.2s ease',
                }} 
              />
            ))}
          </Box>

          {/* FAQs */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((category, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Typography sx={{ 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    color: DARK.text, 
                    fontSize: '1.1rem',
                    mb: 2,
                    mt: idx > 0 ? 4 : 0,
                  }}>
                    {category.category}
                  </Typography>
                  
                  {category.questions.map((item, qIdx) => (
                    <Accordion 
                      key={qIdx}
                      expanded={expanded === `${idx}-${qIdx}`} 
                      onChange={handleAccordionChange(`${idx}-${qIdx}`)}
                      sx={{ 
                        background: DARK.paper, 
                        border: `1px solid ${DARK.border}`, 
                        borderRadius: '12px !important', 
                        mb: 2, 
                        boxShadow: 'none', 
                        '&:before': { display: 'none' }, 
                        '&.Mui-expanded': { 
                          borderColor: 'rgba(110,231,183,0.25)', 
                          boxShadow: '0 4px 20px rgba(110,231,183,0.08)' 
                        },
                        transition: 'all 0.3s ease',
                      }}
                    >
                      <AccordionSummary 
                        expandIcon={<ExpandMore sx={{ color: DARK.subtle }} />}
                        sx={{ 
                          py: 1.5, 
                          '& .MuiAccordionSummary-content': { my: 1 } 
                        }}
                      >
                        <Typography sx={{ 
                          fontFamily: '"Sora", sans-serif', 
                          fontWeight: 600, 
                          color: DARK.text, 
                          fontSize: '0.95rem' 
                        }}>
                          {item.q}
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails sx={{ pt: 0, pb: 2.5 }}>
                        <Typography sx={{ 
                          color: DARK.muted, 
                          fontSize: '0.9rem', 
                          lineHeight: 1.7 
                        }}>
                          {item.a}
                        </Typography>
                      </AccordionDetails>
                    </Accordion>
                  ))}
                </motion.div>
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <Paper 
                  elevation={0}
                  sx={{ 
                    p: 4, 
                    textAlign: 'center',
                    background: DARK.paper,
                    border: `1px solid ${DARK.border}`,
                    borderRadius: '16px',
                  }}
                >
                  <Search sx={{ fontSize: 48, color: DARK.muted, mb: 2 }} />
                  <Typography sx={{ color: DARK.text, fontSize: '1.1rem', mb: 1 }}>
                    No FAQs found
                  </Typography>
                  <Typography sx={{ color: DARK.muted }}>
                    Try a different search term or category
                  </Typography>
                </Paper>
              </motion.div>
            )}
          </Box>

          {/* Contact Support Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Paper 
              elevation={0}
              sx={{ 
                textAlign: 'center', 
                mt: 8, 
                p: 4, 
                borderRadius: '20px', 
                background: DARK.paper, 
                border: `1px solid ${DARK.border}`,
                position: 'relative',
                overflow: 'hidden',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '4px',
                  background: 'linear-gradient(90deg, #6EE7B7, #818CF8, #6EE7B7)',
                }
              }}
            >
              <Typography sx={{ 
                fontFamily: '"Sora", sans-serif', 
                fontWeight: 700, 
                color: DARK.text, 
                fontSize: '1.4rem', 
                mb: 1 
              }}>
                Still need help?
              </Typography>
              <Typography sx={{ color: DARK.muted, mb: 3, fontSize: '0.95rem' }}>
                Our support team is available 24/7 to assist you. Reach out anytime!
              </Typography>
              
              <Box sx={{ 
                display: 'flex', 
                gap: 2, 
                justifyContent: 'center', 
                flexWrap: 'wrap',
                mb: 3 
              }}>
                <Button 
                  variant="contained" 
                  startIcon={<Email />}
                  href="mailto:support@kaamly.in"
                  sx={{ 
                    py: 1.5, 
                    px: 3, 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '12px', 
                    background: 'linear-gradient(135deg, #6EE7B7, #34D399)', 
                    color: '#0A0A0F', 
                    textTransform: 'none',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #34D399, #6EE7B7)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 4px 20px rgba(110,231,183,0.3)',
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  Email Support
                </Button>
                
                <Button 
                  variant="outlined" 
                  startIcon={<Chat />}
                  sx={{ 
                    py: 1.5, 
                    px: 3, 
                    fontFamily: '"Sora", sans-serif', 
                    fontWeight: 700, 
                    borderRadius: '12px',
                    borderColor: 'rgba(110,231,183,0.3)',
                    color: '#6EE7B7',
                    textTransform: 'none',
                    '&:hover': {
                      borderColor: '#6EE7B7',
                      background: 'rgba(110,231,183,0.08)',
                    }
                  }}
                >
                  Live Chat
                </Button>
              </Box>
              
              <Typography sx={{ color: DARK.muted, fontSize: '0.85rem' }}>
                Or call us at <strong style={{ color: '#6EE7B7' }}>+1 (888) 123-4567</strong>
              </Typography>
            </Paper>
          </motion.div>
        </motion.div>
      </Container>
    </Box>
  );
};

export default HelpPage;