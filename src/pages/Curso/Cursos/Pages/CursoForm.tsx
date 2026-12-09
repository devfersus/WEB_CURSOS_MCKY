import { useEffect, useId, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import type { IComboItem, ICursoBody } from '../../interface/ICurso.interface';
import { categoriaCursoApi, cursoApi, instructorApi, nivelCursoApi } from '../../api/CursoApi';
import {
    contarErrores, esUrlValida, formatDuracion, formatFecha, mensajeError, opcional, slugify, SLUG_REGEX, statusError,
    type ErroresCampo,
} from '../../utils/cursoUtils';
import { Campo, CampoTexto, EncabezadoPagina, FilaSwitch, Pagina, Pestanas, Ruta, Tarjeta } from '../../../../shared/ui/ui';
import { tokens } from '../../../../shared/theme/theme';
import { SelectorArchivoVideo, VideoCloudflare } from '../../components/VideoCloudflare';
import type { IEstadoVideo } from '../../api/VideoApi';
import { CampoImagen } from '../../components/CampoImagen';
import { subirImagen } from '../../api/ImagenApi';

interface Props {
    idCurso    : string | null;           // null = nuevo
    onListado  : () => void;
    onSecciones: (idCurso: string) => void;
}

interface Combos {
    categorias  : IComboItem[];
    niveles     : IComboItem[];
    instructores: IComboItem[];
}

type CampoCurso = 'titulo' | 'slug' | 'idCategoria' | 'idNivelCurso' | 'idInstructor' | 'duracionTotalMin' | 'videoPromoUrl';

const VACIO: ICursoBody = {
    idCategoria: '', idNivelCurso: '', idInstructor: '',
    titulo: '', slug: '', descripcionCorta: '', descripcion: '',
    imagenUrl: '', videoPromoUrl: '', duracionTotalMin: 0, publicado: false, activo: true,
};

/** Asigna un error del backend (400/409) al campo que menciona su `detail`. */
const campoDesdeDetalle = (detalle: string): CampoCurso | null => {
    const d = detalle.toLowerCase();
    if (d.includes('slug')) return 'slug';
    if (d.includes('título') || d.includes('titulo')) return 'titulo';
    if (d.includes('categor')) return 'idCategoria';
    if (d.includes('nivel')) return 'idNivelCurso';
    if (d.includes('instructor')) return 'idInstructor';
    if (d.includes('duraci')) return 'duracionTotalMin';
    return null;
};

/** Select de combo: si el valor actual ya no viene en el combo (inactivo), se muestra y obliga a cambiarlo. */
const SelectCombo = ({ label, value, opciones, onChange, error }: {
    label: string; value: string; opciones: IComboItem[]; onChange: (v: string) => void; error?: string;
}) => {
    const id = useId();
    const inactivo = !!value && !opciones.some((o) => o.id === value);
    return (
        <Campo label={label} htmlFor={id} error={error}>
            <TextField id={id} select fullWidth value={value} onChange={(e) => onChange(e.target.value)} error={!!error}
                slotProps={{ select: { displayEmpty: true } }}>
                <MenuItem value="" disabled><Box component="span" sx={{ color: tokens.text3 }}>Selecciona</Box></MenuItem>
                {inactivo && (
                    <MenuItem value={value} disabled>
                        Valor actual <Box component="span" sx={{ color: tokens.warning, fontSize: 12, ml: 0.5 }}>(inactivo)</Box>
                    </MenuItem>
                )}
                {opciones.map((o) => <MenuItem key={o.id} value={o.id}>{o.descripcion}</MenuItem>)}
            </TextField>
        </Campo>
    );
};

export const CursoForm = ({ idCurso, onListado: irAlListado, onSecciones: irASecciones }: Props) => {
    // Tras registrar, el formulario pasa a modo edición con el id del curso creado.
    const [idActual, setIdActual] = useState<string | null>(idCurso);
    const esNuevo = idActual === null;

    const [combos, setCombos] = useState<Combos>({ categorias: [], niveles: [], instructores: [] });
    const [datos, setDatos] = useState<ICursoBody>(VACIO);
    const [tituloGuardado, setTituloGuardado] = useState('');
    const [fechaPublicacion, setFechaPublicacion] = useState<string | null>(null);
    const [slugTocado, setSlugTocado] = useState(idCurso !== null);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState<ErroresCampo<CampoCurso>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [guardado, setGuardado] = useState(false);
    const [videoCF, setVideoCF] = useState<IEstadoVideo | null>(null);
    const [subiendoVideo, setSubiendoVideo] = useState(false);
    // MP4 elegido en "Nuevo curso": se sube en cuanto el curso se crea.
    const [archivoNuevo, setArchivoNuevo] = useState<File | null>(null);
    const [archivoInicial, setArchivoInicial] = useState<File | null>(null);
    // Portada elegida en "Nuevo curso": se sube a R2 en cuanto el curso se crea.
    const [portadaNueva, setPortadaNueva] = useState<File | null>(null);

    // Salir de la pantalla cancela la subida del video en curso: se pide confirmación.
    const puedeSalir = () => !subiendoVideo || window.confirm('Se está subiendo el video promocional. Si sales ahora, la subida se cancelará. ¿Salir de todos modos?');
    const onListado = () => { if (puedeSalir()) irAlListado(); };
    const onSecciones = (id: string) => { if (puedeSalir()) irASecciones(id); };

    // Combos (solo activos) + detalle del curso al abrir el formulario.
    useEffect(() => {
        let activo = true;
        (async () => {
            try {
                const [categorias, niveles, instructores, detalle] = await Promise.all([
                    categoriaCursoApi.combo(),
                    nivelCursoApi.combo(),
                    instructorApi.combo(),
                    idCurso ? cursoApi.obtener(idCurso) : Promise.resolve(null),
                ]);
                if (!activo) return;
                setCombos({ categorias, niveles, instructores });
                if (detalle) {
                    const { fechaPublicacion: fp, ...body } = detalle;
                    setDatos({ ...VACIO, ...body });
                    setTituloGuardado(body.titulo);
                    setFechaPublicacion(fp);
                }
            } catch (e) {
                if (activo) setErrorGeneral(mensajeError(e, 'No se pudo cargar la información del curso. Inténtalo nuevamente.'));
            } finally {
                if (activo) setCargando(false);
            }
        })();
        return () => { activo = false; };
    }, [idCurso]);

    const set = <K extends keyof ICursoBody>(k: K, v: ICursoBody[K]) => {
        setDatos((d) => ({ ...d, [k]: v }));
        if (k in errores) setErrores((e) => ({ ...e, [k]: undefined }));
        setGuardado(false);
    };
    const onTitulo = (v: string) => {
        setDatos((d) => ({ ...d, titulo: v, slug: slugTocado ? d.slug : slugify(v) }));
        setErrores((e) => ({ ...e, titulo: undefined, slug: slugTocado ? e.slug : undefined }));
        setGuardado(false);
    };

    const activoEn = (lista: IComboItem[], id: string) => lista.some((o) => o.id === id);

    const validar = (b: ICursoBody): ErroresCampo<CampoCurso> => {
        const e: ErroresCampo<CampoCurso> = {};
        if (!b.titulo) e.titulo = 'Escribe el título del curso.';
        if (!b.slug) e.slug = 'Escribe la dirección web del curso.';
        else if (!SLUG_REGEX.test(b.slug)) e.slug = 'Usa solo minúsculas, números y guiones simples (sin tildes ni espacios).';
        if (!b.idCategoria) e.idCategoria = 'Elige una categoría.';
        else if (!activoEn(combos.categorias, b.idCategoria)) e.idCategoria = 'La categoría actual está inactiva. Elige una activa.';
        if (!b.idNivelCurso) e.idNivelCurso = 'Elige un nivel.';
        else if (!activoEn(combos.niveles, b.idNivelCurso)) e.idNivelCurso = 'El nivel actual está inactivo. Elige uno activo.';
        if (!b.idInstructor) e.idInstructor = 'Elige un instructor.';
        else if (!activoEn(combos.instructores, b.idInstructor)) e.idInstructor = 'El instructor actual está inactivo. Elige uno activo.';
        if (!Number.isInteger(b.duracionTotalMin) || b.duracionTotalMin < 0) e.duracionTotalMin = 'Ingresa un número entero de minutos (0 o más).';
        // Con video en Cloudflare la API ignora este campo: no se valida.
        if (!videoCF?.tieneVideo && b.videoPromoUrl && !esUrlValida(b.videoPromoUrl)) e.videoPromoUrl = 'Pega una URL completa que empiece con https://';
        return e;
    };

    const guardar = async () => {
        const body: ICursoBody = {
            ...datos,
            titulo          : datos.titulo.trim(),
            slug            : datos.slug.trim().toLowerCase(),
            descripcionCorta: opcional(datos.descripcionCorta),
            descripcion     : opcional(datos.descripcion),
            imagenUrl       : esNuevo && portadaNueva ? null : opcional(datos.imagenUrl),
            videoPromoUrl   : esNuevo && archivoNuevo ? null : opcional(datos.videoPromoUrl),
            duracionTotalMin: Number(datos.duracionTotalMin),
        };
        const e = validar(body);
        setErrores(e);
        setErrorGeneral(null);
        setGuardado(false);
        if (contarErrores(e) > 0) { subirAlInicio(); return; }

        setGuardando(true);
        try {
            if (idActual) {
                await cursoApi.actualizar(idActual, body);
            } else {
                await cursoApi.registrar(body);
                // POST no devuelve el registro: se ubica por slug (único) para habilitar "Agregar secciones".
                const creado = (await cursoApi.listar()).find((c) => c.slug === body.slug);
                if (creado) {
                    if (archivoNuevo) setArchivoInicial(archivoNuevo);
                    setArchivoNuevo(null);
                    setIdActual(creado.idCurso);
                    if (portadaNueva) {
                        try {
                            const url = await subirImagen('curso', creado.idCurso, portadaNueva);
                            setDatos((d) => ({ ...d, imagenUrl: url }));
                            setPortadaNueva(null);
                        } catch (errImg) {
                            setPortadaNueva(null);
                            setErrorGeneral(`El curso se guardó, pero no se pudo subir la portada: ${errImg instanceof Error ? errImg.message : 'inténtalo de nuevo'}`);
                        }
                    }
                }
            }
            setTituloGuardado(body.titulo);
            setSlugTocado(true);
            setGuardado(true);
            subirAlInicio();
        } catch (err) {
            const status = statusError(err);
            const msg = mensajeError(err, 'No se pudo guardar el curso. Inténtalo nuevamente.');
            const campo = status === 400 || status === 409 ? campoDesdeDetalle(msg) : null;
            if (campo) setErrores({ [campo]: msg });
            else setErrorGeneral(msg);
            subirAlInicio();
        } finally {
            setGuardando(false);
        }
    };

    const nErr = contarErrores(errores);
    const durTxt = formatDuracion(Number(datos.duracionTotalMin) || 0);
    const pubHint = datos.publicado
        ? (fechaPublicacion ? `Publicado desde ${formatFecha(fechaPublicacion)}. Los alumnos ya pueden verlo.` : 'Los alumnos podrán verlo en cuanto guardes.')
        : 'Solo lo ve tu equipo hasta que lo publiques.';
    const tituloPagina = esNuevo ? 'Nuevo curso' : (tituloGuardado || 'Editar curso');

    if (cargando) {
        return (
            <Pagina maxWidth={800}>
                <Skeleton variant="text" width={200} />
                <Skeleton variant="text" width={320} height={40} />
                <Skeleton variant="rounded" height={260} />
                <Skeleton variant="rounded" height={180} />
            </Pagina>
        );
    }

    return (
        <Pagina maxWidth={800}>
            <Ruta items={[{ label: 'Cursos', onClick: onListado }, { label: tituloPagina }]} />
            <Box sx={{ mt: -1.5 }}>
                <EncabezadoPagina
                    titulo={tituloPagina}
                    subtitulo={esNuevo ? 'Completa los datos básicos. Podrás agregar las secciones después de guardar.' : 'Actualiza la información del curso.'}
                />
            </Box>

            {!esNuevo && (
                <Pestanas items={[
                    { label: 'Datos generales', activo: true, onClick: () => {} },
                    { label: 'Secciones', activo: false, onClick: () => onSecciones(idActual!) },
                ]} />
            )}

            {nErr > 0 && (
                <Alert severity="error">No se pudo guardar. Revisa {nErr === 1 ? '1 campo marcado' : `${nErr} campos marcados`} en rojo.</Alert>
            )}
            {errorGeneral && <Alert severity="error" onClose={() => setErrorGeneral(null)}>{errorGeneral}</Alert>}
            {guardado && (
                <Alert severity="success" icon={false}
                    action={
                        <Box sx={{ display: 'flex', gap: 2, pr: 1 }}>
                            {idActual && <Button size="small" sx={linkSx} onClick={() => onSecciones(idActual)}>Agregar secciones</Button>}
                            <Button size="small" sx={linkSx} onClick={onListado}>Volver al listado</Button>
                        </Box>
                    }>
                    Curso guardado correctamente.
                </Alert>
            )}

            <Tarjeta titulo="Información básica">
                <CampoTexto label="Título del curso" value={datos.titulo} onChange={(e) => onTitulo(e.target.value)}
                    placeholder="Ej. Revit para proyectos residenciales" error={errores.titulo}
                    slotProps={{ htmlInput: { maxLength: 100 } }} ayuda={`${datos.titulo.length}/100 caracteres`} />

                <CampoTexto label="Dirección web (slug)" value={datos.slug} error={errores.slug}
                    onChange={(e) => { setSlugTocado(true); set('slug', e.target.value.toLowerCase()); }}
                    ayuda="Se completa solo a partir del título. Usa minúsculas, números y guiones."
                    slotProps={{
                        htmlInput: { maxLength: 250 },
                        input: { startAdornment: <Box component="span" sx={prefijoSx}>micky.pe/cursos/</Box>, sx: { pl: 0, overflow: 'hidden' } },
                    }} />

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
                    <SelectCombo label="Categoría" value={datos.idCategoria} opciones={combos.categorias}
                        onChange={(v) => set('idCategoria', v)} error={errores.idCategoria} />
                    <SelectCombo label="Nivel" value={datos.idNivelCurso} opciones={combos.niveles}
                        onChange={(v) => set('idNivelCurso', v)} error={errores.idNivelCurso} />
                    <SelectCombo label="Instructor" value={datos.idInstructor} opciones={combos.instructores}
                        onChange={(v) => set('idInstructor', v)} error={errores.idInstructor} />
                </Box>
            </Tarjeta>

            <Tarjeta titulo="Descripción">
                <CampoTexto label="Resumen" opcional value={datos.descripcionCorta ?? ''} onChange={(e) => set('descripcionCorta', e.target.value)}
                    placeholder="Una frase que verá el alumno en la tarjeta del curso"
                    slotProps={{ htmlInput: { maxLength: 300 } }} ayuda={`${(datos.descripcionCorta ?? '').length}/300 caracteres`} />
                <CampoTexto label="Descripción completa" opcional value={datos.descripcion ?? ''} onChange={(e) => set('descripcion', e.target.value)}
                    placeholder="Qué aprenderá, a quién va dirigido y requisitos" multiline minRows={6} />
            </Tarjeta>

            <Tarjeta titulo="Imagen y video">
                {/* La portada se sube a R2; la API la guarda en el curso (el imagenUrl del PUT se ignora). */}
                <CampoImagen label="Imagen de portada" tipo="curso" id={idActual} url={opcional(datos.imagenUrl)}
                    onSubida={(url) => setDatos((d) => ({ ...d, imagenUrl: url }))}
                    pendiente={portadaNueva} onPendiente={setPortadaNueva} />
                <Box sx={{ borderTop: `1px solid ${tokens.borderSoft}`, pt: 2.5, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    {esNuevo ? (
                        <SelectorArchivoVideo label="Video promocional" archivo={archivoNuevo} onCambio={setArchivoNuevo} />
                    ) : (
                        <VideoCloudflare key={idActual} tipo="curso" id={idActual!} label="Video promocional"
                            onCambio={setVideoCF} onOcupado={setSubiendoVideo} archivoInicial={archivoInicial} />
                    )}
                    {/* Con video en Cloudflare, la API ignora videoPromoUrl en el PUT: se gestiona con "Subir video". */}
                    {!videoCF?.tieneVideo && !(esNuevo && archivoNuevo) && (
                        <CampoTexto label="O pega la URL del video promocional" opcional type="url" value={datos.videoPromoUrl ?? ''} onChange={(e) => set('videoPromoUrl', e.target.value)}
                            error={errores.videoPromoUrl}
                            placeholder="https://…/promo.mp4" slotProps={{ htmlInput: { maxLength: 500 } }}
                            ayuda="Solo si el video ya está publicado en otro sitio." />
                    )}
                </Box>
            </Tarjeta>

            <Tarjeta titulo="Publicación">
                <CampoTexto label="Duración total (minutos)" type="number" value={datos.duracionTotalMin}
                    onChange={(e) => set('duracionTotalMin', e.target.value === '' ? 0 : Number(e.target.value))}
                    slotProps={{ htmlInput: { min: 0 } }} error={errores.duracionTotalMin} ayuda={`Equivale a ${durTxt}`}
                    campoSx={{ maxWidth: 260 }} />
                <FilaSwitch titulo="Publicar curso" ayuda={pubHint} checked={datos.publicado} onChange={(v) => set('publicado', v)} />
                <FilaSwitch titulo="Curso activo" ayuda="Si lo desactivas, deja de aparecer en el listado." checked={datos.activo} onChange={(v) => set('activo', v)} />
            </Tarjeta>

            {/* Barra de acciones fija al pie */}
            <Box sx={{ position: 'sticky', bottom: 0, zIndex: 1, bgcolor: tokens.bg, borderTop: `1px solid ${tokens.border}`, pt: 2, pb: 3, mt: -1, display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
                <Button variant="outlined" onClick={onListado} disabled={guardando}>{guardado ? 'Volver' : 'Cancelar'}</Button>
                <Button variant="contained" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar curso'}</Button>
            </Box>
        </Pagina>
    );
};

/** El scroll vive en el <main> del layout, no en window. */
const subirAlInicio = () => document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });

const linkSx ={ minHeight: 0, p: 0, color: tokens.accent, fontWeight: 500, '&:hover': { background: 'none', color: tokens.accentHover, textDecoration: 'underline' } } as const;

const prefijoSx = {
    alignSelf: 'stretch', display: 'flex', alignItems: 'center', px: 1.5, mr: 1.5,
    bgcolor: tokens.bgSubtle, color: tokens.text3, fontSize: 14, whiteSpace: 'nowrap',
    borderRight: `1px solid ${tokens.border}`,
} as const;
