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
import type { IComboItem, ICurso, ICursosData } from '../../interface/ICurso.interface';
import { formatDuracion, formatFecha } from '../../utils/cursoUtils';
import { EncabezadoPagina, EstadoPunto, EstadoVacio, Inactivo, MenuAcciones, Pagina, Ruta } from '../../../../shared/ui/ui';
import { tokens } from '../../../../shared/theme/theme';

interface Props {
    data        : ICursosData;
    onNuevo     : () => void;
    onEditar    : (curso: ICurso) => void;
    onSecciones : (curso: ICurso) => void;
    onDesactivar: (curso: ICurso) => void;
}

type FiltroEstado = '' | 'pub' | 'bor';

/** Select de filtro con la opción "Todas…" visible cuando está vacío. */
const Filtro = ({ etiqueta, todos, value, onChange, opciones }: {
    etiqueta: string; todos: string; value: string; onChange: (v: string) => void; opciones: { value: string; label: string }[];
}) => (
    <TextField select value={value} onChange={(e) => onChange(e.target.value)} sx={{ minWidth: 190 }}
        slotProps={{ select: { displayEmpty: true, inputProps: { 'aria-label': etiqueta } } }}>
        <MenuItem value="">{todos}</MenuItem>
        {opciones.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
    </TextField>
);

const aOpciones = (combo: IComboItem[]) => combo.map((c) => ({ value: c.id, label: c.descripcion }));

export const CursoList = ({ data, onNuevo, onEditar, onSecciones, onDesactivar }: Props) => {
    const [q, setQ] = useState('');
    const [fCat, setFCat] = useState('');
    const [fNiv, setFNiv] = useState('');
    const [fEst, setFEst] = useState<FiltroEstado>('');

    // Los nombres se cruzan con los combos (solo activos): si el id no está, el registro asociado está inactivo.
    const mapas = useMemo(() => ({
        categoria : new Map(data.categorias.map((c) => [c.id, c.descripcion])),
        nivel     : new Map(data.niveles.map((n) => [n.id, n.descripcion])),
        instructor: new Map(data.instructores.map((i) => [i.id, i.descripcion])),
    }), [data]);

    const filas = useMemo(() => {
        const texto = q.trim().toLowerCase();
        return data.cursos.filter((c) =>
            (!texto || c.titulo.toLowerCase().includes(texto) || c.slug.includes(texto)) &&
            (!fCat || c.idCategoria === fCat) &&
            (!fNiv || c.idNivelCurso === fNiv) &&
            (!fEst || (fEst === 'pub') === c.publicado),
        );
    }, [data.cursos, q, fCat, fNiv, fEst]);

    const hayFiltros = !!(q || fCat || fNiv || fEst);
    const limpiar = () => { setQ(''); setFCat(''); setFNiv(''); setFEst(''); };

    return (
        <Pagina>
            <Ruta items={[{ label: 'Maestros' }, { label: 'Cursos' }]} />
            <Box sx={{ mt: -1.5 }}>
                <EncabezadoPagina
                    titulo="Cursos"
                    subtitulo="Crea y administra los cursos que verán los alumnos."
                    accion={<Button variant="contained" startIcon={<AddIcon />} onClick={onNuevo}>Nuevo curso</Button>}
                />
            </Box>

            <Paper variant="outlined">
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2, borderBottom: `1px solid ${tokens.border}` }}>
                    <TextField
                        type="search" placeholder="Buscar por título" value={q} onChange={(e) => setQ(e.target.value)}
                        sx={{ flex: '1 1 280px' }}
                        slotProps={{
                            htmlInput: { 'aria-label': 'Buscar cursos' },
                            input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: tokens.text3 }} /></InputAdornment> },
                        }}
                    />
                    <Filtro etiqueta="Categoría" todos="Todas las categorías" value={fCat} onChange={setFCat} opciones={aOpciones(data.categorias)} />
                    <Filtro etiqueta="Nivel" todos="Todos los niveles" value={fNiv} onChange={setFNiv} opciones={aOpciones(data.niveles)} />
                    <Filtro etiqueta="Estado" todos="Todos los estados" value={fEst} onChange={(v) => setFEst(v as FiltroEstado)}
                        opciones={[{ value: 'pub', label: 'Publicado' }, { value: 'bor', label: 'Borrador' }]} />
                </Box>

                <TableContainer>
                    <Table sx={{ minWidth: 900 }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>Curso</TableCell>
                                <TableCell>Categoría</TableCell>
                                <TableCell>Nivel</TableCell>
                                <TableCell>Instructor</TableCell>
                                <TableCell>Duración</TableCell>
                                <TableCell>Estado</TableCell>
                                <TableCell align="right"><Box component="span" sx={visuallyHidden}>Acciones</Box></TableCell>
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
                                            <Typography variant="body2" fontWeight={500}>{c.titulo}</Typography>
                                            <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>{c.slug}</Typography>
                                        </TableCell>
                                        <TableCell sx={{ color: tokens.textMuted }}>{categoria ?? <Inactivo />}</TableCell>
                                        <TableCell sx={{ color: tokens.textMuted }}>{nivel ?? <Inactivo />}</TableCell>
                                        <TableCell sx={{ color: tokens.textMuted }}>{instructor ?? <Inactivo />}</TableCell>
                                        <TableCell sx={{ color: tokens.textMuted, whiteSpace: 'nowrap' }}>{formatDuracion(c.duracionTotalMin)}</TableCell>
                                        <TableCell>
                                            <EstadoPunto texto={c.publicado ? 'Publicado' : 'Borrador'} color={c.publicado ? 'verde' : 'gris'} />
                                            <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>
                                                {c.publicado ? (c.fechaPublicacion ? `desde ${formatFecha(c.fechaPublicacion)}` : '') : 'Sin publicar'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap', py: 1 }}>
                                            <Button onClick={() => onEditar(c)}>Editar</Button>
                                            <MenuAcciones acciones={[
                                                { label: 'Gestionar secciones', onClick: () => onSecciones(c) },
                                                { label: 'Desactivar curso', onClick: () => onDesactivar(c), peligro: true },
                                            ]} />
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                            {filas.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} sx={{ borderBottom: 0 }}>
                                        {hayFiltros ? (
                                            <EstadoVacio titulo="No hay cursos que coincidan" texto="Prueba con otro término o quita los filtros."
                                                accion={<Button variant="outlined" onClick={limpiar}>Quitar filtros</Button>} />
                                        ) : (
                                            <EstadoVacio titulo="Aún no hay cursos" texto="Crea el primero con el botón “Nuevo curso”." />
                                        )}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Box sx={{ px: 2, py: 1.5, borderTop: `1px solid ${tokens.border}`, fontSize: 13, color: tokens.text3 }}>
                    Mostrando {filas.length} de {data.cursos.length} cursos activos
                </Box>
            </Paper>
        </Pagina>
    );
};

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } as const;
