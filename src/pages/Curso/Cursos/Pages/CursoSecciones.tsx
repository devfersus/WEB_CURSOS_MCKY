import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import LinearProgress from '@mui/material/LinearProgress';
import type { IComboItem, ICursoDetalle, ISeccion, ISeccionBody } from '../../interface/ICurso.interface';
import { cursoApi, seccionApi } from '../../api/CursoApi';
import { colorThumb, formatDuracion, mensajeError, opcional } from '../../utils/cursoUtils';
import { ChipNeutro, ChipPublicado, ConfirmarDesactivar, FilaSwitch } from '../../components/CursoUi';
import { CursoTabs } from '../../components/CursoTabs';

interface Props {
    idCurso     : string;
    categorias  : IComboItem[];
    niveles     : IComboItem[];
    instructores: IComboItem[];
    onVolver    : () => void;
    onDatos     : () => void;
}

interface FormSeccion {
    idSeccion  : string | null;
    titulo     : string;
    descripcion: string;
    orden      : number;
    activo     : boolean;
}

// Hoy el backend responde 500 en validación / duplicado de Secciones: se muestra un mensaje genérico.
const ERROR_GENERICO = 'No se pudo guardar la sección. Revisa que el título no esté vacío ni repetido y que el orden sea mayor que 0.';

/** Formulario vacío con el siguiente orden disponible. */
const formNuevo = (lista: ISeccion[]): FormSeccion => ({
    idSeccion: null, titulo: '', descripcion: '', activo: true,
    orden: lista.reduce((m, s) => Math.max(m, s.orden), 0) + 1,
});

export const CursoSecciones = ({ idCurso, categorias, niveles, instructores, onVolver, onDatos }: Props) => {
    const [curso, setCurso] = useState<ICursoDetalle | null>(null);
    const [secciones, setSecciones] = useState<ISeccion[]>([]);
    const [form, setForm] = useState<FormSeccion>({ idSeccion: null, titulo: '', descripcion: '', orden: 1, activo: true });
    const [aDesactivar, setADesactivar] = useState<ISeccion | null>(null);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);

    const cargarSecciones = useCallback(async () => {
        const lista = await seccionApi.listar({ idCurso });
        setSecciones(lista);
        return lista;
    }, [idCurso]);

    useEffect(() => {
        let activo = true;
        (async () => {
            try {
                const [detalle, lista] = await Promise.all([cursoApi.obtener(idCurso), seccionApi.listar({ idCurso })]);
                if (!activo) return;
                setCurso(detalle);
                setSecciones(lista);
                setForm(formNuevo(lista));
            } catch (e) {
                if (activo) setErrorCarga(mensajeError(e, 'No se pudo cargar el curso.'));
            } finally {
                if (activo) setCargando(false);
            }
        })();
        return () => { activo = false; };
    }, [idCurso]);

    const editar = (s: ISeccion) => {
        setError(null);
        setForm({ idSeccion: s.idSeccion, titulo: s.titulo, descripcion: s.descripcion ?? '', orden: s.orden, activo: s.activo });
    };

    const guardar = async (e: FormEvent) => {
        e.preventDefault();
        const body: ISeccionBody = {
            idCurso,
            titulo     : form.titulo.trim(),
            descripcion: opcional(form.descripcion),
            orden      : Number(form.orden),
            activo     : form.activo,
        };
        if (!body.titulo) return setError('El título es obligatorio.');
        if (!Number.isInteger(body.orden) || body.orden <= 0) return setError('El orden debe ser un entero mayor que 0.');
        if (secciones.some((s) => s.idSeccion !== form.idSeccion && s.titulo.trim().toLowerCase() === body.titulo.toLowerCase())) {
            return setError('Ya existe una sección con ese título en este curso.');
        }

        setGuardando(true);
        setError(null);
        try {
            if (form.idSeccion) await seccionApi.actualizar(form.idSeccion, body);
            else await seccionApi.registrar(body);
            const lista = await cargarSecciones();
            setForm(formNuevo(lista));
        } catch (err) {
            setError(mensajeError(err, ERROR_GENERICO));
        } finally {
            setGuardando(false);
        }
    };

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Skeleton variant="rounded" height={112} />
                <Skeleton variant="rounded" height={320} />
            </Box>
        );
    }

    if (errorCarga || !curso) {
        return (
            <Box>
                <Button onClick={onVolver} sx={{ mb: 2 }}>← Cursos</Button>
                <Alert severity="error">{errorCarga ?? 'El curso no existe.'}</Alert>
            </Box>
        );
    }

    const nombre = (lista: IComboItem[], id: string) => lista.find((o) => o.id === id)?.descripcion ?? '(inactivo)';

    return (
        <Box sx={{ maxWidth: 1240, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Encabezado del curso */}
            <Paper variant="outlined" sx={{ borderRadius: 3, p: 2.5, display: 'flex', flexWrap: 'wrap', gap: 2.5, alignItems: 'center' }}>
                <Box aria-hidden sx={{
                    width: 112, height: 72, borderRadius: 2, flex: 'none', bgcolor: colorThumb(curso.slug),
                    backgroundImage: curso.imagenUrl ? `url("${curso.imagenUrl}")` : undefined,
                    backgroundSize: 'cover', backgroundPosition: 'center',
                }} />
                <Box sx={{ flex: '1 1 320px', minWidth: 0 }}>
                    <Button size="small" onClick={onVolver} sx={{ px: 0, minWidth: 0, textTransform: 'none' }}>← Cursos</Button>
                    <Typography variant="h5" fontWeight={600}>{curso.titulo}</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1, alignItems: 'center' }}>
                        <ChipNeutro label={nombre(categorias, curso.idCategoria)} />
                        <ChipNeutro label={nombre(niveles, curso.idNivelCurso)} />
                        <ChipPublicado publicado={curso.publicado} />
                        <Typography variant="caption" color="text.secondary">
                            {nombre(instructores, curso.idInstructor)} · {formatDuracion(curso.duracionTotalMin)}
                        </Typography>
                    </Box>
                </Box>
                <CursoTabs actual="secciones" onDatos={onDatos} onSecciones={() => {}} />
            </Paper>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-start' }}>
                {/* Lista de secciones */}
                <Paper variant="outlined" sx={{ flex: '999 1 560px', minWidth: 0, borderRadius: 3, overflow: 'hidden' }}>
                    <Box sx={{ px: 2.5, py: 2, borderBottom: 1, borderColor: 'divider' }}>
                        <Typography variant="subtitle1" fontWeight={600}>Secciones ({secciones.length})</Typography>
                    </Box>
                    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                        {secciones.map((s) => (
                            <Box component="li" key={s.idSeccion} sx={{
                                display: 'flex', gap: 2, alignItems: 'flex-start', px: 2.5, py: 2,
                                borderTop: 1, borderColor: '#EDEFF3', '&:first-of-type': { borderTop: 0 },
                                bgcolor: form.idSeccion === s.idSeccion ? '#F5F7FF' : undefined,
                            }}>
                                <Box sx={{
                                    width: 36, height: 36, borderRadius: 2.5, bgcolor: '#EEF2FE', color: 'primary.main',
                                    fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
                                }}>
                                    {s.orden}
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography fontWeight={600}>{s.titulo}</Typography>
                                    {s.descripcion && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{s.descripcion}</Typography>}
                                </Box>
                                <Box sx={{ whiteSpace: 'nowrap' }}>
                                    <Button size="small" onClick={() => editar(s)}>Editar</Button>
                                    <Button size="small" color="error" onClick={() => setADesactivar(s)}>Desactivar</Button>
                                </Box>
                            </Box>
                        ))}
                        {secciones.length === 0 && (
                            <Box component="li" sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                                Este curso aún no tiene secciones. Agrega la primera desde el formulario.
                            </Box>
                        )}
                    </Box>
                </Paper>

                {/* Formulario lateral */}
                <Paper component="form" onSubmit={guardar} variant="outlined"
                    sx={{ flex: '1 1 320px', maxWidth: { md: 400 }, borderRadius: 3, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Typography variant="subtitle1" fontWeight={600}>{form.idSeccion ? 'Editar sección' : 'Nueva sección'}</Typography>
                    {guardando && <LinearProgress />}
                    <TextField label="Título *" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                        placeholder="Ej. Familias paramétricas" slotProps={{ htmlInput: { maxLength: 100 } }} helperText="Máx. 100 · único" />
                    <TextField label="Descripción" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                        multiline rows={3} slotProps={{ htmlInput: { maxLength: 500 } }} helperText={`${form.descripcion.length}/500`} />
                    <TextField label="Orden *" type="number" value={form.orden} onChange={(e) => setForm({ ...form, orden: Number(e.target.value) })}
                        slotProps={{ htmlInput: { min: 1 } }} helperText="Entero mayor que 0" />
                    <FilaSwitch titulo="Activo" checked={form.activo} onChange={(v) => setForm({ ...form, activo: v })} color="success" />
                    {error && <Alert severity="error">{error}</Alert>}
                    <Button type="submit" variant="contained" size="large" disabled={guardando}>
                        {form.idSeccion ? 'Guardar cambios' : 'Agregar sección'}
                    </Button>
                    {form.idSeccion && (
                        <Button color="inherit" onClick={() => { setError(null); setForm(formNuevo(secciones)); }} disabled={guardando}>
                            Cancelar edición
                        </Button>
                    )}
                </Paper>
            </Box>

            <ConfirmarDesactivar
                abierto={aDesactivar !== null}
                nombre={aDesactivar?.titulo ?? ''}
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    const s = aDesactivar!;
                    await seccionApi.actualizar(s.idSeccion, {
                        idCurso: s.idCurso, titulo: s.titulo, descripcion: s.descripcion, orden: s.orden, activo: false,
                    });
                    const lista = await cargarSecciones();
                    if (form.idSeccion === s.idSeccion) setForm(formNuevo(lista));
                }}
            />
        </Box>
    );
};
