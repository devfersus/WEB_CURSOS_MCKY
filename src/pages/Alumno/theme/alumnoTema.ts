import { createTheme } from '@mui/material/styles';
import { theme as temaBase, tokens as tokensBase } from '../../../shared/theme/theme';

// ─── Estilo del módulo Alumno ────────────────────────────────────────────────
// Más color y energía que el admin (público de 18 a 30 años): acento violeta,
// degradado violeta → fucsia en lo importante y un color por categoría.
// El admin sigue usando el tema base sin cambios.

const VIOLETA = '#7C3AED';
const VIOLETA_OSCURO = '#6D28D9';
const FUCSIA = '#DB2777';

export const tokens = {
    ...tokensBase,
    accent     : VIOLETA,
    accentHover: VIOLETA_OSCURO,
    accentSoft : '#F3E8FF',
    rowActive  : '#FAF5FF',
    bg         : '#F8F7FC',
    fucsia     : FUCSIA,
    /** Degradado de marca: botones principales, encabezados, barras de progreso. */
    degradado     : `linear-gradient(135deg, ${VIOLETA} 0%, ${FUCSIA} 100%)`,
    degradadoHover: `linear-gradient(135deg, ${VIOLETA_OSCURO} 0%, #BE185D 100%)`,
    /** Fondo del encabezado de las pantallas generales. */
    degradadoHero : 'linear-gradient(120deg, #4C1D95 0%, #7C3AED 45%, #DB2777 100%)',
    sombraTarjeta : '0 1px 2px rgba(17,24,39,.04)',
    sombraHover   : '0 14px 32px rgba(76,29,149,.16)',
} as const;

/** Botón principal con degradado (CTA). Usar en un <Button variant="contained">. */
export const ctaSx = {
    background: tokens.degradado,
    color: '#fff',
    fontWeight: 700,
    boxShadow: '0 6px 18px rgba(124,58,237,.35)',
    transition: 'transform .15s, box-shadow .15s',
    '&:hover': { background: tokens.degradadoHover, boxShadow: '0 8px 22px rgba(124,58,237,.45)', transform: 'translateY(-1px)' },
    '&.Mui-disabled': { background: tokens.border, color: tokens.text3, boxShadow: 'none' },
} as const;

/** Tarjeta que se eleva al pasar el mouse. */
export const tarjetaSx = {
    borderRadius: 4,
    overflow: 'hidden',
    border: `1px solid ${tokens.border}`,
    boxShadow: tokens.sombraTarjeta,
    transition: 'transform .2s ease, box-shadow .2s ease',
    '&:hover': { transform: 'translateY(-4px)', boxShadow: tokens.sombraHover },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
} as const;

// ── Color por categoría (estable: depende del nombre) ────────────────────────
const PALETA_CATEGORIAS = [
    { fuerte: '#7C3AED', suave: '#F3E8FF', degradado: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)' },   // violeta
    { fuerte: '#DB2777', suave: '#FCE7F3', degradado: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)' },   // fucsia
    { fuerte: '#EA580C', suave: '#FFEDD5', degradado: 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)' },   // naranja
    { fuerte: '#0D9488', suave: '#CCFBF1', degradado: 'linear-gradient(135deg, #2DD4BF 0%, #0F766E 100%)' },   // turquesa
    { fuerte: '#2563EB', suave: '#DBEAFE', degradado: 'linear-gradient(135deg, #60A5FA 0%, #1D4ED8 100%)' },   // azul
    { fuerte: '#65A30D', suave: '#ECFCCB', degradado: 'linear-gradient(135deg, #A3E635 0%, #4D7C0F 100%)' },   // lima
] as const;

const hash = (t: string) => [...t].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

export const colorCategoria = (nombre: string | null | undefined) =>
    PALETA_CATEGORIAS[hash(nombre ?? '') % PALETA_CATEGORIAS.length];

/** Tema MUI del módulo: hereda el base y cambia el acento, radios y botones. */
export const alumnoTema = createTheme(temaBase, {
    palette: {
        primary   : { main: VIOLETA, dark: VIOLETA_OSCURO, contrastText: '#FFFFFF' },
        secondary : { main: FUCSIA, contrastText: '#FFFFFF' },
        background: { default: tokens.bg },
    },
    shape: { borderRadius: 10 },
    components: {
        MuiCssBaseline: { styleOverrides: { body: { backgroundColor: tokens.bg } } },
        MuiButton: {
            styleOverrides: {
                root: { borderRadius: 12, fontWeight: 600 },
                containedPrimary: { '&:hover': { backgroundColor: VIOLETA_OSCURO } },
            },
        },
        MuiChip: { styleOverrides: { root: { borderRadius: 999, fontWeight: 600 } } },
        MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12 } } },
    },
});
