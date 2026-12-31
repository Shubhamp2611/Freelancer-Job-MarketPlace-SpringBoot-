import { createTheme } from '@mui/material/styles';

// Concept B (Light Mode): Kaamly Luminous Aurora Glass (Iris-Violet -> Coral-Rose + Teal)
const lightTheme = {
  palette: {
    mode: 'light',
    primary: {
      main: '#6366F1',
      light: '#818CF8',
      dark: '#4F46E5',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#EC4899',
      light: '#F472B6',
      dark: '#DB2777',
      contrastText: '#FFFFFF',
    },
    success: { main: '#0D9488' },
    warning: { main: '#D97706' },
    error: { main: '#E11D48' },
    info: { main: '#06B6D4' },
    background: {
      default: 'transparent',
      paper: 'rgba(255, 255, 255, 0.88)',
    },
    text: {
      primary: '#18182B',
      secondary: '#4B5563',
      disabled: '#9CA3AF',
    },
    divider: 'rgba(99, 102, 241, 0.14)',
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", "Outfit", "Inter", system-ui, sans-serif',
    h1: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', fontWeight: 800, letterSpacing: '-0.03em' },
    h2: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.025em' },
    h3: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.02em' },
    h4: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', fontWeight: 700 },
    h6: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  shape: { borderRadius: 16 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: '#F4F5FA' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: '9px 18px',
          fontWeight: 700,
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #6366F1 0%, #EC4899 100%)',
          color: '#FFFFFF',
          boxShadow: '0 8px 22px rgba(99, 102, 241, 0.28)',
          '&:hover': {
            background: 'linear-gradient(135deg, #4F46E5 0%, #DB2777 100%)',
            transform: 'translateY(-1px)',
            boxShadow: '0 12px 26px rgba(236, 72, 153, 0.30)',
          },
        },
        outlinedPrimary: {
          borderColor: 'rgba(99, 102, 241, 0.35)',
          color: '#4F46E5',
          '&:hover': { borderColor: '#6366F1', background: 'rgba(99, 102, 241, 0.06)' },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          backgroundImage: 'none',
          backgroundColor: 'rgba(255, 255, 255, 0.86)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(99, 102, 241, 0.12)',
          boxShadow: '0 10px 30px rgba(99, 102, 241, 0.07)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          border: '1px solid rgba(99, 102, 241, 0.12)',
          boxShadow: '0 10px 28px rgba(99, 102, 241, 0.06)',
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          '&:hover': {
            borderColor: 'rgba(236, 72, 153, 0.32)',
            boxShadow: '0 16px 36px rgba(99, 102, 241, 0.12)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 10, fontWeight: 600 } },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: '#FFFFFF',
            '& fieldset': { borderColor: 'rgba(99, 102, 241, 0.18)' },
            '&:hover fieldset': { borderColor: '#6366F1' },
            '&.Mui-focused fieldset': { borderColor: '#6366F1' },
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(99, 102, 241, 0.12)',
          boxShadow: 'none',
          color: '#18182B',
        },
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 700 } } },
  },
};

// Concept F (Dark Mode): Kaamly Obsidian Velvet & Champagne Gold
const darkTheme = {
  palette: {
    mode: 'dark',
    primary: {
      main: '#F5B041',
      light: '#F9C973',
      dark: '#D9911E',
      contrastText: '#100E17',
    },
    secondary: {
      main: '#A78BFA',
      light: '#C4B5FD',
      dark: '#7C3AED',
      contrastText: '#100E17',
    },
    success: { main: '#14B8A6' },
    warning: { main: '#FBBF24' },
    error: { main: '#F43F5E' },
    info: { main: '#38BDF8' },
    background: {
      default: 'transparent',
      paper: '#181524',
    },
    text: {
      primary: '#F6F4FA',
      secondary: '#B8B2C8',
      disabled: '#6F6882',
    },
    divider: 'rgba(255, 255, 255, 0.08)',
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", "Space Grotesk", "Inter", system-ui, sans-serif',
    h1: { fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.03em' },
    h2: { fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.025em' },
    h3: { fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.02em' },
    h4: { fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif', fontWeight: 700 },
    h6: { fontFamily: '"Space Grotesk", "Plus Jakarta Sans", sans-serif', fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  shape: { borderRadius: 16 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: '#100E17' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: '9px 18px',
          fontWeight: 700,
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #F5B041 0%, #E09124 100%)',
          color: '#100E17',
          boxShadow: '0 8px 24px rgba(245, 176, 65, 0.25)',
          '&:hover': {
            background: 'linear-gradient(135deg, #F9C973 0%, #F5B041 100%)',
            transform: 'translateY(-1px)',
            boxShadow: '0 12px 28px rgba(245, 176, 65, 0.35)',
          },
        },
        outlinedPrimary: {
          borderColor: 'rgba(245, 176, 65, 0.42)',
          color: '#F5B041',
          '&:hover': { borderColor: '#F5B041', background: 'rgba(245, 176, 65, 0.08)' },
        },
        containedSecondary: {
          background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
          color: '#FFFFFF',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          backgroundImage: 'none',
          backgroundColor: '#181524',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          backgroundImage: 'none',
          backgroundColor: '#181524',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          '&:hover': {
            borderColor: 'rgba(245, 176, 65, 0.32)',
            boxShadow: '0 18px 44px rgba(0, 0, 0, 0.45)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 10, fontWeight: 600 } },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: '#201C30',
            '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.12)' },
            '&:hover fieldset': { borderColor: 'rgba(245, 176, 65, 0.45)' },
            '&.Mui-focused fieldset': { borderColor: '#F5B041' },
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(16, 14, 23, 0.85)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: 'none',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: '#201C30',
          border: '1px solid rgba(255, 255, 255, 0.10)',
          borderRadius: 14,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#181524',
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
        },
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 700,
          '&.Mui-selected': { color: '#F5B041' },
        },
      },
    },
    MuiStepIcon: {
      styleOverrides: {
        root: {
          '&.Mui-active': { color: '#F5B041' },
          '&.Mui-completed': { color: '#14B8A6' },
        },
      },
    },
  },
};

export const getTheme = (mode = 'dark') => createTheme(mode === 'dark' ? darkTheme : lightTheme);
export { lightTheme, darkTheme };
export default getTheme('dark');
