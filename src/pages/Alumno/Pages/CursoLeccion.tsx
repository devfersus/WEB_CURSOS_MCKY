import { useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Collapse from '@mui/material/Collapse';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import PlayCircleFilledRounded from '@mui/icons-material/PlayCircleFilledRounded';
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import VideocamOffOutlined from '@mui/icons-material/VideocamOffOutlined';
import InsertDriveFileOutlined from '@mui/icons-material/InsertDriveFileOutlined';
import { ctaSx, tokens } from '../theme/alumnoTema';
import type { ICursoAlumno, ILeccion, ISeccionAlumno } from '../interface/IAlumno.interface';
import { useAlumno } from '../context/alumnoContext';
import { AvatarAlumno } from '../components/AlumnoUi';
import { ReproductorStream } from '../components/ReproductorStream';
import { leerPosicion } from '../utils/posicionVideo';
import {
    accesoIncompleto, esCursoPlano, estadoLeccion, formatTiempo, leccionesDisponibles, minutosSeccion, ubicaciones,
    type EstadoLeccion, type UbicacionLeccion,
} from '../utils/alumnoUtils';

const ANCHO_PANEL = 380;

export const CursoLeccion = () => {
    const { idCurso, idLeccion } = useParams();
    const navigate = useNavigate();
    const { cargando, error, cursos, recargar } = useAlumno();
    // Se incrementa cuando cambia una posición guardada, para refrescar "Te quedaste en…" del panel.
    const [, setVersionPosiciones] = useState(0);
    const refrescarPosiciones = () => setVersionPosiciones((n) => n + 1);

    if (cargando) return <EsqueletoLeccion />;
    if (error) {
        return (
            <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, bgcolor: tokens.bg }}>
                <Alert severity="error" action={<Button variant="outlined" onClick={recargar}>Reintentar</Button>}>{error}</Alert>
            </Box>
        );
    }

    const curso = cursos.find((c) => c.id === idCurso);
    // Sin acceso, el curso no viene en "mis cursos": se vuelve al listado.
    if (!curso) return <Navigate to="/alumno" replace />;

    const disponibles = leccionesDisponibles(curso);
    const u = disponibles.find((x) => x.leccion.id === idLeccion);
    // Sin lección (o una que no se puede ver): abrir la primera disponible, si hay.
    if (!u && disponibles.length > 0) return <Navigate to={`/alumno/curso/${curso.id}/${disponibles[0].leccion.id}`} replace />;

    const ir = (id: string) => navigate(`/alumno/curso/${curso.id}/${id}`);

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: tokens.bg, display: 'flex', flexDirection: 'column' }}>
            {/* Barra superior */}
            <Box component="header" sx={{ height: 64, flex: 'none', bgcolor: tokens.surface, borderBottom: `1px solid ${tokens.border}`, display: 'flex', alignItems: 'center', gap: 2, px: { xs: 1.5, md: 3 }, position: 'sticky', top: 0, zIndex: 10 }}>
                <Button startIcon={<ChevronLeftRounded />} onClick={() => navigate('/alumno')} sx={{ color: tokens.text2, px: 1 }}>
                    Mis cursos
                </Button>
                <Box sx={{ width: '1px', height: 28, bgcolor: tokens.border, display: { xs: 'none', sm: 'block' } }} />
                <Typography sx={{ fontSize: 16, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0 }}>
                    {curso.titulo}
                </Typography>
                <AvatarAlumno />
            </Box>

            <Box sx={{ flex: 1, display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, minHeight: 0 }}>
                <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 3.5 }, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {u ? <Leccion curso={curso} u={u} disponibles={disponibles} onIr={ir} onGuardado={refrescarPosiciones} /> : <SinVideos />}
                </Box>

                <Box component="aside" aria-label="Contenido del curso" sx={{
                    width: { xs: '100%', lg: ANCHO_PANEL }, flex: 'none', bgcolor: tokens.surface,
                    borderLeft: { lg: `1px solid ${tokens.border}` }, borderTop: { xs: `1px solid ${tokens.border}`, lg: 0 },
                    position: { lg: 'sticky' }, top: { lg: 64 }, height: { lg: 'calc(100vh - 64px)' }, overflowY: { lg: 'auto' },
                }}>
                    <ContenidoCurso curso={curso} idActual={u?.leccion.id ?? null} onAbrir={ir} />
                </Box>
            </Box>
        </Box>
    );
};

// ── Columna principal ────────────────────────────────────────────────────────
const Leccion = ({ curso, u, disponibles, onIr, onGuardado }: {
    curso: ICursoAlumno; u: UbicacionLeccion; disponibles: UbicacionLeccion[]; onIr: (id: string) => void; onGuardado: () => void;
}) => {
    const { alumno } = useAlumno();
    const idx = disponibles.findIndex((x) => x.leccion.id === u.leccion.id);
    const anterior = disponibles[idx - 1];
    const siguiente = disponibles[idx + 1];
    const plano = esCursoPlano(curso);
    const ubicacion = plano
        ? `Sección ${u.numSeccion} de ${curso.secciones.length}`
        : `Sección ${u.numSeccion} · Lección ${u.numLeccion} de ${u.seccion.lecciones.length}`;

    return (
        <>
            <ReproductorStream key={`video-${u.leccion.id}`} idLeccion={u.leccion.id} url={u.leccion.video!} titulo={u.leccion.titulo} watermarkText={alumno?.nombre ?? undefined} onGuardado={onGuardado} />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 14, color: tokens.text3 }}>{ubicacion}</Typography>
                    <Typography component="h1" sx={{ fontSize: { xs: 24, md: 30 }, fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.02em', mt: 0.5 }}>
                        {u.leccion.titulo}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <Button variant="outlined" disabled={!anterior} onClick={() => anterior && onIr(anterior.leccion.id)}>Anterior</Button>
                    <Button variant="contained" disabled={!siguiente} endIcon={<ChevronRightRounded />} sx={ctaSx} onClick={() => siguiente && onIr(siguiente.leccion.id)}>
                        {plano ? 'Siguiente sección' : 'Siguiente lección'}
                    </Button>
                </Box>
            </Box>

            <InfoLeccion key={`info-${u.leccion.id}`} leccion={u.leccion} />
        </>
    );
};

/** Descripción y, cuando el backend los tenga, recursos descargables. */
const InfoLeccion = ({ leccion }: { leccion: ILeccion }) => {
    const [pestana, setPestana] = useState<'descripcion' | 'recursos'>('descripcion');
    const conRecursos = leccion.recursos.length > 0;
    const pestanas = conRecursos
        ? ([['descripcion', 'Descripción'], ['recursos', `Recursos (${leccion.recursos.length})`]] as const)
        : ([['descripcion', 'Descripción']] as const);

    return (
        <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
            <Box role="tablist" aria-label="Información" sx={{ display: 'flex', gap: 3, px: 3, borderBottom: `1px solid ${tokens.border}` }}>
                {pestanas.map(([v, label]) => {
                    const activo = pestana === v;
                    return (
                        <Box key={v} component="button" type="button" role="tab" aria-selected={activo} onClick={() => setPestana(v)}
                            sx={{
                                border: 0, background: 'none', cursor: 'pointer', font: 'inherit', py: 2, px: 0.5, mb: '-1px',
                                fontSize: 15, fontWeight: activo ? 600 : 500, color: activo ? tokens.text : tokens.text2,
                                borderBottom: `2px solid ${activo ? tokens.accent : 'transparent'}`,
                            }}>
                            {label}
                        </Box>
                    );
                })}
            </Box>
            <Box role="tabpanel" sx={{ p: 3, maxWidth: 760 }}>
                {pestana === 'descripcion' ? (
                    leccion.descripcion.length === 0 ? (
                        <Typography sx={{ fontSize: 15, color: tokens.text3 }}>Sin descripción.</Typography>
                    ) : leccion.descripcion.map((p, i) => (
                        <Typography key={i} sx={{ fontSize: 15, lineHeight: 1.65, color: tokens.textMuted, '& + &': { mt: 1.5 } }}>{p}</Typography>
                    ))
                ) : (
                    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                        {leccion.recursos.map((r) => (
                            <Box component="li" key={r.nombre} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, border: `1px solid ${tokens.border}`, borderRadius: 2 }}>
                                <InsertDriveFileOutlined sx={{ color: tokens.text3 }} aria-hidden="true" />
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{r.nombre}</Typography>
                                    <Typography sx={{ fontSize: 13, color: tokens.text3 }}>{r.tipo} · {r.tamano}</Typography>
                                </Box>
                            </Box>
                        ))}
                    </Box>
                )}
            </Box>
        </Paper>
    );
};

const SinVideos = () => (
    <Box sx={{ aspectRatio: '16 / 9', borderRadius: 4, background: tokens.degradadoHero, color: '#E5E7EB', display: 'grid', placeItems: 'center', textAlign: 'center', p: 3 }}>
        <Box>
            <ScheduleOutlined sx={{ fontSize: 40, mb: 1 }} aria-hidden="true" />
            <Typography sx={{ fontSize: 18, fontWeight: 600 }}>Este curso aún no tiene videos disponibles</Typography>
            <Typography sx={{ mt: 0.5, fontSize: 14, color: '#9CA3AF' }}>Revisa el contenido a la derecha. Los videos aparecerán aquí cuando estén listos.</Typography>
        </Box>
    </Box>
);

// ── Panel lateral ────────────────────────────────────────────────────────────
const SUBTITULO: Record<EstadoLeccion, string | null> = {
    disponible  : null,
    bloqueada   : 'No incluida en tu acceso',
    preparando  : 'Video en preparación',
    noDisponible: 'Video no disponible',
};

const ContenidoCurso = ({ curso, idActual, onAbrir }: { curso: ICursoAlumno; idActual: string | null; onAbrir: (id: string) => void }) => {
    const plano = esCursoPlano(curso);
    const resumen = [
        `${curso.totalSecciones} ${curso.totalSecciones === 1 ? 'sección' : 'secciones'}`,
        accesoIncompleto(curso) ? `${curso.seccionesIncluidas} incluidas en tu acceso` : null,
    ].filter(Boolean).join(' · ');

    return (
        <>
            <Box sx={{ p: 3, borderBottom: `1px solid ${tokens.border}` }}>
                <Typography component="h2" sx={{ fontSize: 18, fontWeight: 600 }}>Contenido del curso</Typography>
                <Typography sx={{ mt: 0.5, fontSize: 14, color: tokens.text2 }}>{resumen}</Typography>
            </Box>

            {curso.secciones.length === 0 ? (
                <Typography sx={{ p: 3, fontSize: 14, color: tokens.text3 }}>Este curso aún no tiene secciones.</Typography>
            ) : plano ? (
                // Etapa actual: una fila por sección.
                <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                    {ubicaciones(curso).map((x) => (
                        <FilaLeccion key={x.leccion.id} seccion={x.seccion} leccion={x.leccion} actual={x.leccion.id === idActual}
                            titulo={`${x.numSeccion}. ${x.leccion.titulo}`} onAbrir={onAbrir} separador />
                    ))}
                </Box>
            ) : (
                curso.secciones.map((s, i) => <SeccionPlegable key={s.id} seccion={s} num={i + 1} idActual={idActual} onAbrir={onAbrir} />)
            )}
        </>
    );
};

/** Para cuando existan varias lecciones por sección. */
const SeccionPlegable = ({ seccion, num, idActual, onAbrir }: {
    seccion: ISeccionAlumno; num: number; idActual: string | null; onAbrir: (id: string) => void;
}) => {
    const [abierta, setAbierta] = useState(true);
    const min = minutosSeccion(seccion);
    const idPanel = `seccion-${seccion.id}`;
    return (
        <Box component="section" sx={{ borderBottom: `1px solid ${tokens.border}` }}>
            <ButtonBase onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} aria-controls={idPanel}
                sx={{ width: '100%', textAlign: 'left', px: 3, py: 2, gap: 2, bgcolor: tokens.bgSubtle, justifyContent: 'space-between', '&:hover': { bgcolor: tokens.hover } }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: 600 }}>{num}. {seccion.titulo}</Typography>
                    {seccion.incluida ? (
                        <Typography sx={{ fontSize: 13, color: tokens.text3, mt: 0.25 }}>
                            {seccion.lecciones.length} lecciones{min > 0 ? ` · ${min} min` : ''}
                        </Typography>
                    ) : (
                        <Typography sx={{ fontSize: 13, color: tokens.warning, mt: 0.25 }}>No incluida en tu acceso</Typography>
                    )}
                </Box>
                <ExpandMoreRounded sx={{ color: tokens.text3, transition: 'transform .2s', transform: abierta ? 'rotate(180deg)' : 'none' }} aria-hidden="true" />
            </ButtonBase>
            <Collapse in={abierta} id={idPanel}>
                <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                    {seccion.lecciones.map((l) => (
                        <FilaLeccion key={l.id} seccion={seccion} leccion={l} actual={l.id === idActual} titulo={l.titulo} onAbrir={onAbrir} />
                    ))}
                </Box>
            </Collapse>
        </Box>
    );
};

const FilaLeccion = ({ seccion, leccion, actual, titulo, onAbrir, separador }: {
    seccion: ISeccionAlumno; leccion: ILeccion; actual: boolean; titulo: string; onAbrir: (id: string) => void; separador?: boolean;
}) => {
    const estado = estadoLeccion(seccion, leccion);
    const disponible = estado === 'disponible';
    const posicion = disponible ? leerPosicion(leccion.id) : 0;
    const subtitulo = SUBTITULO[estado] ?? (posicion > 0 ? `Te quedaste en ${formatTiempo(posicion)}` : null);
    const icono: Record<EstadoLeccion, ReactNode> = {
        disponible  : actual
            ? <PlayCircleFilledRounded sx={{ fontSize: 24, color: tokens.accent }} />
            : <PlayCircleOutlineRounded sx={{ fontSize: 24, color: tokens.text3 }} />,
        bloqueada   : <LockOutlined sx={{ fontSize: 20, color: tokens.neutralDot }} />,
        preparando  : <ScheduleOutlined sx={{ fontSize: 22, color: tokens.text3 }} />,
        noDisponible: <VideocamOffOutlined sx={{ fontSize: 20, color: tokens.neutralDot }} />,
    };

    return (
        <Box component="li" sx={{ borderBottom: separador ? `1px solid ${tokens.borderSoft}` : 0 }}>
            <ButtonBase disabled={!disponible} onClick={() => onAbrir(leccion.id)} aria-current={actual ? 'true' : undefined}
                aria-label={`${titulo}${subtitulo ? `, ${subtitulo.toLowerCase()}` : ''}`}
                sx={{
                    width: '100%', textAlign: 'left', px: 3, py: 1.75, gap: 2, justifyContent: 'flex-start', minHeight: 60,
                    bgcolor: actual ? tokens.accentSoft : undefined,
                    '&:hover': { bgcolor: actual ? tokens.accentSoft : tokens.bgSubtle },
                    '&.Mui-disabled': { cursor: 'not-allowed', pointerEvents: 'auto' },
                }}>
                <Box sx={{ width: 24, display: 'grid', placeItems: 'center', flex: 'none' }} aria-hidden="true">{icono[estado]}</Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: actual ? 600 : 400, color: disponible ? tokens.text : tokens.text3 }}>{titulo}</Typography>
                    {subtitulo && (
                        <Typography sx={{ fontSize: 13, mt: 0.25, color: estado === 'bloqueada' ? tokens.warning : tokens.text3 }}>{subtitulo}</Typography>
                    )}
                </Box>
                {leccion.duracionSeg > 0 && (
                    <Typography sx={{ fontSize: 13, color: tokens.text3, fontVariantNumeric: 'tabular-nums', flex: 'none' }}>{formatTiempo(leccion.duracionSeg)}</Typography>
                )}
            </ButtonBase>
        </Box>
    );
};

const EsqueletoLeccion = () => (
    <Box sx={{ minHeight: '100vh', bgcolor: tokens.bg }}>
        <Box sx={{ height: 64, bgcolor: tokens.surface, borderBottom: `1px solid ${tokens.border}` }} />
        <Box sx={{ display: 'flex', gap: 3, p: 3.5, flexDirection: { xs: 'column', lg: 'row' } }}>
            <Box sx={{ flex: 1 }}>
                <Skeleton variant="rounded" sx={{ aspectRatio: '16 / 9', height: 'auto', borderRadius: 3 }} />
                <Skeleton variant="text" width={180} sx={{ mt: 3 }} />
                <Skeleton variant="text" width={360} height={44} />
            </Box>
            <Skeleton variant="rounded" sx={{ width: { xs: '100%', lg: ANCHO_PANEL }, height: 480 }} />
        </Box>
    </Box>
);
