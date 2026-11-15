import { createTheme } from '@mui/material/styles';

/* Shared with the landing page (src/pages/Landing/landing.css) */
export const tokens = {
  ink: '#0d0d10',
  ink2: '#3d3d45',
  muted: '#6c6c76',
  line: '#ececf0',
  ghost: '#f2f2f5',
  soft: '#f7f7f9',
  accent: '#2348e8',
  violet: '#6c63f6',
  yellow: '#f4c53d',
  green: '#16a34a',
  red: '#dc2626',
  radius: 28,
};

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.accent, light: '#5a76f0', dark: '#1a37b8', contrastText: '#fff' },
    secondary: { main: tokens.violet, light: '#8f88ff', dark: '#4f47d6', contrastText: '#fff' },
    success: { main: tokens.green },
    error: { main: tokens.red },
    warning: { main: '#d99a06' },
    background: { default: tokens.soft, paper: '#ffffff' },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.line,
    action: { hover: 'rgba(13,13,16,0.04)', selected: 'rgba(13,13,16,0.06)' },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Outfit", "Inter", sans-serif',
    h1: { fontSize: '3rem', fontWeight: 500, letterSpacing: '-0.045em', lineHeight: 1.04 },
    h2: { fontSize: '2.4rem', fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1.06 },
    h3: { fontSize: '2rem', fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.1 },
    h4: { fontSize: '1.6rem', fontWeight: 500, letterSpacing: '-0.03em' },
    h5: { fontSize: '1.3rem', fontWeight: 500, letterSpacing: '-0.02em' },
    h6: { fontSize: '1.08rem', fontWeight: 500, letterSpacing: '-0.01em' },
    subtitle1: { fontWeight: 500 },
    subtitle2: { fontWeight: 500 },
    body1: { fontSize: '0.98rem', lineHeight: 1.6 },
    body2: { fontSize: '0.9rem', lineHeight: 1.55 },
    caption: { fontSize: '0.8rem' },
    button: { textTransform: 'none', fontWeight: 500, fontSize: '0.95rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { backgroundColor: tokens.soft } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 999,
          padding: '10px 22px',
          boxShadow: 'none',
          transition: 'transform .2s ease, background-color .2s ease, box-shadow .2s ease',
          '&:active': { transform: 'scale(.97)' },
        },
        containedPrimary: {
          background: tokens.ink,
          '&:hover': { background: '#26262c', boxShadow: '0 10px 24px -12px rgba(0,0,0,.45)' },
        },
        outlined: {
          borderColor: tokens.line,
          color: tokens.ink,
          '&:hover': { borderColor: tokens.ink, background: tokens.ink, color: '#fff' },
        },
        text: { color: tokens.ink },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 14 } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: tokens.radius },
        outlined: { borderColor: tokens.line },
        elevation0: { border: `1px solid ${tokens.line}` },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { borderRadius: tokens.radius, border: `1px solid ${tokens.line}`, boxShadow: 'none', padding: 24 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 999, fontWeight: 500 },
        filled: { backgroundColor: tokens.soft },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 44 },
        indicator: { height: '100%', borderRadius: 999, background: tokens.ink, zIndex: 0 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 44,
          borderRadius: 999,
          zIndex: 1,
          fontWeight: 500,
          textTransform: 'none',
          color: tokens.ink2,
          transition: 'color .2s ease',
          '&.Mui-selected': { color: '#fff' },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          backgroundColor: '#fff',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.line },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#d4d4da' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.accent, borderWidth: 1.5 },
        },
      },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: tokens.radius, border: 'none' } },
    },
    MuiMenu: {
      styleOverrides: { paper: { borderRadius: 18, boxShadow: '0 24px 48px -20px rgba(0,0,0,.25)' } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: tokens.line },
        head: { color: tokens.muted, fontWeight: 500 },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 999, backgroundColor: tokens.ghost },
        bar: { borderRadius: 999, backgroundColor: tokens.ink },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        switchBase: { '&.Mui-checked': { color: '#fff' }, '&.Mui-checked + .MuiSwitch-track': { backgroundColor: tokens.accent, opacity: 1 } },
      },
    },
    MuiAvatar: {
      styleOverrides: { root: { borderRadius: 14 } },
    },
  },
});
