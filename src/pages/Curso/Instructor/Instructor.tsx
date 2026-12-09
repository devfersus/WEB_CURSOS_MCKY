import { use, useId, useMemo, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import VerifiedIcon from '@mui/icons-material/Verified';
import type { IInstructor, IInstructorBody } from '../interface/ICurso.interface';
import type { IInstructoresData } from '../api/curso.actions';
import { getInstructoresData } from '../api/curso.actions';
import { desactivar, instructorApi } from '../api/CursoApi';
import { contarErrores, mensajeError, opcional, statusError, type ErroresCampo } from '../utils/cursoUtils';
import { Campo, CampoTexto, ConfirmarDialog, FilaSwitch, Inactivo, MenuAcciones } from '../../../shared/ui/ui';
import { CeldaAcciones, DialogoFormulario, ListadoMaestro } from '../../../shared/ui/maestro';
import { tokens } from '../../../shared/theme/theme';

interface Props {
    getInstructores: Promise<IInstructoresData>;
}

type CampoInstructor = 'idUsuario' | 'aniosExperiencia';

const VACIO: IInstructorBody = {
    idUsuario: '', tituloProfesional: '', especialidad: '', numeroColegiatura: '',
    biografiaCorta: '', biografia: '', fotoUrl: '', linkedinUrl: '', portafolioUrl: '',
    aniosExperiencia: null, verificado: false, activo: true,
};

const Instructores = ({ getInstructores }: Props) => {
    const inicial = use(getInstructores);
    const usuarioId = useId();
    const [instructores, setInstructores] = useState<IInstructor[]>(inicial.instructores);
    const [usuarios, setUsuarios] = useState(inicial.usuarios);
    const [form, setForm] = useState<{ id: string | null; datos: IInstructorBody } | null>(null);
    const [aDesactivar, setADesactivar] = useState<IInstructor | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState<ErroresCampo<CampoInstructor>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [errorLista, setErrorLista] = useState<string | null>(null);

    const usuarioPorId = useMemo(() => new Map(usuarios.map((u) => [u.id, u])), [usuarios]);
    const nombre = (idUsuario: string) => usuarioPorId.get(idUsuario)?.nombre ?? 'Usuario no disponible';

    const recargar = async () => {
        const d = await getInstructoresData();
        setInstructores(d.instructores);
        setUsuarios(d.usuarios);
    };

    const abrir = (id: string | null, datos: IInstructorBody) => { setErrores({}); setErrorGeneral(null); setForm({ id, datos }); };

    const abrirEditar = async (i: IInstructor) => {
        setErrorLista(null);
        try {
            abrir(i.idInstructor, await instructorApi.obtener(i.idInstructor));
        } catch (e) {
            setErrorLista(mensajeError(e, 'No se pudo abrir el instructor. Inténtalo nuevamente.'));
        }
    };

    const set = <K extends keyof IInstructorBody>(k: K, v: IInstructorBody[K]) => {
        setForm((f) => (f ? { ...f, datos: { ...f.datos, [k]: v } } : f));
        setErrores((e) => ({ ...e, [k]: undefined }));
    };

    // Usuarios disponibles: activos y que aún no son instructores (más el actual al editar).
    const idEditando = form?.id ?? null;
    const idUsuarioActual = form?.datos.idUsuario ?? '';
    const opcionesUsuario = useMemo(() => {
        const usados = new Set(instructores.filter((i) => i.idInstructor !== idEditando).map((i) => i.idUsuario));
        return usuarios.filter((u) => (u.activo && !usados.has(u.id)) || u.id === idUsuarioActual);
    }, [usuarios, instructores, idEditando, idUsuarioActual]);

    const guardar = async (ev: FormEvent) => {
        ev.preventDefault();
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
        const e: ErroresCampo<CampoInstructor> = {};
        if (!body.idUsuario) e.idUsuario = 'Elige la persona que será instructor.';
        if (anios !== null && (!Number.isInteger(anios) || anios < 0)) e.aniosExperiencia = 'Usa un número entero (0 o más).';
        setErrores(e);
        setErrorGeneral(null);
        if (contarErrores(e)) return;

        setGuardando(true);
        try {
            if (form.id) await instructorApi.actualizar(form.id, body);
            else await instructorApi.registrar(body);
            await recargar();
            setForm(null);
        } catch (err) {
            const msg = mensajeError(err, 'No se pudo guardar el instructor. Inténtalo nuevamente.');
            if (statusError(err) === 409) setErrores({ idUsuario: msg });
            else setErrorGeneral(msg);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <>
            <ListadoMaestro
                ruta={['Maestros', 'Instructores']}
                titulo="Instructores"
                subtitulo="Personas que dictan los cursos. Cada usuario puede ser instructor una sola vez."
                textoNuevo="Nuevo instructor"
                onNuevo={() => abrir(null, { ...VACIO })}
                encabezados={['Instructor', 'Especialidad', 'Experiencia', '']}
                total={instructores.length}
                nombrePlural="instructores"
                vacio={{ titulo: 'Aún no hay instructores', texto: 'Registra el primero con el botón “Nuevo instructor”.' }}
                error={errorLista && <Alert severity="error" onClose={() => setErrorLista(null)}>{errorLista}</Alert>}
                minWidth={760}
            >
                {instructores.map((i) => {
                    const u = usuarioPorId.get(i.idUsuario);
                    return (
                        <TableRow key={i.idInstructor} hover>
                            <TableCell>
                                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                    <Avatar src={i.fotoUrl ?? undefined} sx={{ width: 36, height: 36, fontSize: 14, bgcolor: tokens.accentSoft, color: tokens.accentHover }}>
                                        {nombre(i.idUsuario).charAt(0)}
                                    </Avatar>
                                    <Box>
                                        <Typography variant="body2" fontWeight={500} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            {u && !u.activo ? <Inactivo>{u.nombre}</Inactivo> : nombre(i.idUsuario)}
                                            {i.verificado && <VerifiedIcon titleAccess="Verificado" sx={{ fontSize: 16, color: tokens.accent }} />}
                                        </Typography>
                                        <Typography variant="caption" component="div">{i.tituloProfesional || '—'}</Typography>
                                    </Box>
                                </Box>
                            </TableCell>
                            <TableCell sx={{ color: tokens.textMuted }}>{i.especialidad || '—'}</TableCell>
                            <TableCell sx={{ color: tokens.textMuted }}>{i.aniosExperiencia != null ? `${i.aniosExperiencia} años` : '—'}</TableCell>
                            <CeldaAcciones>
                                <Button onClick={() => abrirEditar(i)}>Editar</Button>
                                <MenuAcciones acciones={[{ label: 'Desactivar instructor', onClick: () => setADesactivar(i), peligro: true }]} />
                            </CeldaAcciones>
                        </TableRow>
                    );
                })}
            </ListadoMaestro>

            <DialogoFormulario
                abierto={form !== null}
                titulo={form?.id ? 'Editar instructor' : 'Nuevo instructor'}
                onCerrar={() => setForm(null)}
                onSubmit={guardar}
                guardando={guardando}
                textoGuardar={form?.id ? 'Guardar cambios' : 'Registrar instructor'}
                errorGeneral={errorGeneral}
                maxWidth="md"
            >
                {form && (
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
                        <Campo label="Persona" htmlFor={usuarioId} error={errores.idUsuario} sx={{ gridColumn: '1 / -1' }}
                            ayuda="Solo aparecen usuarios activos que aún no son instructores.">
                            <TextField id={usuarioId} select fullWidth value={form.datos.idUsuario} error={!!errores.idUsuario}
                                onChange={(e) => set('idUsuario', e.target.value)} slotProps={{ select: { displayEmpty: true } }}>
                                <MenuItem value="" disabled><Box component="span" sx={{ color: tokens.text3 }}>Selecciona</Box></MenuItem>
                                {opcionesUsuario.map((u) => (
                                    <MenuItem key={u.id} value={u.id}>{u.activo ? u.nombre : <Inactivo>{u.nombre}</Inactivo>}</MenuItem>
                                ))}
                            </TextField>
                        </Campo>
                        <CampoTexto label="Título profesional" opcional value={form.datos.tituloProfesional ?? ''}
                            onChange={(e) => set('tituloProfesional', e.target.value)} placeholder="Ej. Arquitecta" slotProps={{ htmlInput: { maxLength: 150 } }} />
                        <CampoTexto label="Especialidad" opcional value={form.datos.especialidad ?? ''}
                            onChange={(e) => set('especialidad', e.target.value)} placeholder="Ej. Modelado BIM" slotProps={{ htmlInput: { maxLength: 150 } }} />
                        <CampoTexto label="N.° de colegiatura" opcional value={form.datos.numeroColegiatura ?? ''}
                            onChange={(e) => set('numeroColegiatura', e.target.value)} placeholder="Ej. CAP-12345" slotProps={{ htmlInput: { maxLength: 20 } }} />
                        <CampoTexto label="Años de experiencia" opcional type="number" value={form.datos.aniosExperiencia ?? ''}
                            onChange={(e) => set('aniosExperiencia', e.target.value === '' ? null : Number(e.target.value))}
                            error={errores.aniosExperiencia} slotProps={{ htmlInput: { min: 0 } }} />
                        <CampoTexto label="Biografía corta" opcional value={form.datos.biografiaCorta ?? ''}
                            onChange={(e) => set('biografiaCorta', e.target.value)} multiline minRows={2}
                            slotProps={{ htmlInput: { maxLength: 300 } }} ayuda={`${(form.datos.biografiaCorta ?? '').length}/300 caracteres`}
                            campoSx={{ gridColumn: '1 / -1' }} />
                        <CampoTexto label="Biografía completa" opcional value={form.datos.biografia ?? ''}
                            onChange={(e) => set('biografia', e.target.value)} multiline minRows={4}
                            slotProps={{ htmlInput: { maxLength: 10000 } }} campoSx={{ gridColumn: '1 / -1' }} />
                        <CampoTexto label="Foto" opcional type="url" value={form.datos.fotoUrl ?? ''}
                            onChange={(e) => set('fotoUrl', e.target.value)} placeholder="https://…/foto.jpg" slotProps={{ htmlInput: { maxLength: 500 } }} />
                        <CampoTexto label="LinkedIn" opcional type="url" value={form.datos.linkedinUrl ?? ''}
                            onChange={(e) => set('linkedinUrl', e.target.value)} placeholder="https://linkedin.com/in/…" slotProps={{ htmlInput: { maxLength: 500 } }} />
                        <CampoTexto label="Portafolio" opcional type="url" value={form.datos.portafolioUrl ?? ''}
                            onChange={(e) => set('portafolioUrl', e.target.value)} placeholder="https://…" slotProps={{ htmlInput: { maxLength: 500 } }}
                            campoSx={{ gridColumn: '1 / -1' }} />
                        <Box sx={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                            <FilaSwitch titulo="Perfil verificado" ayuda="Marca si ya revisaste sus credenciales."
                                checked={form.datos.verificado} onChange={(v) => set('verificado', v)} />
                            <FilaSwitch titulo="Instructor activo" ayuda="Si lo desactivas, ya no se podrá asignar a cursos."
                                checked={form.datos.activo} onChange={(v) => set('activo', v)} />
                        </Box>
                    </Box>
                )}
            </DialogoFormulario>

            <ConfirmarDialog
                abierto={aDesactivar !== null}
                titulo={`¿Desactivar a “${aDesactivar ? nombre(aDesactivar.idUsuario) : ''}”?`}
                mensaje="Ya no se podrá asignar a cursos. Los cursos que dicta lo mostrarán como inactivo."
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
