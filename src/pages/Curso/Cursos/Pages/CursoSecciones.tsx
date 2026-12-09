import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import Link from '@mui/material/Link';
import OndemandVideoOutlined from '@mui/icons-material/OndemandVideoOutlined';
import type { IComboItem, ICursoDetalle, ISeccion, ISeccionBody } from '../../interface/ICurso.interface';
import { cursoApi, seccionApi } from '../../api/CursoApi';
import { esUrlValida, formatDuracion, mensajeError, opcional, siguienteOrden, type ErroresCampo } from '../../utils/cursoUtils';
import {
    CampoTexto, ConfirmarDialog, EstadoPunto, EstadoVacio, Inactivo, MenuAcciones, Pagina, Pestanas, Ruta,
} from '../../../../shared/ui/ui';
import { tokens } from '../../../../shared/theme/theme';
import { SelectorArchivoVideo, VideoCloudflare } from '../../components/VideoCloudflare';
import { CampoImagen } from '../../components/CampoImagen';
import { subirImagen } from '../../api/ImagenApi';
import type { IEstadoVideo } from '../../api/VideoApi';

interface Props {
    idCurso     : string;
    categorias  : IComboItem[];
    niveles     : IComboItem[];
    instructores: IComboItem[];
    onListado   : () => void;
    onDatos     : () => void;
}

interface FormSeccion {
    idSeccion  : string | null;
    titulo     : string;
    descripcion: string;
    video      : string;
    orden      : number | '';
}

type CampoSeccion = 'titulo' | 'video' | 'orden';



// Hoy el backend responde 500 en validación / duplicado de Secciones: se valida en cliente y se muestra un mensaje genérico.
const ERROR_GENERICO = 'No se pudo guardar la sección. Revisa que el título no se repita e inténtalo nuevamente.';

/** Formulario vacío con la siguiente posición disponible. */
const formNuevo = (lista: ISeccion[]): FormSeccion => ({ idSeccion: null, titulo: '', descripcion: '', video: '', orden: siguienteOrden(lista) });

export const CursoSecciones = ({ idCurso, categorias, niveles, instructores, onListado, onDatos }: Props) => {
    const [curso, setCurso] = useState<ICursoDetalle | null>(null);
    const [secciones, setSecciones] = useState<ISeccion[]>([]);
    const [form, setForm] = useState<FormSeccion>({ idSeccion: null, titulo: '', descripcion: '', video: '', orden: 1 });
    const [aDesactivar, setADesactivar] = useState<ISeccion | null>(null);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState<ErroresCampo<CampoSeccion>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);
    // Video en Cloudflare de la sección en edición (null = consultando o sección nueva).
    const [videoCF, setVideoCF] = useState<IEstadoVideo | null>(null);
    const [subiendoVideo, setSubiendoVideo] = useState(false);
    // MP4 elegido en "Nueva sección": se sube en cuanto la sección se crea.
    const [archivoNuevo, setArchivoNuevo] = useState<File | null>(null);
    const [archivoDe, setArchivoDe] = useState<{ idSeccion: string; archivo: File } | null>(null);
    // Imagen elegida en "Nueva sección": se sube a R2 en cuanto la sección se crea.
    const [imagenNueva, setImagenNueva] = useState<File | null>(null);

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
                if (activo) setErrorCarga(mensajeError(e, 'No se pudo cargar el curso. Inténtalo nuevamente.'));
            } finally {
                if (activo) setCargando(false);
            }
        })();
        return () => { activo = false; };
    }, [idCurso]);

    const reiniciar = (lista = secciones) => {
        setErrores({}); setErrorGeneral(null); setAviso(null); setVideoCF(null); setArchivoNuevo(null); setArchivoDe(null); setImagenNueva(null);
        setForm(formNuevo(lista));
    };

    const editar = (s: ISeccion) => {
        setErrores({});
        setErrorGeneral(null);
        setAviso(null);
        if (s.idSeccion !== form.idSeccion) setVideoCF(null);
        setForm({ idSeccion: s.idSeccion, titulo: s.titulo, descripcion: s.descripcion ?? '', video: s.video ?? '', orden: s.orden });
    };

    const guardar = async (e: FormEvent) => {
        e.preventDefault();
        const titulo = form.titulo.trim();
        const orden = Number(form.orden);
        const video = opcional(form.video);
        const errs: ErroresCampo<CampoSeccion> = {};
        if (!titulo) errs.titulo = 'Escribe el título de la sección.';
        else if (secciones.some((s) => s.idSeccion !== form.idSeccion && s.titulo.trim().toLowerCase() === titulo.toLowerCase())) {
            errs.titulo = 'Ya existe una sección con ese título en este curso.';
        }
        if (video && !esUrlValida(video)) errs.video = 'Pega una URL completa que empiece con https://';
        if (form.orden === '' || !Number.isInteger(orden) || orden < 1) errs.orden = 'Usa un número entero desde 1.';
        setErrores(errs);
        setErrorGeneral(null);
        if (errs.titulo || errs.video || errs.orden) return;

        // Al editar se conserva el estado actual (las listadas siempre están activas).
        // Si se eligió un archivo, la URL manual no se envía: el video lo pone Cloudflare.
        const archivo = form.idSeccion ? null : archivoNuevo;
        const body: ISeccionBody = { idCurso, titulo, descripcion: opcional(form.descripcion), video: archivo ? null : video, orden, activo: true };
        setGuardando(true);
        try {
            if (form.idSeccion) {
                await seccionApi.actualizar(form.idSeccion, body);
                reiniciar(await cargarSecciones());
            } else {
                await seccionApi.registrar(body);
                const lista = await cargarSecciones();
                // POST no devuelve el registro: se ubica por título (único en el curso) para poder subir su video.
                const creada = lista.find((x) => x.titulo.trim().toLowerCase() === titulo.toLowerCase());
                if (creada) {
                    const imagen = imagenNueva;
                    editar(creada);
                    setArchivoNuevo(null);
                    setImagenNueva(null);
                    if (archivo) setArchivoDe({ idSeccion: creada.idSeccion, archivo });
                    setAviso(archivo ? 'Sección creada. Subiendo su video…' : 'Sección creada. Ya puedes subir su imagen y su video.');
                    if (imagen) {
                        try {
                            await subirImagen('seccion', creada.idSeccion, imagen);
                            await cargarSecciones();
                        } catch (errImg) {
                            setErrorGeneral(`La sección se creó, pero no se pudo subir la imagen: ${errImg instanceof Error ? errImg.message : 'inténtalo de nuevo'}`);
                        }
                    }
                } else {
                    reiniciar(lista);
                }
            }
        } catch (err) {
            setErrorGeneral(mensajeError(err, ERROR_GENERICO));
        } finally {
            setGuardando(false);
        }
    };

    if (cargando) {
        return (
            <Pagina>
                <Skeleton variant="text" width={200} />
                <Skeleton variant="text" width={320} height={40} />
                <Skeleton variant="rounded" height={320} />
            </Pagina>
        );
    }

    if (errorCarga || !curso) {
        return (
            <Pagina>
                <Ruta items={[{ label: 'Cursos', onClick: onListado }, { label: 'Secciones' }]} />
                <Alert severity="error" action={<Button variant="outlined" onClick={onListado}>Volver al listado</Button>}>
                    {errorCarga ?? 'El curso no existe.'}
                </Alert>
            </Pagina>
        );
    }

    const nombre = (lista: IComboItem[], id: string) => {
        const n = lista.find((o) => o.id === id)?.descripcion;
        return n ?? <Inactivo />;
    };
    const editando = form.idSeccion !== null;
    // Con video en Cloudflare, la API ignora el campo `video` del PUT: se gestiona con "Subir video".
    const videoEnCloudflare = editando && !!videoCF?.tieneVideo;

    const alCambiarVideo = (e: IEstadoVideo) => {
        setVideoCF(e);
        if (e.estado === 'LISTO') void cargarSecciones();   // refresca el enlace "Ver video" de la lista
    };

    return (
        <Pagina>
            <Ruta items={[{ label: 'Cursos', onClick: onListado }, { label: curso.titulo }]} />

            <Box component="header" sx={{ mt: -1.5 }}>
                <Typography component="h1" variant="h1">{curso.titulo}</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 0.5, fontSize: 14, color: tokens.text2 }}>
                    {[
                        nombre(categorias, curso.idCategoria),
                        nombre(niveles, curso.idNivelCurso),
                        nombre(instructores, curso.idInstructor),
                        formatDuracion(curso.duracionTotalMin),
                    ].map((v, i) => (
                        <Fragment key={i}><span>{v}</span><span aria-hidden="true">·</span></Fragment>
                    ))}
                    <EstadoPunto texto={curso.publicado ? 'Publicado' : 'Borrador'} color={curso.publicado ? 'verde' : 'gris'} />
                </Box>
            </Box>

            <Pestanas items={[
                { label: 'Datos generales', activo: false, onClick: onDatos },
                { label: `Secciones (${secciones.length})`, activo: true, onClick: () => {} },
            ]} />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-start' }}>
                {/* Lista de secciones */}
                <Paper variant="outlined" component="section" aria-label="Lista de secciones" sx={{ flex: '999 1 520px', minWidth: 0, overflow: 'hidden' }}>
                    {secciones.length === 0 ? (
                        <EstadoVacio titulo="Este curso aún no tiene secciones" texto="Crea la primera con el formulario de la derecha." />
                    ) : (
                        <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                            {secciones.map((s, i) => (
                                <Box component="li" key={s.idSeccion} sx={{
                                    display: 'flex', gap: 2, alignItems: 'center', py: 1.5, pr: 1, pl: 2.5,
                                    borderTop: i === 0 ? 0 : `1px solid ${tokens.borderSoft}`,
                                    bgcolor: form.idSeccion === s.idSeccion ? tokens.rowActive : undefined,
                                }}>
                                    <Box component="span" sx={{ width: 24, fontSize: 14, fontWeight: 600, color: tokens.text3, flex: 'none' }}>{s.orden}</Box>
                                    {s.imagenUrl && (
                                        <Box component="img" src={s.imagenUrl} alt="" loading="lazy"
                                            sx={{ width: 64, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 1, border: `1px solid ${tokens.border}`, flex: 'none' }} />
                                    )}
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" fontWeight={500}>{s.titulo}</Typography>
                                        {s.descripcion && <Typography sx={{ fontSize: 13, color: tokens.text3, mt: 0.25 }}>{s.descripcion}</Typography>}
                                        {s.video && (
                                            <Link href={s.video} target="_blank" rel="noopener noreferrer" underline="hover"
                                                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 13, mt: 0.5 }}>
                                                <OndemandVideoOutlined sx={{ fontSize: 16 }} aria-hidden="true" />
                                                Ver video
                                            </Link>
                                        )}
                                    </Box>
                                    <Box sx={{ display: 'flex', whiteSpace: 'nowrap' }}>
                                        <Button onClick={() => editar(s)} disabled={subiendoVideo}>Editar</Button>
                                        {!subiendoVideo && <MenuAcciones acciones={[{ label: 'Desactivar sección', onClick: () => setADesactivar(s), peligro: true }]} />}
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    )}
                </Paper>

                {/* Panel lateral */}
                <Paper variant="outlined" component="form" onSubmit={guardar} noValidate
                    sx={{ flex: '1 1 320px', maxWidth: { md: 380 }, p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Typography component="h2" variant="h3">{editando ? 'Editar sección' : 'Nueva sección'}</Typography>
                    <CampoTexto label="Título" value={form.titulo} error={errores.titulo}
                        onChange={(e) => { setForm({ ...form, titulo: e.target.value }); setErrores({ ...errores, titulo: undefined }); }}
                        placeholder="Ej. Familias paramétricas" slotProps={{ htmlInput: { maxLength: 100 } }} />
                    <CampoTexto label="Descripción" opcional value={form.descripcion}
                        onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                        multiline minRows={3} slotProps={{ htmlInput: { maxLength: 500 } }} ayuda={`${form.descripcion.length}/500 caracteres`} />
                    {!editando && (
                        <CampoImagen label="Imagen de la sección" tipo="seccion" id={null} url={null}
                            pendiente={imagenNueva} onPendiente={setImagenNueva} />
                    )}
                    {!editando && (
                        <SelectorArchivoVideo label="Video de la sección" archivo={archivoNuevo} onCambio={setArchivoNuevo} />
                    )}
                    {!videoEnCloudflare && !archivoNuevo && (
                        <CampoTexto label="URL del video" opcional type="url" value={form.video} error={errores.video}
                            onChange={(e) => { setForm({ ...form, video: e.target.value }); setErrores({ ...errores, video: undefined }); }}
                            placeholder="https://…" slotProps={{ htmlInput: { maxLength: 500 } }}
                            ayuda={editando ? 'Pega una URL o sube el archivo más abajo.' : 'O, si el video ya está en internet, pega su URL.'} />
                    )}
                    <CampoTexto label="Posición" type="number" value={form.orden} error={errores.orden}
                        onChange={(e) => { setForm({ ...form, orden: e.target.value === '' ? '' : Number(e.target.value) }); setErrores({ ...errores, orden: undefined }); }}
                        slotProps={{ htmlInput: { min: 1 } }} campoSx={{ maxWidth: 140 }} />
                    {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
                    {aviso && <Alert severity="success" onClose={() => setAviso(null)}>{aviso}</Alert>}
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
                        {editando && <Button variant="outlined" onClick={() => reiniciar()} disabled={guardando || subiendoVideo}>Cancelar</Button>}
                        <Button type="submit" variant="contained" disabled={guardando}>
                            {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agregar sección'}
                        </Button>
                    </Box>

                    {editando && (
                        <Box sx={{ borderTop: `1px solid ${tokens.border}`, pt: 2.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <CampoImagen key={`img-${form.idSeccion}`} label="Imagen de la sección" tipo="seccion" id={form.idSeccion}
                                url={secciones.find((x) => x.idSeccion === form.idSeccion)?.imagenUrl ?? null}
                                onSubida={() => void cargarSecciones()} />
                            <VideoCloudflare key={form.idSeccion} tipo="seccion" id={form.idSeccion!} label="Video de la sección"
                                onCambio={alCambiarVideo} onOcupado={setSubiendoVideo}
                                archivoInicial={archivoDe?.idSeccion === form.idSeccion ? archivoDe.archivo : null} />
                        </Box>
                    )}
                </Paper>
            </Box>

            <ConfirmarDialog
                abierto={aDesactivar !== null}
                titulo={`¿Desactivar “${aDesactivar?.titulo ?? ''}”?`}
                mensaje="La sección dejará de mostrarse en el curso."
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    const s = aDesactivar!;
                    // Se reenvían los campos del body para no borrar ninguno (imagenUrl no va: es de solo lectura).
                    await seccionApi.actualizar(s.idSeccion, {
                        idCurso: s.idCurso, titulo: s.titulo, descripcion: s.descripcion, video: s.video, orden: s.orden, activo: false,
                    });
                    const lista = await cargarSecciones();
                    if (form.idSeccion === s.idSeccion) reiniciar(lista);
                    else setForm((f) => (f.idSeccion ? f : { ...f, orden: siguienteOrden(lista) }));
                }}
            />
        </Pagina>
    );
};
