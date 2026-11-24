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
import Avatar from '@mui/material/Avatar';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import type { ICategoriaCurso, ICategoriaCursoBody } from '../interface/ICurso.interface';
import { categoriaCursoApi, desactivar } from '../api/CursoApi';
import { mensajeError, opcional, slugify, SLUG_REGEX } from '../utils/cursoUtils';
import { ChipActivo, ConfirmarDesactivar, EncabezadoPagina, FilaSwitch } from '../components/CursoUi';

interface Props {
    getCategorias: Promise<ICategoriaCurso[]>;
}

const VACIO: ICategoriaCursoBody = { nombre: '', slug: '', descripcion: '', iconoUrl: '', orden: 1, activo: true };

interface FormState {
    id         : string | null;
    datos      : ICategoriaCursoBody;
    slugTocado : boolean;
}

const CategoriasCurso = ({ getCategorias }: Props) => {
    const [categorias, setCategorias] = useState<ICategoriaCurso[]>(use(getCategorias));
    const [form, setForm] = useState<FormState | null>(null);
    const [aDesactivar, setADesactivar] = useState<ICategoriaCurso | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const recargar = async () => setCategorias(await categoriaCursoApi.listar());

    const abrirNuevo = () => {
        const siguiente = categorias.reduce((m, c) => Math.max(m, c.orden), 0) + 1;
        setError(null);
        setForm({ id: null, datos: { ...VACIO, orden: siguiente }, slugTocado: false });
    };

    const abrirEditar = async (c: ICategoriaCurso) => {
        setError(null);
        try {
            const d = await categoriaCursoApi.obtener(c.idCategoria);
            setForm({ id: c.idCategoria, datos: d, slugTocado: true });
        } catch (e) {
            setError(mensajeError(e, 'No se pudo cargar la categoría.'));
        }
    };

    const set = <K extends keyof ICategoriaCursoBody>(k: K, v: ICategoriaCursoBody[K]) =>
        setForm((f) => (f ? { ...f, datos: { ...f.datos, [k]: v } } : f));

    const onNombre = (v: string) =>
        setForm((f) => (f ? { ...f, datos: { ...f.datos, nombre: v, slug: f.slugTocado ? f.datos.slug : slugify(v) } } : f));

    const guardar = async (e: FormEvent) => {
        e.preventDefault();
        if (!form) return;
        const d = form.datos;
        const body: ICategoriaCursoBody = {
            nombre     : d.nombre.trim(),
            slug       : d.slug.trim().toLowerCase(),
            descripcion: opcional(d.descripcion),
            iconoUrl   : opcional(d.iconoUrl),
            orden      : Number(d.orden),
            activo     : d.activo,
        };
        if (!body.nombre) return setError('El nombre es obligatorio.');
        if (!SLUG_REGEX.test(body.slug)) return setError('El slug solo admite minúsculas, números y guiones simples.');
        if (!(body.orden > 0)) return setError('El orden debe ser mayor que 0.');

        setGuardando(true);
        setError(null);
        try {
            if (form.id) await categoriaCursoApi.actualizar(form.id, body);
            else await categoriaCursoApi.registrar(body);
            await recargar();
            setForm(null);
        } catch (err) {
            setError(mensajeError(err, 'No se pudo guardar la categoría.'));
        } finally {
            setGuardando(false);
        }
    };

    const slugInvalido = !!form?.datos.slug && !SLUG_REGEX.test(form.datos.slug);

    return (
        <>
            <EncabezadoPagina
                titulo="Categorías"
                subtitulo="Solo se listan categorías activas, ordenadas por orden."
                acciones={<Button variant="contained" startIcon={<AddIcon />} onClick={abrirNuevo}>Nueva categoría</Button>}
            />

            {error && !form && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Orden</TableCell>
                            <TableCell>Categoría</TableCell>
                            <TableCell>Descripción</TableCell>
                            <TableCell>Estado</TableCell>
                            <TableCell align="right">Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {categorias.map((c) => (
                            <TableRow key={c.idCategoria} hover>
                                <TableCell>{c.orden}</TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                        <Avatar src={c.iconoUrl ?? undefined} variant="rounded" sx={{ width: 32, height: 32, fontSize: 14 }}>
                                            {c.nombre.charAt(0)}
                                        </Avatar>
                                        <Box>
                                            <Typography variant="body2" fontWeight={600}>{c.nombre}</Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>/{c.slug}</Typography>
                                        </Box>
                                    </Box>
                                </TableCell>
                                <TableCell sx={{ maxWidth: 360, color: 'text.secondary' }}>{c.descripcion}</TableCell>
                                <TableCell><ChipActivo activo={c.activo} /></TableCell>
                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    <Button size="small" onClick={() => abrirEditar(c)}>Editar</Button>
                                    <Button size="small" color="error" onClick={() => setADesactivar(c)}>Desactivar</Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {categorias.length === 0 && (
                            <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>No hay categorías registradas.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={form !== null} onClose={guardando ? undefined : () => setForm(null)} maxWidth="sm" fullWidth>
                {form && (
                    <Box component="form" onSubmit={guardar}>
                        <DialogTitle>{form.id ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
                        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
                            {guardando && <LinearProgress />}
                            <TextField label="Nombre *" value={form.datos.nombre} onChange={(e) => onNombre(e.target.value)}
                                slotProps={{ htmlInput: { maxLength: 100 } }} helperText="Máx. 100 · único" autoFocus />
                            <TextField label="Slug *" value={form.datos.slug}
                                onChange={(e) => setForm({ ...form, slugTocado: true, datos: { ...form.datos, slug: e.target.value.toLowerCase() } })}
                                slotProps={{ htmlInput: { maxLength: 120, style: { fontFamily: 'monospace' } } }}
                                error={slugInvalido}
                                helperText={slugInvalido ? 'Formato inválido: usa minúsculas, números y guiones simples' : 'Se sugiere desde el nombre; puedes editarlo'} />
                            <TextField label="Descripción" value={form.datos.descripcion ?? ''} onChange={(e) => set('descripcion', e.target.value)}
                                multiline rows={3} slotProps={{ htmlInput: { maxLength: 500 } }} helperText={`${(form.datos.descripcion ?? '').length}/500`} />
                            <TextField label="URL del ícono" type="url" value={form.datos.iconoUrl ?? ''} onChange={(e) => set('iconoUrl', e.target.value)}
                                slotProps={{ htmlInput: { maxLength: 500 } }} helperText="Opcional · máx. 500" />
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
                nombre={aDesactivar?.nombre ?? ''}
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await desactivar(categoriaCursoApi, aDesactivar!.idCategoria);
                    await recargar();
                }}
            />
        </>
    );
};

export default CategoriasCurso;
