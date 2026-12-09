import { useId, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Alert from '@mui/material/Alert';
import Switch from '@mui/material/Switch';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import type { SxProps, Theme } from '@mui/material/styles';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { tokens } from '../theme/theme';
import { mensajeError } from '../api/errores';

// ─── Estructura de página ────────────────────────────────────────────────────

/** Ruta "Cursos / Nuevo curso". Los ítems con onClick son enlaces. */
export const Ruta = ({ items }: { items: { label: string; onClick?: () => void }[] }) => (
    <Box component="nav" aria-label="Ruta" sx={{ fontSize: 13, color: tokens.text3, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
        {items.map((it, i) => {
            const ultimo = i === items.length - 1;
            return (
                <Box component="span" key={i} sx={{ display: 'inline-flex', gap: 0.75 }}>
                    {it.onClick && !ultimo ? (
                        <Box component="button" type="button" onClick={it.onClick}
                            sx={{ border: 0, background: 'none', p: 0, font: 'inherit', color: tokens.text3, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 2, '&:hover': { color: tokens.accentHover } }}>
                            {it.label}
                        </Box>
                    ) : (
                        <Box component="span" sx={{ color: ultimo ? tokens.text : tokens.text3 }} aria-current={ultimo ? 'page' : undefined}>{it.label}</Box>
                    )}
                    {!ultimo && <span aria-hidden="true">/</span>}
                </Box>
            );
        })}
    </Box>
);

/** Título 24/600 + subtítulo + acción principal a la derecha. */
export const EncabezadoPagina = ({ titulo, subtitulo, accion }: {
    titulo: ReactNode; subtitulo?: ReactNode; accion?: ReactNode;
}) => (
    <Box component="header" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Box sx={{ minWidth: 0 }}>
            <Typography component="h1" variant="h1">{titulo}</Typography>
            {subtitulo && <Box sx={{ mt: 0.5, fontSize: 14, color: tokens.text2 }}>{subtitulo}</Box>}
        </Box>
        {accion}
    </Box>
);

/** Contenedor de página: columna con separación 24 entre bloques. */
export const Pagina = ({ children, maxWidth = 1200 }: { children: ReactNode; maxWidth?: number }) => (
    <Box sx={{ maxWidth, display: 'flex', flexDirection: 'column', gap: 3 }}>{children}</Box>
);

/** Tarjeta: padding 24, radio 8, borde, sin sombra; separación 20 entre campos. */
export const Tarjeta = ({ titulo, children, sx }: { titulo?: ReactNode; children: ReactNode; sx?: SxProps<Theme> }) => (
    <Paper variant="outlined" component="section" sx={[{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }, ...(Array.isArray(sx) ? sx : [sx])]}>
        {titulo && <Typography component="h2" variant="h3">{titulo}</Typography>}
        {children}
    </Paper>
);

/** Lista vacía: siempre dice qué hacer. */
export const EstadoVacio = ({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: ReactNode }) => (
    <Box sx={{ py: 6, px: 2, textAlign: 'center' }}>
        <Typography fontWeight={500}>{titulo}</Typography>
        {texto && <Typography variant="body2" sx={{ color: tokens.text3, mt: 0.5 }}>{texto}</Typography>}
        {accion && <Box sx={{ mt: 1.5 }}>{accion}</Box>}
    </Box>
);

// ─── Estados ─────────────────────────────────────────────────────────────────

/** Punto de 8px + texto. El color nunca va solo. */
export const EstadoPunto = ({ texto, color }: { texto: ReactNode; color: 'verde' | 'gris' | 'rojo' }) => (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, fontSize: 14 }}>
        <Box component="span" aria-hidden sx={{
            width: 8, height: 8, borderRadius: '50%', flex: 'none',
            bgcolor: color === 'verde' ? tokens.success : color === 'rojo' ? tokens.error : tokens.neutralDot,
        }} />
        {texto}
    </Box>
);

export const EstadoActivo = ({ activo }: { activo: boolean }) =>
    <EstadoPunto texto={activo ? 'Activo' : 'Inactivo'} color={activo ? 'verde' : 'gris'} />;

/** Sufijo "(inactivo)" en color aviso. */
export const Inactivo = ({ children }: { children?: ReactNode }) => (
    <Box component="span" sx={{ color: tokens.text2 }}>
        {children}<Box component="span" sx={{ color: tokens.warning, fontSize: 12 }}>{children ? ' ' : ''}(inactivo)</Box>
    </Box>
);

// ─── Acciones ────────────────────────────────────────────────────────────────

export interface AccionMenu {
    label  : string;
    onClick: () => void;
    peligro?: boolean;
}

/** Botón ⋯ con acciones poco usadas. Las de peligro van al final, separadas. */
export const MenuAcciones = ({ acciones, etiqueta = 'Más acciones' }: { acciones: AccionMenu[]; etiqueta?: string }) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const normales = acciones.filter((a) => !a.peligro);
    const peligro = acciones.filter((a) => a.peligro);
    const ejecutar = (a: AccionMenu) => { setAnchor(null); a.onClick(); };
    return (
        <>
            <IconButton aria-label={etiqueta} aria-haspopup="menu" aria-expanded={!!anchor} onClick={(e) => setAnchor(e.currentTarget)} sx={{ width: 40, height: 40 }}>
                <MoreHorizIcon fontSize="small" />
            </IconButton>
            <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
                {normales.map((a) => <MenuItem key={a.label} onClick={() => ejecutar(a)}>{a.label}</MenuItem>)}
                {normales.length > 0 && peligro.length > 0 && <Divider sx={{ my: '4px !important' }} />}
                {peligro.map((a) => <MenuItem key={a.label} onClick={() => ejecutar(a)} sx={{ color: tokens.error }}>{a.label}</MenuItem>)}
            </Menu>
        </>
    );
};

/** Confirmación de "Desactivar": explica qué pasará; botón destructivo solo aquí. */
export const ConfirmarDialog = ({ abierto, titulo, mensaje, textoConfirmar = 'Desactivar', onConfirmar, onCerrar }: {
    abierto: boolean; titulo: string; mensaje: ReactNode; textoConfirmar?: string;
    onConfirmar: () => Promise<void>; onCerrar: () => void;
}) => {
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const confirmar = async () => {
        setCargando(true);
        setError(null);
        try {
            await onConfirmar();
            onCerrar();
        } catch (e) {
            setError(mensajeError(e, 'No se pudo completar la acción. Inténtalo nuevamente.'));
        } finally {
            setCargando(false);
        }
    };

    return (
        <Dialog open={abierto} onClose={cargando ? undefined : onCerrar} maxWidth="xs" fullWidth
            slotProps={{ transition: { onExited: () => setError(null) } }}>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogContent>
                <Typography variant="body2" sx={{ color: tokens.text2, lineHeight: 1.5 }}>{mensaje}</Typography>
                {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onCerrar} disabled={cargando}>Cancelar</Button>
                <Button variant="contained" color="error" onClick={confirmar} disabled={cargando}>
                    {cargando ? 'Desactivando…' : textoConfirmar}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

/** Pestañas subrayadas (Datos generales | Secciones). */
export const Pestanas = ({ items }: { items: { label: string; activo: boolean; onClick: () => void }[] }) => (
    <Box component="nav" aria-label="Secciones de la ficha" sx={{ display: 'flex', gap: 3, borderBottom: `1px solid ${tokens.border}` }}>
        {items.map((it) => (
            <Box key={it.label} component="button" type="button" onClick={it.onClick} aria-current={it.activo ? 'page' : undefined}
                sx={{
                    border: 0, background: 'none', cursor: 'pointer', font: 'inherit', py: 1.5, px: 0, mb: '-1px',
                    fontSize: 14, fontWeight: it.activo ? 600 : 500,
                    color: it.activo ? tokens.accentHover : tokens.text2,
                    borderBottom: `2px solid ${it.activo ? tokens.accent : 'transparent'}`,
                    '&:hover': { color: it.activo ? tokens.accentHover : tokens.text },
                }}>
                {it.label}
            </Box>
        ))}
    </Box>
);

// ─── Campos ──────────────────────────────────────────────────────────────────

/** Etiqueta arriba (14/500), "(opcional)" si aplica, error y ayuda debajo. */
export const Campo = ({ label, opcional, ayuda, error, htmlFor, children, sx }: {
    label: ReactNode; opcional?: boolean; ayuda?: ReactNode; error?: string | null;
    htmlFor?: string; children: ReactNode; sx?: SxProps<Theme>;
}) => (
    <Box sx={[{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}>
        <Box component="label" htmlFor={htmlFor} sx={{ fontSize: 14, fontWeight: 500, color: tokens.text }}>
            {label}
            {opcional && <Box component="span" sx={{ fontWeight: 400, color: tokens.text3 }}> (opcional)</Box>}
        </Box>
        {children}
        {error && <Box role="alert" sx={{ fontSize: 12, fontWeight: 500, color: tokens.error }}>{error}</Box>}
        {ayuda && <Box sx={{ fontSize: 12, color: tokens.text3 }}>{ayuda}</Box>}
    </Box>
);

type CampoTextoProps = Omit<TextFieldProps, 'label' | 'error' | 'helperText'> & {
    label     : ReactNode;
    opcional? : boolean;
    ayuda?    : ReactNode;
    error?    : string | null;
    campoSx?  : SxProps<Theme>;
};

/** TextField con la etiqueta arriba según la guía. */
export const CampoTexto = ({ label, opcional, ayuda, error, campoSx, id, ...rest }: CampoTextoProps) => {
    const autoId = useId();
    const fid = id ?? autoId;
    return (
        <Campo label={label} opcional={opcional} ayuda={ayuda} error={error} htmlFor={fid} sx={campoSx}>
            <TextField id={fid} fullWidth error={!!error} {...rest} />
        </Campo>
    );
};

/** Fila con texto a la izquierda y switch a la derecha, separada por línea superior. */
export const FilaSwitch = ({ titulo, ayuda, checked, onChange, separador = true, disabled }: {
    titulo: string; ayuda?: ReactNode; checked: boolean; onChange: (v: boolean) => void; separador?: boolean; disabled?: boolean;
}) => {
    const id = useId();
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, ...(separador && { pt: 2.5, borderTop: `1px solid ${tokens.borderSoft}` }) }}>
            <Box id={id}>
                <Typography variant="body2" fontWeight={500}>{titulo}</Typography>
                {ayuda && <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>{ayuda}</Typography>}
            </Box>
            <Switch checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled}
                slotProps={{ input: { 'aria-labelledby': id, role: 'switch' } }} />
        </Box>
    );
};
