// src/theme/index.js
import { createTheme } from '@mui/material/styles';

// Light theme configuration (based on original)
const lightTheme = {
  palette: {
    mode: 'light',
    primary: {
      main: '#14a800', // Upwork green
      light: '#1fbf00',
      dark: '#0f7300',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#818CF8', // Modern purple
      light: '#A5B4FC',
      dark: '#6366F1',
    },
    success: {
      main: '#14a800',
    },
    warning: {
      main: '#FCD34D',
    },
    error: {
      main: '#e34f4f',
    },
    info: {
      main: '#60A5FA',
    },
    background: {
      default: '#f9f9f9',
      paper: '#ffffff',
    },
    surface: {
      main: '#f5f5f5',
      light: '#ffffff',
    },
    text: {
      primary: '#404040',
      secondary: '#666666',
      disabled: '#9ca3af',
    },
    divider: 'rgba(0,0,0,0.08)',
  },
  typography: {
    fontFamily: '"Inter", "Sora", "Plus Jakarta Sans", "Roboto", sans-serif',
    h1: {
      fontWeight: 700,
      fontSize: '2.5rem',
      letterSpacing: '-0.02em',
    },
    h2: {
      fontWeight: 600,
      fontSize: '2rem',
      letterSpacing: '-0.01em',
    },
    h3: {
      fontWeight: 600,
      fontSize: '1.75rem',
    },
    h4: {
      fontWeight: 600,
      fontSize: '1.5rem',
    },
    h5: {
      fontWeight: 600,
      fontSize: '1.25rem',
    },
    h6: {
      fontWeight: 600,
      fontSize: '1rem',
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 16px',
          fontWeight: 600,
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        },
        containedPrimary: {
          background: '#14a800',
          '&:hover': {
            background: '#0f7300',
            transform: 'translateY(-1px)',
            boxShadow: '0 4px 12px rgba(20, 168, 0, 0.3)',
          },
        },
        outlinedPrimary: {
          borderColor: '#14a800',
          color: '#14a800',
          '&:hover': {
            borderColor: '#0f7300',
            background: 'rgba(20, 168, 0, 0.04)',
          },
        },
        containedSecondary: {
          background: 'linear-gradient(135deg, #818CF8 0%, #6366F1 100%)',
          color: '#ffffff',
          '&:hover': {
            background: 'linear-gradient(135deg, #A5B4FC 0%, #818CF8 100%)',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          '&:hover': {
            boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundImage: 'none',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            '& fieldset': { borderColor: 'rgba(0,0,0,0.12)' },
            '&:hover fieldset': { borderColor: '#14a800' },
            '&.Mui-focused fieldset': { borderColor: '#14a800' },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: '#ffffff',
          borderBottom: '1px solid rgba(0,0,0,0.08)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.875rem',
        },
      },
    },
  },
};

// Dark theme configuration (based on Claude's design)
const darkTheme = {
  palette: {
    mode: 'dark',
    primary: {
      main: '#6EE7B7',
      light: '#A7F3D0',
      dark: '#34D399',
      contrastText: '#0A0A0F',
    },
    secondary: {
      main: '#818CF8',
      light: '#A5B4FC',
      dark: '#6366F1',
    },
    success: {
      main: '#6EE7B7',
    },
    warning: {
      main: '#FCD34D',
    },
    error: {
      main: '#F87171',
    },
    info: {
      main: '#60A5FA',
    },
    background: {
      default: '#0A0A0F',
      paper: '#111118',
    },
    surface: {
      main: '#16161F',
      light: '#1E1E2A',
    },
    text: {
      primary: '#F1F5F9',
      secondary: '#94A3B8',
      disabled: '#475569',
    },
    divider: 'rgba(148,163,184,0.08)',
  },
  typography: {
    fontFamily: '"Sora", "Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    h1: { 
      fontWeight: 800, 
      letterSpacing: '-0.04em',
      fontSize: '2.5rem',
    },
    h2: { 
      fontWeight: 700, 
      letterSpacing: '-0.03em',
      fontSize: '2rem',
    },
    h3: { 
      fontWeight: 700, 
      letterSpacing: '-0.02em',
      fontSize: '1.75rem',
    },
    h4: { 
      fontWeight: 600, 
      letterSpacing: '-0.02em',
      fontSize: '1.5rem',
    },
    h5: { 
      fontWeight: 600, 
      letterSpacing: '-0.01em',
      fontSize: '1.25rem',
    },
    h6: { 
      fontWeight: 600,
      fontSize: '1rem',
    },
    button: { 
      textTransform: 'none', 
      fontWeight: 600, 
      letterSpacing: '0.01em',
    },
  },
  shape: { 
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '10px 20px',
          fontWeight: 600,
          fontSize: '0.875rem',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #6EE7B7 0%, #34D399 100%)',
          color: '#0A0A0F',
          boxShadow: '0 0 20px rgba(110, 231, 183, 0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #A7F3D0 0%, #6EE7B7 100%)',
            boxShadow: '0 0 30px rgba(110, 231, 183, 0.5)',
            transform: 'translateY(-1px)',
          },
        },
        outlinedPrimary: {
          borderColor: 'rgba(110, 231, 183, 0.3)',
          color: '#6EE7B7',
          '&:hover': {
            borderColor: '#6EE7B7',
            background: 'rgba(110, 231, 183, 0.08)',
          },
        },
        containedSecondary: {
          background: 'linear-gradient(135deg, #818CF8 0%, #6366F1 100%)',
          color: '#FFFFFF',
          '&:hover': {
            background: 'linear-gradient(135deg, #A5B4FC 0%, #818CF8 100%)',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          background: '#111118',
          border: '1px solid rgba(148,163,184,0.06)',
          backgroundImage: 'none',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          '&:hover': {
            border: '1px solid rgba(110, 231, 183, 0.15)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(110,231,183,0.08)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          background: '#111118',
          border: '1px solid rgba(148,163,184,0.06)',
          borderRadius: 16,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 10,
            background: '#16161F',
            '& fieldset': { borderColor: 'rgba(148,163,184,0.12)' },
            '&:hover fieldset': { borderColor: 'rgba(110,231,183,0.3)' },
            '&.Mui-focused fieldset': { borderColor: '#6EE7B7' },
          },
          '& .MuiInputLabel-root': {
            color: '#94A3B8',
            '&.Mui-focused': {
              color: '#6EE7B7',
            },
          },
          '& input': {
            color: '#F1F5F9',
            '&::placeholder': {
              color: '#475569',
              opacity: 1,
            },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          fontSize: '0.75rem',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'rgba(10,10,15,0.85)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(148,163,184,0.06)',
          boxShadow: 'none',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.875rem',
          '&.Mui-selected': {
            color: '#6EE7B7',
          },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          background: '#111118',
          borderRight: '1px solid rgba(148,163,184,0.06)',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          background: '#111118',
          border: '1px solid rgba(148,163,184,0.08)',
          borderRadius: 12,
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: 'rgba(148,163,184,0.08)',
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 10,
        },
        standardError: {
          background: 'rgba(248,113,113,0.08)',
          border: '1px solid rgba(248,113,113,0.2)',
          color: '#FCA5A5',
        },
        standardSuccess: {
          background: 'rgba(110,231,183,0.08)',
          border: '1px solid rgba(110,231,183,0.2)',
          color: '#6EE7B7',
        },
        standardInfo: {
          background: 'rgba(96,165,250,0.08)',
          border: '1px solid rgba(96,165,250,0.2)',
          color: '#60A5FA',
        },
      },
    },
    MuiStepIcon: {
      styleOverrides: {
        root: {
          '&.Mui-active': {
            color: '#6EE7B7',
          },
          '&.Mui-completed': {
            color: '#34D399',
          },
        },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: {
          textDecoration: 'none',
          '&:hover': {
            textDecoration: 'none',
          },
        },
      },
    },
  },
};

// Function to create theme based on mode
export const getTheme = (mode = 'dark') => {
  return createTheme(mode === 'dark' ? darkTheme : lightTheme);
};

// Default export (dark mode)
const theme = getTheme('dark');
export default theme;

// Export both themes for context usage
export { lightTheme, darkTheme };