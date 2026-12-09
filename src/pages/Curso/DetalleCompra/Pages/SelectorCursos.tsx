import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import type { ICursoSeccionesCombo, ISeleccionCurso } from '../../interface/ICurso.interface';
import { buscarSel, estadoCurso, resumenSeleccion, toggleCurso, toggleSeccion } from '../detalleCompraUtils';
import { tokens } from '../../../../shared/theme/theme';

interface Props {
    cursos  : ICursoSeccionesCombo[];
    sel     : ISeleccionCurso[];
    onChange: (sel: ISeleccionCurso[]) => void;
    error?  : string;
}

/** Buscador + lista de cursos con sus secciones + resumen de lo seleccionado. */
export const SelectorCursos = ({ cursos, sel, onChange, error }: Props) => {
    const [q, setQ] = useState('');
    // Al editar, los cursos con selección parcial empiezan desplegados.
    const [abiertos, setAbiertos] = useState(() => new Set(sel.filter((s) => !s.todasSecciones).map((s) => s.idCurso)));

    const texto = q.trim().toLowerCase();
    const visibles = cursos.filter((c) => !texto || c.descripcion.toLowerCase().includes(texto));
    const resumen = resumenSeleccion(sel, cursos);

    const alternarAbierto = (id: string) => setAbiertos((prev) => {
        const s = new Set(prev);
        if (!s.delete(id)) s.add(id);
        return s;
    });

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField type="search" placeholder="Buscar curso" value={q} onChange={(e) => setQ(e.target.value)} fullWidth
                slotProps={{
                    htmlInput: { 'aria-label': 'Buscar curso' },
                    input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: tokens.text3 }} /></InputAdornment> },
                }} />

            <Box role="group" aria-label="Cursos y secciones"
                sx={{ border: `1px solid ${error ? tokens.errorBorder : tokens.border}`, borderRadius: '8px', maxHeight: 420, overflowY: 'auto' }}>
                {visibles.map((c, i) => {
                    const estado = estadoCurso(sel, c.id);
                    const actual = buscarSel(sel, c.id);
                    const total = c.secciones.length;
                    const marcada = (id: string) => !!actual && (actual.todasSecciones || actual.secciones.includes(id));
                    const abierto = abiertos.has(c.id);
                    const alternar = () => onChange(toggleCurso(sel, c.id));

                    let conteo = `${c.secciones.filter((s) => marcada(s.id)).length} de ${total} secciones`;
                    if (estado === 'todo') conteo = total ? `Curso completo · ${total} ${total === 1 ? 'sección' : 'secciones'}` : 'Curso completo';
                    else if (!total) conteo = 'Sin secciones activas';

                    return (
                        <Box key={c.id} sx={{ borderTop: i ? `1px solid ${tokens.borderSoft}` : 0 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 2, pr: 1, minHeight: 56, bgcolor: estado === 'no' ? tokens.surface : tokens.rowActive }}>
                                <Checkbox checked={estado === 'todo'} indeterminate={estado === 'parcial'} onChange={alternar}
                                    slotProps={{ input: { 'aria-label': c.descripcion } }} sx={checkSx} />
                                <Box onClick={alternar} sx={{ flex: 1, minWidth: 0, py: 1, cursor: 'pointer' }}>
                                    <Typography variant="body2" fontWeight={500}>{c.descripcion}</Typography>
                                    <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>{conteo}</Typography>
                                </Box>
                                {total > 0 && (
                                    <Button aria-expanded={abierto} aria-label={`${abierto ? 'Ocultar' : 'Ver'} secciones de ${c.descripcion}`}
                                        onClick={() => alternarAbierto(c.id)} sx={{ fontSize: 13 }}
                                        endIcon={<ExpandMoreIcon fontSize="small" sx={{ transform: abierto ? 'rotate(180deg)' : 'none' }} />}>
                                        {abierto ? 'Ocultar' : 'Secciones'}
                                    </Button>
                                )}
                            </Box>
                            {abierto && total > 0 && (
                                <Box sx={{ pb: 1 }}>
                                    {c.secciones.map((s) => (
                                        <Box key={s.id} component="label"
                                            sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 40, pl: 7, pr: 2, fontSize: 14, color: tokens.textMuted, cursor: 'pointer', '&:hover': { bgcolor: tokens.bgSubtle } }}>
                                            <Checkbox checked={marcada(s.id)} onChange={() => onChange(toggleSeccion(sel, c, s.id))} sx={checkSx} />
                                            {s.descripcion}
                                        </Box>
                                    ))}
                                </Box>
                            )}
                        </Box>
                    );
                })}
                {visibles.length === 0 && (
                    <Box sx={{ py: 4, px: 2, textAlign: 'center', fontSize: 14, color: tokens.text3 }}>
                        {cursos.length ? `Ningún curso coincide con “${q}”.` : 'No hay cursos activos.'}
                    </Box>
                )}
            </Box>
            {error && <Box role="alert" sx={{ mt: -1, fontSize: 12, fontWeight: 500, color: tokens.error }}>{error}</Box>}

            <Box sx={{ bgcolor: tokens.bgSubtle, borderRadius: '8px', p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mb: 1 }}>
                    <Typography variant="body2" fontWeight={600}>Seleccionados ({resumen.length})</Typography>
                    {resumen.length > 0 && <Button size="small" onClick={() => onChange([])}>Quitar todos</Button>}
                </Box>
                {resumen.length === 0 ? (
                    <Typography variant="body2" sx={{ color: tokens.text3 }}>Aún no eliges cursos. Marca un curso completo o abre sus secciones.</Typography>
                ) : (
                    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                        {resumen.map((r, i) => (
                            <Box component="li" key={r.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, borderTop: i ? `1px solid ${tokens.border}` : 0 }}>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="body2" fontWeight={500}>{r.titulo}</Typography>
                                    <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>{r.detalle}</Typography>
                                </Box>
                                <Button size="small" aria-label={`Quitar ${r.titulo}`} onClick={() => onChange(sel.filter((s) => s.idCurso !== r.id))}>Quitar</Button>
                            </Box>
                        ))}
                    </Box>
                )}
            </Box>
        </Box>
    );
};

const checkSx = { p: 0, flex: 'none' } as const;
