import Box from '@mui/material/Box';
import logo from '../../assets/logo-tio-micky.png';

/** Color del texto del logo "El Tío Micky". */
const ROJO_MARCA = '#8B1E1E';

/** Logo + nombre "Tío Micky". */
export const Marca = ({ tamano = 40, texto = 18 }: { tamano?: number; texto?: number }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
        <Box component="img" src={logo} alt="" width={tamano} height={tamano}
            sx={{ borderRadius: '50%', border: '1px solid #E5E7EB', bgcolor: '#FFFFFF', flex: 'none', objectFit: 'cover' }} />
        <Box component="span" sx={{
            fontFamily: 'Georgia, "Times New Roman", serif', fontVariant: 'small-caps',
            fontSize: texto, fontWeight: 700, color: ROJO_MARCA, whiteSpace: 'nowrap', letterSpacing: '0.01em',
        }}>
            Tío Micky
        </Box>
    </Box>
);
