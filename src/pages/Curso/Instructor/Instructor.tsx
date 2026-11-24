import { use, useMemo, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import VerifiedIcon from '@mui/icons-material/Verified';
import type { IInstructor, IInstructorBody } from '../interface/ICurso.interface';
import type { IInstructoresData } from '../api/curso.actions';
import { getInstructoresData } from '../api/curso.actions';
import { desactivar, instructorApi } from '../api/CursoApi';
import { mensajeError, opcional } from '../utils/cursoUtils';
import { ChipActivo, ConfirmarDesactivar, EncabezadoPagina, FilaSwitch } from '../components/CursoUi';

interface Props {
    getInstructores: Promise<IInstructoresData>;
}

const VACIO: IInstructorBody = {
    idUsuario: '', tituloProfesional: '', especialidad: '', numeroColegiatura: '',
    biografiaCorta: '', biografia: '', fotoUrl: '', linkedinUrl: '', portafolioUrl: '',
    aniosExperiencia: null, verificado: false, activo: true,
};

const Instructores = ({ getInstructores }: Props) => {
    const inicial = use(getInstructores);
    const [instructores, setInstructores] = useState<IInstructor[]>(inicial.instructores);
    const [usuarios, setUsuarios] = useState(inicial.usuarios);
    const [form, setForm] = useState<{ id: string | null; datos: IInstructorBody } | null>(null);
    const [aDesactivar, setADesactivar] = useState<IInstructor | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const nombrePorUsuario = useMemo(() => new Map(usuarios.map((u) => [u.id, u.nombre])), [usuarios]);
    const nombre = (idUsuario: string) => nombrePorUsuario.get(idUsuario) ?? 'Usuario no disponible';

    const recargar = async () => {
        const d = await getInstructoresData();
        setInstructores(d.instructores);
        setUsuarios(d.usuarios);
    };

    const abrirEditar = async (i: IInstructor) => {
        setError(null);
        try {
            setForm({ id: i.idInstructor, datos: await instructorApi.obtener(i.idInstructor) });
        } catch (e) {
            setError(mensajeError(e, 'No se pudo cargar el instructor.'));
        }
    };

    const set = <K extends keyof IInstructorBody>(k: K, v: IInstructorBody[K]) =>
        setForm((f) => (f ? { ...f, datos: { ...f.datos, [k]: v } } : f));

    // Usuarios disponibles: activos y que aún no son instructores (más el actual al editar).
    const idEditando = form?.id ?? null;
    const idUsuarioActual = form?.datos.idUsuario ?? '';
    const opcionesUsuario = useMemo(() => {
        const usados = new Set(instructores.filter((i) => i.idInstructor !== idEditando).map((i) => i.idUsuario));
        return usuarios.filter((u) => (u.activo && !usados.has(u.id)) || u.id === idUsuarioActual);
    }, [usuarios, instructores, idEditando, idUsuarioActual]);

    const guardar = async (e: FormEvent) => {
        e.preventDefault();
        if (!form) return;
        const d = form.datos;
        const anios = d.aniosExperiencia === null || String(d.aniosExperiencia) === '' ? null : Number(d.aniosExperiencia);
        const body: IInstructorBody = {
            idUsuario        : d.idUsuario,
            tituloProfesional: opcional(d.tituloProfesional),
            especialidad     : opcional(d.especialidad),
            numeroColegiatura: opcional(d.numeroColegiatura),
            biografiaCorta   : opcional(d.biografiaCorta),
            biografia        : opcional(d.biografia),
            fotoUrl          : opcional(d.fotoUrl),
            linkedinUrl      : opcional(d.linkedinUrl),
            portafolioUrl    : opcional(d.portafolioUrl),
            aniosExperiencia : anios,
            verificado       : d.verificado,
            activo           : d.activo,
        };
        if (!body.idUsuario) return setError('El usuario es obligatorio.');
        if (anios !== null && (!Number.isInteger(anios) || anios < 0)) return setError('Los años de experiencia deben ser un entero ≥ 0.');

        setGuardando(true);
        setError(null);
        try {
            if (form.id) await instructorApi.actualizar(form.id, body);
            else await instructorApi.registrar(body);
            await recargar();
            setForm(null);
        } catch (err) {
            setError(mensajeError(err, 'No se pudo guardar el instructor.'));
        } finally {
            setGuardando(false);
        }
    };

    return (
        <>
            <EncabezadoPagina
                titulo="Instructores"
                subtitulo="Solo se listan instructores activos."
                acciones={
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setError(null); setForm({ id: null, datos: { ...VACIO } }); }}>
                        Nuevo instructor
                    </Button>
                }
            />

            {error && !form && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Instructor</TableCell>
                            <TableCell>Especialidad</TableCell>
                            <TableCell>Experiencia</TableCell>
                            <TableCell>Verificado</TableCell>
                            <TableCell>Estado</TableCell>
                            <TableCell align="right">Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {instructores.map((i) => (
                            <TableRow key={i.idInstructor} hover>
                                <TableCell>
                                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                        <Avatar src={i.fotoUrl ?? undefined} sx={{ width: 36, height: 36 }}>{nombre(i.idUsuario).charAt(0)}</Avatar>
                                        <Box>
                                            <Typography variant="body2" fontWeight={600}>{nombre(i.idUsuario)}</Typography>
                                            <Typography variant="caption" color="text.secondary">{i.tituloProfesional}</Typography>
                                        </Box>
                                    </Box>
                                </TableCell>
                                <TableCell>{i.especialidad}</TableCell>
                                <TableCell>{i.aniosExperiencia != null ? `${i.aniosExperiencia} años` : '—'}</TableCell>
                                <TableCell>
                                    {i.verificado
                                        ? <Chip size="small" icon={<VerifiedIcon />} label="Verificado" color="primary" variant="outlined" />
                                        : <Typography variant="caption" color="text.secondary">No</Typography>}
                                </TableCell>
                                <TableCell><ChipActivo activo={i.activo} /></TableCell>
                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    <Button size="small" onClick={() => abrirEditar(i)}>Editar</Button>
                                    <Button size="small" color="error" onClick={() => setADesactivar(i)}>Desactivar</Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {instructores.length === 0 && (
                            <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>No hay instructores registrados.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={form !== null} onClose={guardando ? undefined : () => setForm(null)} maxWidth="md" fullWidth>
                {form && (
                    <Box component="form" onSubmit={guardar}>
                        <DialogTitle>{form.id ? 'Editar instructor' : 'Nuevo instructor'}</DialogTitle>
                        <DialogContent sx={{ pt: '8px !important' }}>
                            {guardando && <LinearProgress sx={{ mb: 2 }} />}
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                                <TextField select label="Usuario *" value={form.datos.idUsuario} onChange={(e) => set('idUsuario', e.target.value)}
                                    helperText="Un usuario solo puede ser instructor una vez" sx={{ gridColumn: { sm: '1 / -1' } }}>
                                    <MenuItem value="" disabled>Selecciona…</MenuItem>
                                    {opcionesUsuario.map((u) => (
                                        <MenuItem key={u.id} value={u.id}>{u.nombre}{!u.activo && ' (inactivo)'}</MenuItem>
                                    ))}
                                </TextField>
                                <TextField label="Título profesional" value={form.datos.tituloProfesional ?? ''} onChange={(e) => set('tituloProfesional', e.target.value)}
                                    slotProps={{ htmlInput: { maxLength: 150 } }} />
                                <TextField label="Especialidad" value={form.datos.especialidad ?? ''} onChange={(e) => set('especialidad', e.target.value)}
                                    slotProps={{ htmlInput: { maxLength: 150 } }} />
                                <TextField label="N° de colegiatura" value={form.datos.numeroColegiatura ?? ''} onChange={(e) => set('numeroColegiatura', e.target.value)}
                                    slotProps={{ htmlInput: { maxLength: 20 } }} />
                                <TextField label="Años de experiencia" type="number" value={form.datos.aniosExperiencia ?? ''}
                                    onChange={(e) => set('aniosExperiencia', e.target.value === '' ? null : Number(e.target.value))}
                                    slotProps={{ htmlInput: { min: 0 } }} />
                                <TextField label="Biografía corta" value={form.datos.biografiaCorta ?? ''} onChange={(e) => set('biografiaCorta', e.target.value)}
                                    multiline rows={2} slotProps={{ htmlInput: { maxLength: 300 } }} helperText={`${(form.datos.biografiaCorta ?? '').length}/300`}
                                    sx={{ gridColumn: { sm: '1 / -1' } }} />
                                <TextField label="Biografía" value={form.datos.biografia ?? ''} onChange={(e) => set('biografia', e.target.value)}
                                    multiline rows={5} slotProps={{ htmlInput: { maxLength: 10000 } }} helperText={`${(form.datos.biografia ?? '').length}/10000`}
                                    sx={{ gridColumn: { sm: '1 / -1' } }} />
                                <TextField label="URL de foto" type="url" value={form.datos.fotoUrl ?? ''} onChange={(e) => set('fotoUrl', e.target.value)}
                                    slotProps={{ htmlInput: { maxLength: 500 } }} />
                                <TextField label="LinkedIn" type="url" value={form.datos.linkedinUrl ?? ''} onChange={(e) => set('linkedinUrl', e.target.value)}
                                    slotProps={{ htmlInput: { maxLength: 500 } }} />
                                <TextField label="Portafolio" type="url" value={form.datos.portafolioUrl ?? ''} onChange={(e) => set('portafolioUrl', e.target.value)}
                                    slotProps={{ htmlInput: { maxLength: 500 } }} sx={{ gridColumn: { sm: '1 / -1' } }} />
                                <FilaSwitch titulo="Verificado" checked={form.datos.verificado} onChange={(v) => set('verificado', v)} />
                                <FilaSwitch titulo="Activo" checked={form.datos.activo} onChange={(v) => set('activo', v)} color="success" />
                            </Box>
                            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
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
                nombre={aDesactivar ? nombre(aDesactivar.idUsuario) : ''}
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await desactivar(instructorApi, aDesactivar!.idInstructor);
                    await recargar();
                }}
            />
        </>
    );
};

export default Instructores;
