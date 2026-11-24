import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import Alert from '@mui/material/Alert';
import Switch from '@mui/material/Switch';
import { mensajeError } from '../utils/cursoUtils';

/** Tarjeta blanca con borde, como en los diseños de ux/. */
export const Tarjeta = ({ titulo, ayuda, children, sx }: {
    titulo?: ReactNode; ayuda?: ReactNode; children: ReactNode; sx?: object;
}) => (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 2, ...sx }}>
        {(titulo || ayuda) && (
            <Box>
                {titulo && <Typography variant="subtitle1" fontWeight={600}>{titulo}</Typography>}
                {ayuda && <Typography variant="caption" color="text.secondary">{ayuda}</Typography>}
            </Box>
        )}
        {children}
    </Paper>
);

/** Encabezado de pantalla: título, subtítulo y acciones a la derecha. */
export const EncabezadoPagina = ({ titulo, subtitulo, acciones, volver }: {
    titulo: ReactNode; subtitulo?: ReactNode; acciones?: ReactNode; volver?: { label: string; onClick: () => void };
}) => (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-end', justifyContent: 'space-between', mb: 3 }}>
        <Box>
            {volver && (
                <Button size="small" onClick={volver.onClick} sx={{ px: 0, minWidth: 0, textTransform: 'none' }}>
                    ← {volver.label}
                </Button>
            )}
            <Typography variant="h4" fontWeight={600}>{titulo}</Typography>
            {subtitulo && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitulo}</Typography>}
        </Box>
        {acciones && <Box sx={{ display: 'flex', gap: 1.5 }}>{acciones}</Box>}
    </Box>
);

export const ChipNeutro = ({ label }: { label: ReactNode }) => (
    <Chip size="small" label={label} sx={{ fontWeight: 600, bgcolor: '#EEF1F6', color: '#2D3442' }} />
);

export const ChipPublicado = ({ publicado }: { publicado: boolean }) =>
    publicado
        ? <Chip size="small" label="● Publicado" sx={{ fontWeight: 600, bgcolor: '#E3F4EA', color: '#1C6B3D' }} />
        : <Chip size="small" label="○ Borrador" sx={{ fontWeight: 600, bgcolor: '#FDF1E3', color: '#8A4B00' }} />;

export const ChipActivo = ({ activo }: { activo: boolean }) =>
    activo
        ? <Chip size="small" label="Activo" color="success" variant="outlined" />
        : <Chip size="small" label="Inactivo" color="default" variant="outlined" />;

/** Fila con texto a la izquierda y switch a la derecha (Publicado / Activo). */
export const FilaSwitch = ({ titulo, ayuda, checked, onChange, color = 'primary', disabled }: {
    titulo: string; ayuda?: string; checked: boolean; onChange: (v: boolean) => void;
    color?: 'primary' | 'success'; disabled?: boolean;
}) => (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
        <Box>
            <Typography variant="body2" fontWeight={600}>{titulo}</Typography>
            {ayuda && <Typography variant="caption" color="text.secondary">{ayuda}</Typography>}
        </Box>
        <Switch
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            color={color}
            disabled={disabled}
            slotProps={{ input: { 'aria-label': titulo } }}
        />
    </Box>
);

/** Confirmación para "Desactivar" (PUT activo=false). */
export const ConfirmarDesactivar = ({ abierto, nombre, onConfirmar, onCerrar }: {
    abierto: boolean; nombre: string; onConfirmar: () => Promise<void>; onCerrar: () => void;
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
            setError(mensajeError(e, 'No se pudo desactivar el registro.'));
        } finally {
            setCargando(false);
        }
    };

    return (
        <Dialog open={abierto} onClose={cargando ? undefined : onCerrar} maxWidth="xs" fullWidth>
            <DialogTitle>Desactivar registro</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    ¿Desactivar <strong>{nombre}</strong>? Dejará de aparecer en el listado y en los combos.
                </DialogContentText>
                {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            </DialogContent>
            <DialogActions>
                <Button onClick={onCerrar} color="inherit" disabled={cargando}>Cancelar</Button>
                <Button onClick={confirmar} color="error" variant="contained" disabled={cargando}>
                    {cargando ? 'Desactivando…' : 'Desactivar'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
