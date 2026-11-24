import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

/** Pestañas "Datos del curso" / "Secciones" (solo cuando el curso ya existe). */
export const CursoTabs = ({ actual, onDatos, onSecciones }: {
    actual: 'datos' | 'secciones'; onDatos: () => void; onSecciones: () => void;
}) => (
    <ToggleButtonGroup
        exclusive
        size="small"
        value={actual}
        aria-label="Pestañas del curso"
        onChange={(_, v) => { if (v === 'datos') onDatos(); if (v === 'secciones') onSecciones(); }}
        sx={{ bgcolor: '#F4F5F7', p: 0.5, borderRadius: 2, '& .MuiToggleButton-root': { border: 0, borderRadius: '8px !important', px: 2, textTransform: 'none', fontWeight: 600 }, '& .Mui-selected': { bgcolor: '#FFFFFF !important', boxShadow: '0 1px 2px rgba(20,24,31,0.08)' } }}
    >
        <ToggleButton value="datos">Datos del curso</ToggleButton>
        <ToggleButton value="secciones">Secciones</ToggleButton>
    </ToggleButtonGroup>
);
