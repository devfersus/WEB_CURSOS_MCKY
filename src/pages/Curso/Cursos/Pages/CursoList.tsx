import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import InputAdornment from '@mui/material/InputAdornment';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import type { ICurso, ICursosData } from '../../interface/ICurso.interface';
import { colorThumb, formatDuracion, formatFecha } from '../../utils/cursoUtils';
import { ChipNeutro, ChipPublicado, EncabezadoPagina } from '../../components/CursoUi';

interface Props {
    data        : ICursosData;
    onNuevo     : () => void;
    onEditar    : (curso: ICurso) => void;
    onSecciones : (curso: ICurso) => void;
    onDesactivar: (curso: ICurso) => void;
}

type FiltroEstado = 'todos' | 'publicado' | 'borrador';

const Inactivo = () => (
    <Typography component="span" variant="body2" sx={{ color: '#9A4A00' }}>— <small>(inactivo)</small></Typography>
);

export const CursoList = ({ data, onNuevo, onEditar, onSecciones, onDesactivar }: Props) => {
    const [q, setQ] = useState('');
    const [fCategoria, setFCategoria] = useState('');
    const [fNivel, setFNivel] = useState('');
    const [fEstado, setFEstado] = useState<FiltroEstado>('todos');

    // Los nombres se cruzan con los combos (solo activos): si no está, el registro asociado está inactivo.
    const mapas = useMemo(() => ({
        categoria : new Map(data.categorias.map((c) => [c.id, c.descripcion])),
        nivel     : new Map(data.niveles.map((n) => [n.id, n.descripcion])),
        instructor: new Map(data.instructores.map((i) => [i.id, i.descripcion])),
    }), [data]);

    const filas = useMemo(() => {
        const texto = q.trim().toLowerCase();
        return data.cursos.filter((c) =>
            (!texto || c.titulo.toLowerCase().includes(texto) || c.slug.includes(texto)) &&
            (!fCategoria || c.idCategoria === fCategoria) &&
            (!fNivel || c.idNivelCurso === fNivel) &&
            (fEstado === 'todos' || (fEstado === 'publicado') === c.publicado),
        );
    }, [data.cursos, q, fCategoria, fNivel, fEstado]);

    const publicados = data.cursos.filter((c) => c.publicado).length;
    const minutos = data.cursos.reduce((s, c) => s + (c.duracionTotalMin || 0), 0);
    const stats = [
        { label: 'Cursos activos', value: data.cursos.length },
        { label: 'Publicados', value: publicados },
        { label: 'Borradores', value: data.cursos.length - publicados },
        { label: 'Horas de contenido', value: `${Math.round(minutos / 60)} h` },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo="Cursos"
                subtitulo="Solo se listan cursos activos."
                acciones={<Button variant="contained" size="large" startIcon={<AddIcon />} onClick={onNuevo}>Nuevo curso</Button>}
            />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
                {stats.map((s) => (
                    <Paper key={s.label} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                        <Typography variant="caption" color="text.secondary">{s.label}</Typography>
                        <Typography variant="h5" fontWeight={600}>{s.value}</Typography>
                    </Paper>
                ))}
            </Box>

            <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2, borderBottom: 1, borderColor: 'divider', alignItems: 'center' }}>
                    <TextField
                        size="small" placeholder="Buscar por título o slug" value={q} onChange={(e) => setQ(e.target.value)}
                        sx={{ flex: '1 1 260px' }}
                        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
                    />
                    <TextField select size="small" label="Categoría" value={fCategoria} onChange={(e) => setFCategoria(e.target.value)} sx={{ minWidth: 160 }}>
                        <MenuItem value="">Todas</MenuItem>
                        {data.categorias.map((c) => <MenuItem key={c.id} value={c.id}>{c.descripcion}</MenuItem>)}
                    </TextField>
                    <TextField select size="small" label="Nivel" value={fNivel} onChange={(e) => setFNivel(e.target.value)} sx={{ minWidth: 140 }}>
                        <MenuItem value="">Todos</MenuItem>
                        {data.niveles.map((n) => <MenuItem key={n.id} value={n.id}>{n.descripcion}</MenuItem>)}
                    </TextField>
                    <TextField select size="small" label="Estado" value={fEstado} onChange={(e) => setFEstado(e.target.value as FiltroEstado)} sx={{ minWidth: 140 }}>
                        <MenuItem value="todos">Todos</MenuItem>
                        <MenuItem value="publicado">Publicado</MenuItem>
                        <MenuItem value="borrador">Borrador</MenuItem>
                    </TextField>
                </Box>

                <TableContainer>
                    <Table sx={{ minWidth: 980 }}>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#FAFBFC', '& th': { color: 'text.secondary', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' } }}>
                                <TableCell>Curso</TableCell>
                                <TableCell>Categoría</TableCell>
                                <TableCell>Nivel</TableCell>
                                <TableCell>Instructor</TableCell>
                                <TableCell>Duración</TableCell>
                                <TableCell>Estado</TableCell>
                                <TableCell align="right">Acciones</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filas.map((c) => {
                                const categoria = mapas.categoria.get(c.idCategoria);
                                const nivel = mapas.nivel.get(c.idNivelCurso);
                                const instructor = mapas.instructor.get(c.idInstructor);
                                return (
                                    <TableRow key={c.idCurso} hover>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                                <Box aria-hidden sx={{
                                                    width: 56, height: 40, borderRadius: 1.5, flex: 'none',
                                                    bgcolor: colorThumb(c.slug),
                                                    backgroundImage: c.imagenUrl ? `url("${c.imagenUrl}")` : undefined,
                                                    backgroundSize: 'cover', backgroundPosition: 'center',
                                                }} />
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography variant="body2" fontWeight={600}>{c.titulo}</Typography>
                                                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>/{c.slug}</Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>{categoria ?? <Inactivo />}</TableCell>
                                        <TableCell>{nivel ? <ChipNeutro label={nivel} /> : <Inactivo />}</TableCell>
                                        <TableCell>{instructor ?? <Inactivo />}</TableCell>
                                        <TableCell>{formatDuracion(c.duracionTotalMin)}</TableCell>
                                        <TableCell>
                                            <ChipPublicado publicado={c.publicado} />
                                            {c.publicado && c.fechaPublicacion && (
                                                <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
                                                    Publicado {formatFecha(c.fechaPublicacion)}
                                                </Typography>
                                            )}
                                        </TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Button size="small" onClick={() => onEditar(c)}>Editar</Button>
                                            <Button size="small" onClick={() => onSecciones(c)}>Secciones</Button>
                                            <Button size="small" color="error" onClick={() => onDesactivar(c)}>Desactivar</Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                            {filas.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                                        {data.cursos.length === 0 ? 'Aún no hay cursos registrados.' : 'Ningún curso coincide con los filtros.'}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Box sx={{ px: 2, py: 1.5, borderTop: 1, borderColor: 'divider' }}>
                    <Typography variant="caption" color="text.secondary">
                        {filas.length} de {data.cursos.length} cursos activos
                    </Typography>
                </Box>
            </Paper>
        </>
    );
};
