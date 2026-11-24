import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Divider from '@mui/material/Divider';
import type { IComboItem, ICursoBody } from '../../interface/ICurso.interface';
import { categoriaCursoApi, cursoApi, instructorApi, nivelCursoApi } from '../../api/CursoApi';
import { colorThumb, formatDuracion, formatFecha, mensajeError, opcional, slugify, SLUG_REGEX } from '../../utils/cursoUtils';
import { ChipNeutro, EncabezadoPagina, FilaSwitch, Tarjeta } from '../../components/CursoUi';
import { CursoTabs } from '../../components/CursoTabs';

interface Props {
    idCurso    : string | null;           // null = nuevo
    onCancelar : () => void;
    onGuardado : (mensaje: string) => void;
    onSecciones: (idCurso: string) => void;
}

interface Combos {
    categorias  : IComboItem[];
    niveles     : IComboItem[];
    instructores: IComboItem[];
}

const VACIO: ICursoBody = {
    idCategoria: '', idNivelCurso: '', idInstructor: '',
    titulo: '', slug: '', descripcionCorta: '', descripcion: '',
    imagenUrl: '', videoPromoUrl: '', duracionTotalMin: 0, publicado: false, activo: true,
};

/** Select de combo que muestra el valor actual como "(inactivo)" si ya no viene en el combo. */
const SelectCombo = ({ label, value, opciones, onChange, ayuda }: {
    label: string; value: string; opciones: IComboItem[]; onChange: (v: string) => void; ayuda: string;
}) => {
    const inactivo = !!value && !opciones.some((o) => o.id === value);
    return (
        <TextField select fullWidth label={label} value={value} onChange={(e) => onChange(e.target.value)}
            error={inactivo} helperText={inactivo ? 'El valor actual está inactivo: elige uno activo' : ayuda}>
            <MenuItem value="" disabled>Selecciona…</MenuItem>
            {inactivo && <MenuItem value={value} disabled>Valor actual (inactivo)</MenuItem>}
            {opciones.map((o) => <MenuItem key={o.id} value={o.id}>{o.descripcion}</MenuItem>)}
        </TextField>
    );
};

export const CursoForm = ({ idCurso, onCancelar, onGuardado, onSecciones }: Props) => {
    const esNuevo = idCurso === null;
    const [combos, setCombos] = useState<Combos>({ categorias: [], niveles: [], instructores: [] });
    const [datos, setDatos] = useState<ICursoBody>(VACIO);
    const [fechaPublicacion, setFechaPublicacion] = useState<string | null>(null);
    const [slugTocado, setSlugTocado] = useState(!esNuevo);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);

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
                    setFechaPublicacion(fp);
                }
            } catch (e) {
                if (activo) setError(mensajeError(e, 'No se pudo cargar la información del curso.'));
            } finally {
                if (activo) setCargando(false);
            }
        })();
        return () => { activo = false; };
    }, [idCurso]);

    const set = <K extends keyof ICursoBody>(k: K, v: ICursoBody[K]) => setDatos((d) => ({ ...d, [k]: v }));
    const onTitulo = (v: string) => setDatos((d) => ({ ...d, titulo: v, slug: slugTocado ? d.slug : slugify(v) }));

    const nombreDe = (lista: IComboItem[], id: string) => lista.find((o) => o.id === id)?.descripcion;
    const activoEn = (lista: IComboItem[], id: string) => lista.some((o) => o.id === id);

    const validar = (b: ICursoBody): string | null => {
        if (!b.idCategoria) return 'La categoría es obligatoria.';
        if (!b.idNivelCurso) return 'El nivel de curso es obligatorio.';
        if (!b.idInstructor) return 'El instructor es obligatorio.';
        if (!activoEn(combos.categorias, b.idCategoria)) return 'La categoría actual está inactiva: elige una activa.';
        if (!activoEn(combos.niveles, b.idNivelCurso)) return 'El nivel actual está inactivo: elige uno activo.';
        if (!activoEn(combos.instructores, b.idInstructor)) return 'El instructor actual está inactivo: elige uno activo.';
        if (!b.titulo) return 'El título es obligatorio.';
        if (!SLUG_REGEX.test(b.slug)) return 'El slug solo admite minúsculas, números y guiones simples.';
        if (!Number.isInteger(b.duracionTotalMin) || b.duracionTotalMin < 0) return 'La duración debe ser un entero mayor o igual a 0.';
        return null;
    };

    const guardar = async () => {
        const body: ICursoBody = {
            ...datos,
            titulo          : datos.titulo.trim(),
            slug            : datos.slug.trim().toLowerCase(),
            descripcionCorta: opcional(datos.descripcionCorta),
            descripcion     : opcional(datos.descripcion),
            imagenUrl       : opcional(datos.imagenUrl),
            videoPromoUrl   : opcional(datos.videoPromoUrl),
            duracionTotalMin: Number(datos.duracionTotalMin) || 0,
        };
        const msg = validar(body);
        if (msg) { setError(msg); window.scrollTo?.({ top: 0 }); return; }

        setGuardando(true);
        setError(null);
        try {
            if (idCurso) {
                await cursoApi.actualizar(idCurso, body);
                onGuardado(`Curso "${body.titulo}" actualizado.`);
            } else {
                await cursoApi.registrar(body);
                onGuardado(`Curso "${body.titulo}" registrado.`);
            }
        } catch (e) {
            setError(mensajeError(e, 'No se pudo guardar el curso.'));
        } finally {
            setGuardando(false);
        }
    };

    const slugInvalido = !!datos.slug && !SLUG_REGEX.test(datos.slug);
    const durTxt = formatDuracion(Number(datos.duracionTotalMin) || 0);
    const fechaTxt = datos.publicado
        ? (fechaPublicacion ? formatFecha(fechaPublicacion) : 'se asigna al guardar')
        : '— (borrador)';

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Skeleton variant="text" width={280} height={56} />
                <Skeleton variant="rounded" height={160} />
                <Skeleton variant="rounded" height={280} />
            </Box>
        );
    }

    return (
        <Box sx={{ maxWidth: 1240, mx: 'auto' }}>
            <EncabezadoPagina
                volver={{ label: 'Volver a Cursos', onClick: onCancelar }}
                titulo={esNuevo ? 'Nuevo curso' : (datos.titulo || 'Editar curso')}
                subtitulo="Los campos con * son obligatorios."
                acciones={
                    <>
                        {!esNuevo && <CursoTabs actual="datos" onDatos={() => {}} onSecciones={() => onSecciones(idCurso!)} />}
                        <Button variant="outlined" color="inherit" onClick={onCancelar} disabled={guardando}>Cancelar</Button>
                        <Button variant="contained" onClick={guardar} disabled={guardando}>
                            {guardando ? 'Guardando…' : 'Guardar curso'}
                        </Button>
                    </>
                }
            />

            {guardando && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}
            {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-start' }}>
                {/* Columna principal */}
                <Box sx={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Tarjeta titulo="1. Clasificación" ayuda="Solo se muestran registros activos.">
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
                            <SelectCombo label="Categoría *" value={datos.idCategoria} opciones={combos.categorias}
                                onChange={(v) => set('idCategoria', v)} ayuda="Categoría del curso" />
                            <SelectCombo label="Nivel *" value={datos.idNivelCurso} opciones={combos.niveles}
                                onChange={(v) => set('idNivelCurso', v)} ayuda="Nivel de dificultad" />
                            <SelectCombo label="Instructor *" value={datos.idInstructor} opciones={combos.instructores}
                                onChange={(v) => set('idInstructor', v)} ayuda="Responsable del curso" />
                        </Box>
                    </Tarjeta>

                    <Tarjeta titulo="2. Información del curso">
                        <TextField label="Título *" value={datos.titulo} onChange={(e) => onTitulo(e.target.value)}
                            placeholder="Ej. Revit para proyectos residenciales"
                            slotProps={{ htmlInput: { maxLength: 100 } }}
                            helperText={`Único, sin distinguir mayúsculas · ${datos.titulo.length}/100`} />
                        <TextField label="Slug *" value={datos.slug}
                            onChange={(e) => { setSlugTocado(true); set('slug', e.target.value.toLowerCase()); }}
                            error={slugInvalido}
                            slotProps={{
                                htmlInput: { maxLength: 250, style: { fontFamily: 'monospace', fontSize: 13 } },
                                input: { startAdornment: <InputAdornment position="start">/cursos/</InputAdornment> },
                            }}
                            helperText={slugInvalido
                                ? 'Formato inválido: usa minúsculas, números y guiones simples'
                                : slugTocado ? 'Editado a mano · formato a-z, 0-9 y guiones' : 'Se sugiere automáticamente desde el título; puedes editarlo'} />
                        <TextField label="Descripción corta" value={datos.descripcionCorta ?? ''} onChange={(e) => set('descripcionCorta', e.target.value)}
                            placeholder="Una línea que se verá en la tarjeta del curso"
                            slotProps={{ htmlInput: { maxLength: 300 } }}
                            helperText={`${(datos.descripcionCorta ?? '').length}/300`} />
                        <TextField label="Descripción" value={datos.descripcion ?? ''} onChange={(e) => set('descripcion', e.target.value)}
                            placeholder="Temario, a quién va dirigido, requisitos…" multiline minRows={6}
                            helperText="Sin límite de longitud" />
                    </Tarjeta>

                    <Tarjeta titulo="3. Multimedia">
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                            <TextField label="URL de imagen de portada" type="url" value={datos.imagenUrl ?? ''} onChange={(e) => set('imagenUrl', e.target.value)}
                                placeholder="https://…/portada.jpg" slotProps={{ htmlInput: { maxLength: 500 } }} helperText="Opcional · máx. 500" />
                            <TextField label="URL de video promocional" type="url" value={datos.videoPromoUrl ?? ''} onChange={(e) => set('videoPromoUrl', e.target.value)}
                                placeholder="https://…/promo.mp4" slotProps={{ htmlInput: { maxLength: 500 } }} helperText="Opcional · máx. 500" />
                        </Box>
                    </Tarjeta>
                </Box>

                {/* Columna lateral */}
                <Box sx={{ flex: '1 1 320px', maxWidth: { md: 400 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Tarjeta titulo="4. Publicación">
                        <TextField label="Duración total (minutos) *" type="number" value={datos.duracionTotalMin}
                            onChange={(e) => set('duracionTotalMin', e.target.value === '' ? 0 : Number(e.target.value))}
                            slotProps={{ htmlInput: { min: 0 } }} helperText={`≥ 0 · equivale a ${durTxt}`} />
                        <FilaSwitch titulo="Publicado" ayuda="Visible para los alumnos" checked={datos.publicado} onChange={(v) => set('publicado', v)} />
                        <Box sx={{ fontSize: 12, color: 'text.secondary', bgcolor: '#F4F5F7', borderRadius: 2, p: 1.5 }}>
                            Fecha de publicación: <strong style={{ color: '#2D3442' }}>{fechaTxt}</strong><br />
                            La asigna el sistema al publicar; solo lectura.
                        </Box>
                        <Divider />
                        <FilaSwitch titulo="Activo" ayuda="Inactivo = desaparece del listado" checked={datos.activo} onChange={(v) => set('activo', v)} color="success" />
                    </Tarjeta>

                    {/* Vista previa de la tarjeta del curso */}
                    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
                        <Box aria-hidden sx={{
                            height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            bgcolor: colorThumb(datos.slug || 'x'), color: '#3E4F86', fontSize: 13,
                            backgroundImage: datos.imagenUrl ? `url("${datos.imagenUrl}")` : undefined,
                            backgroundSize: 'cover', backgroundPosition: 'center',
                        }}>
                            {!datos.imagenUrl && 'Vista previa de portada'}
                        </Box>
                        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                                <ChipNeutro label={nombreDe(combos.categorias, datos.idCategoria) ?? 'Categoría'} />
                                <ChipNeutro label={nombreDe(combos.niveles, datos.idNivelCurso) ?? 'Nivel'} />
                            </Box>
                            <Typography variant="subtitle1" fontWeight={600}>{datos.titulo || 'Título del curso'}</Typography>
                            <Typography variant="body2" color="text.secondary">{datos.descripcionCorta || 'Descripción corta del curso'}</Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                                {nombreDe(combos.instructores, datos.idInstructor) ?? 'Instructor'} · {durTxt}
                            </Typography>
                        </Box>
                    </Paper>
                </Box>
            </Box>
        </Box>
    );
};
