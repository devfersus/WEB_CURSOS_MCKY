import { use, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import AddIcon from '@mui/icons-material/Add';
import type { INivelCurso, INivelCursoBody } from '../interface/ICurso.interface';
import { desactivar, nivelCursoApi } from '../api/CursoApi';
import { mensajeError } from '../utils/cursoUtils';
import { ChipActivo, ConfirmarDesactivar, EncabezadoPagina, FilaSwitch } from '../components/CursoUi';

interface Props {
    getNiveles: Promise<INivelCurso[]>;
}

const VACIO: INivelCursoBody = { codigo: '', descripcion: '', orden: 1, activo: true };

const NivelesCurso = ({ getNiveles }: Props) => {
    const [niveles, setNiveles] = useState<INivelCurso[]>(use(getNiveles));
    const [form, setForm] = useState<{ id: string | null; datos: INivelCursoBody } | null>(null);
    const [aDesactivar, setADesactivar] = useState<INivelCurso | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const recargar = async () => setNiveles(await nivelCursoApi.listar());

    const abrirNuevo = () => {
        const siguiente = niveles.reduce((m, n) => Math.max(m, n.orden), 0) + 1;
        setError(null);
        setForm({ id: null, datos: { ...VACIO, orden: siguiente } });
    };

    const abrirEditar = async (n: INivelCurso) => {
        setError(null);
        try {
            setForm({ id: n.idNivelCurso, datos: await nivelCursoApi.obtener(n.idNivelCurso) });
        } catch (e) {
            setError(mensajeError(e, 'No se pudo cargar el nivel.'));
        }
    };

    const set = <K extends keyof INivelCursoBody>(k: K, v: INivelCursoBody[K]) =>
        setForm((f) => (f ? { ...f, datos: { ...f.datos, [k]: v } } : f));

    const guardar = async (e: FormEvent) => {
        e.preventDefault();
        if (!form) return;
        const d = form.datos;
        const body: INivelCursoBody = { ...d, codigo: d.codigo.trim(), descripcion: d.descripcion.trim(), orden: Number(d.orden) };
        if (!body.codigo) return setError('El código es obligatorio.');
        if (!body.descripcion) return setError('La descripción es obligatoria.');
        if (!(body.orden > 0)) return setError('El orden debe ser mayor que 0.');

        setGuardando(true);
        setError(null);
        try {
            if (form.id) await nivelCursoApi.actualizar(form.id, body);
            else await nivelCursoApi.registrar(body);
            await recargar();
            setForm(null);
        } catch (err) {
            setError(mensajeError(err, 'No se pudo guardar el nivel.'));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <>
            <EncabezadoPagina
                titulo="Niveles de curso"
                subtitulo="Solo se listan niveles activos, ordenados por orden."
                acciones={<Button variant="contained" startIcon={<AddIcon />} onClick={abrirNuevo}>Nuevo nivel</Button>}
            />

            {error && !form && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Orden</TableCell>
                            <TableCell>Código</TableCell>
                            <TableCell>Descripción</TableCell>
                            <TableCell>Estado</TableCell>
                            <TableCell align="right">Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {niveles.map((n) => (
                            <TableRow key={n.idNivelCurso} hover>
                                <TableCell>{n.orden}</TableCell>
                                <TableCell sx={{ fontFamily: 'monospace' }}>{n.codigo}</TableCell>
                                <TableCell>{n.descripcion}</TableCell>
                                <TableCell><ChipActivo activo={n.activo} /></TableCell>
                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    <Button size="small" onClick={() => abrirEditar(n)}>Editar</Button>
                                    <Button size="small" color="error" onClick={() => setADesactivar(n)}>Desactivar</Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {niveles.length === 0 && (
                            <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>No hay niveles registrados.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={form !== null} onClose={guardando ? undefined : () => setForm(null)} maxWidth="xs" fullWidth>
                {form && (
                    <Box component="form" onSubmit={guardar}>
                        <DialogTitle>{form.id ? 'Editar nivel' : 'Nuevo nivel'}</DialogTitle>
                        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
                            {guardando && <LinearProgress />}
                            <TextField label="Código *" value={form.datos.codigo} onChange={(e) => set('codigo', e.target.value)}
                                slotProps={{ htmlInput: { maxLength: 20 } }} helperText="Máx. 20 · único" autoFocus />
                            <TextField label="Descripción *" value={form.datos.descripcion} onChange={(e) => set('descripcion', e.target.value)}
                                slotProps={{ htmlInput: { maxLength: 100 } }} helperText="Máx. 100 · único" />
                            <TextField label="Orden *" type="number" value={form.datos.orden} onChange={(e) => set('orden', Number(e.target.value))}
                                slotProps={{ htmlInput: { min: 1 } }} helperText="Entero mayor que 0" />
                            <FilaSwitch titulo="Activo" checked={form.datos.activo} onChange={(v) => set('activo', v)} color="success" />
                            {error && <Alert severity="error">{error}</Alert>}
                        </DialogContent>
                        <DialogActions>
                            <Button color="inherit" onClick={() => setForm(null)} disabled={guardando}>Cancelar</Button>
                            <Button type="submit" variant="contained" disabled={guardando}>{form.id ? 'Guardar cambios' : 'Registrar'}</Button>
                        </DialogActions>
                    </Box>
                )}
            </Dialog>

            <ConfirmarDesactivar
                abierto={aDesactivar !== null}
                nombre={aDesactivar?.descripcion ?? ''}
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await desactivar(nivelCursoApi, aDesactivar!.idNivelCurso);
                    await recargar();
                }}
            />
        </>
    );
};

export default NivelesCurso;
