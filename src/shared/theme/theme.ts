import { createTheme } from '@mui/material/styles';

/**
 * Tokens de la Guía UI Micky (uxis/Guia.dc.html).
 * Neutros + un solo acento azul. Solo Inter.
 */
export const tokens = {
  text       : '#111827',
  text2      : '#4B5563',
  text3      : '#6B7280',
  textMuted  : '#374151',
  border     : '#E5E7EB',
  borderSoft : '#F0F1F3',
  borderInput: '#D1D5DB',
  bg         : '#F7F8FA',
  bgSubtle   : '#F9FAFB',
  hover      : '#F3F4F6',
  surface    : '#FFFFFF',
  accent     : '#2563EB',
  accentHover: '#1D4ED8',
  accentSoft : '#EFF4FF',
  rowActive  : '#F5F8FF',
  success    : '#16A34A',
  neutralDot : '#9CA3AF',
  error      : '#B91C1C',
  errorBorder: '#DC2626',
  errorBg    : '#FEF2F2',
  warning    : '#B45309',
} as const;

export const theme = createTheme({
  palette: {
    primary   : { main: tokens.accent, dark: tokens.accentHover, contrastText: '#FFFFFF' },
    error     : { main: tokens.error },
    success   : { main: tokens.success },
    warning   : { main: tokens.warning },
    text      : { primary: tokens.text, secondary: tokens.text2 },
    divider   : tokens.border,
    background: { default: tokens.bg, paper: tokens.surface },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h1: { fontSize: 24, fontWeight: 600, lineHeight: '32px' },
    h2: { fontSize: 18, fontWeight: 600 },
    h3: { fontSize: 16, fontWeight: 600 },
    h4: { fontSize: 24, fontWeight: 600, lineHeight: '32px' },
    h5: { fontSize: 18, fontWeight: 600 },
    h6: { fontSize: 16, fontWeight: 600 },
    subtitle1: { fontSize: 16, fontWeight: 600 },
    body1: { fontSize: 14 },
    body2: { fontSize: 14 },
    caption: { fontSize: 12, color: tokens.text3 },
    button: { fontSize: 14, fontWeight: 500, textTransform: 'none' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: tokens.bg, color: tokens.text },
        ':focus-visible': { outline: `2px solid ${tokens.accent}`, outlineOffset: 2 },
      },
    },

    // ── Botones: principal (contained), secundario (outlined), terciario (text), destructivo (contained error)
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 44, padding: '0 16px', borderRadius: 8, whiteSpace: 'nowrap' },
        sizeSmall: { minHeight: 36, padding: '0 12px' },
        containedPrimary: { '&:hover': { backgroundColor: tokens.accentHover } },
        outlined: {
          backgroundColor: tokens.surface,
          borderColor: tokens.borderInput,
          color: tokens.text,
          '&:hover': { backgroundColor: tokens.hover, borderColor: tokens.borderInput },
        },
        text: {
          color: tokens.textMuted,
          padding: '0 12px',
          '&:hover': { backgroundColor: tokens.hover, color: tokens.text },
        },
        textError: { color: tokens.error },
        textPrimary: { color: tokens.textMuted },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 8, color: tokens.textMuted, '&:hover': { backgroundColor: tokens.hover } },
      },
    },

    // ── Tarjetas: borde, radio 8, sin sombra
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        outlined: { borderColor: tokens.border },
        rounded: { borderRadius: 8 },
      },
    },
    MuiCard: { defaultProps: { variant: 'outlined' } },

    // ── Campos
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.surface,
          borderRadius: 8,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.borderInput },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#9CA3AF' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.accent, borderWidth: 2 },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: tokens.errorBorder },
        },
        input: { padding: '11.5px 12px' },
        inputSizeSmall: { padding: '8.5px 12px' },
        multiline: { padding: '10px 12px' },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { marginLeft: 0, marginTop: 6, fontSize: 12, color: tokens.text3, '&.Mui-error': { fontWeight: 500 } },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: 14 } } },

    // ── Tablas
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: tokens.borderSoft, fontSize: 14, padding: '12px 16px' },
        head: { fontSize: 12, fontWeight: 500, color: tokens.text3, backgroundColor: tokens.bgSubtle, borderBottomColor: tokens.border },
        sizeSmall: { padding: '10px 16px' },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&.MuiTableRow-hover:hover': { backgroundColor: tokens.bgSubtle } } },
    },

    // ── Diálogos y menús
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 12, boxShadow: '0 20px 48px rgba(17,24,39,0.2)' } },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: 18, fontWeight: 600, padding: '24px 24px 8px' } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '8px 24px' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '16px 24px 24px', gap: 12, '& > :not(style) ~ :not(style)': { marginLeft: 0 } } } },
    MuiBackdrop: { styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgba(17,24,39,0.45)' } } } },
    MuiMenu: {
      styleOverrides: {
        paper: { border: `1px solid ${tokens.border}`, boxShadow: '0 8px 24px rgba(17,24,39,0.12)', minWidth: 200 },
        list: { padding: 4 },
      },
    },
    MuiMenuItem: {
      styleOverrides: { root: { minHeight: 40, fontSize: 14, borderRadius: 6, '&:hover': { backgroundColor: tokens.hover } } },
    },

    // ── Avisos
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 8, fontSize: 14, alignItems: 'center' },
        standardError: { backgroundColor: tokens.errorBg, color: '#7F1D1D', border: '1px solid #FECACA' },
        standardSuccess: { backgroundColor: '#F0FDF4', color: '#14532D', border: '1px solid #BBF7D0' },
      },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 6, fontWeight: 500 } } },
    MuiSwitch: {
      styleOverrides: {
        root: { width: 44, height: 24, padding: 0, overflow: 'visible' },
        switchBase: {
          padding: 2,
          '&.Mui-checked': { transform: 'translateX(20px)', color: '#FFFFFF' },
          '&.Mui-checked + .MuiSwitch-track': { backgroundColor: tokens.accent, opacity: 1 },
        },
        thumb: { width: 20, height: 20, boxShadow: '0 1px 2px rgba(0,0,0,0.2)' },
        track: { borderRadius: 999, backgroundColor: '#D1D5DB', opacity: 1 },
      },
    },
    MuiLinearProgress: { styleOverrides: { root: { borderRadius: 4 } } },
  },
});
