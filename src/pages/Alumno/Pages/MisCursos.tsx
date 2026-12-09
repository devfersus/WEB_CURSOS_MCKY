import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import ExploreOutlined from '@mui/icons-material/ExploreOutlined';
import RocketLaunchOutlined from '@mui/icons-material/RocketLaunchOutlined';
import { ctaSx, tarjetaSx, tokens } from '../theme/alumnoTema';
import type { ICursoAlumno } from '../interface/IAlumno.interface';
import { useAlumno } from '../context/alumnoContext';
import { ChipCategoria, DatoHero, HeroAlumno, PortadaCurso } from '../components/AlumnoUi';
import { accesoIncompleto, diasHasta, formatFechaCorta, leccionesDisponibles } from '../utils/alumnoUtils';

/** Días restantes por debajo de los cuales el acceso se resalta en naranja. */
const DIAS_AVISO = 30;

// Pendiente en el backend (ver API_ALUMNO.md → "Lo que aún no existe"): progreso, "Continúa donde te quedaste",
// pestañas En curso / Completados. Mientras tanto se ocultan.

export const MisCursos = () => {
    const navigate = useNavigate();
    const { cargando, error, alumno, cursos, recargar } = useAlumno();

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <Skeleton variant="rounded" height={200} sx={{ borderRadius: 5 }} />
                <Box sx={gridSx}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={380} sx={{ borderRadius: 4 }} />)}</Box>
            </Box>
        );
    }
    if (error) return <Alert severity="error" action={<Button variant="outlined" onClick={recargar}>Reintentar</Button>}>{error}</Alert>;

    const videosListos = cursos.reduce((t, c) => t + leccionesDisponibles(c).length, 0);
    const explorar = () => navigate('/alumno/explorar');

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 4, md: 5 } }}>
            <HeroAlumno>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <Box sx={{ maxWidth: 560 }}>
                        <Typography component="h1" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
                            {alumno ? `¡Hola, ${alumno.primerNombre}!` : '¡Hola!'} <Box component="span" role="img" aria-label="saludo">👋</Box>
                        </Typography>
                        <Typography sx={{ mt: 1, fontSize: { xs: 15, md: 17 }, opacity: 0.92 }}>
                            {cursos.length === 0
                                ? 'Tu próxima habilidad te está esperando. Elige un curso y empieza hoy.'
                                : 'Sigue donde lo dejaste. Un video más hoy suma mucho mañana.'}
                        </Typography>
                    </Box>
                    {cursos.length > 0 && (
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                            <DatoHero valor={cursos.length} texto={cursos.length === 1 ? 'curso' : 'cursos'} />
                            <DatoHero valor={videosListos} texto={videosListos === 1 ? 'video listo' : 'videos listos'} />
                        </Box>
                    )}
                </Box>
            </HeroAlumno>

            <Box component="section" aria-labelledby="titulo-mis-cursos">
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
                    <Typography id="titulo-mis-cursos" component="h2" sx={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.01em' }}>
                        Mis cursos
                    </Typography>
                    {cursos.length > 0 && (
                        <Button startIcon={<ExploreOutlined />} onClick={explorar} sx={{ color: tokens.accentHover, fontWeight: 700 }}>
                            Explorar más
                        </Button>
                    )}
                </Box>

                {cursos.length === 0 ? (
                    <Paper variant="outlined" sx={{ borderRadius: 4, p: { xs: 4, md: 6 }, textAlign: 'center', borderStyle: 'dashed', borderColor: '#D8B4FE', bgcolor: tokens.rowActive }}>
                        <Box sx={{ width: 64, height: 64, mx: 'auto', borderRadius: '50%', background: tokens.degradado, display: 'grid', placeItems: 'center', color: '#fff', mb: 2 }}>
                            <RocketLaunchOutlined sx={{ fontSize: 32 }} />
                        </Box>
                        <Typography sx={{ fontSize: 20, fontWeight: 800 }}>Aún no tienes cursos</Typography>
                        <Typography sx={{ mt: 1, fontSize: 15, color: tokens.text2, maxWidth: 420, mx: 'auto' }}>
                            Cuando compres un curso o se active tu suscripción, aparecerá aquí.
                        </Typography>
                        <Button variant="contained" onClick={explorar} sx={{ ...ctaSx, mt: 3, px: 3 }}>Explorar cursos</Button>
                    </Paper>
                ) : (
                    <Box sx={gridSx}>
                        {cursos.map((c) => <CursoCard key={c.id} curso={c} onAbrir={() => navigate(`/alumno/curso/${c.id}`)} />)}
                    </Box>
                )}
            </Box>
        </Box>
    );
};

const gridSx = { display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } } as const;

// ── Tarjeta de curso ─────────────────────────────────────────────────────────
const CursoCard = ({ curso, onAbrir }: { curso: ICursoAlumno; onAbrir: () => void }) => {
    const disponibles = leccionesDisponibles(curso).length;
    const detalle = [
        `${curso.totalSecciones} ${curso.totalSecciones === 1 ? 'sección' : 'secciones'}`,
        accesoIncompleto(curso) ? `${curso.seccionesIncluidas} de ${curso.totalSecciones} incluidas` : null,
    ].filter(Boolean).join(' · ');

    const dias = curso.finAcceso ? diasHasta(curso.finAcceso) : null;
    const porVencer = dias !== null && dias <= DIAS_AVISO;
    const acceso = curso.finAcceso === null ? 'Acceso sin fecha de fin'
        : porVencer ? (dias! <= 0 ? 'Vence hoy' : `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}`)
        : `Acceso hasta el ${formatFechaCorta(curso.finAcceso)}`;

    return (
        <Paper component="article" sx={{ ...tarjetaSx, display: 'flex', flexDirection: 'column', bgcolor: tokens.surface }}>
            <Box sx={{ position: 'relative' }}>
                <PortadaCurso imagenUrl={curso.imagenUrl} titulo={curso.titulo} categoria={curso.categoria} proporcion="16 / 8" />
                {disponibles > 0 && (
                    <Box sx={{ position: 'absolute', left: 12, bottom: 12, display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1.25, height: 26, borderRadius: 999, bgcolor: 'rgba(17,24,39,.72)', color: '#fff', fontSize: 12, fontWeight: 700, backdropFilter: 'blur(4px)' }}>
                        <PlayArrowRounded sx={{ fontSize: 16 }} />
                        {disponibles} {disponibles === 1 ? 'video listo' : 'videos listos'}
                    </Box>
                )}
            </Box>
            <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', flex: 1, gap: 1 }}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    {curso.categoria && <ChipCategoria nombre={curso.categoria} />}
                    {curso.nivel && <Typography component="span" sx={{ fontSize: 12, fontWeight: 600, color: tokens.text3 }}>{curso.nivel}</Typography>}
                </Box>
                <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.3, letterSpacing: '-0.01em' }}>{curso.titulo}</Typography>
                {curso.instructor && <Typography sx={{ fontSize: 14, color: tokens.text2 }}>con {curso.instructor}</Typography>}

                <Typography sx={{ mt: 0.5, fontSize: 13, color: tokens.text3 }}>{detalle}</Typography>
                <Box sx={{
                    alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 1.25, height: 28, borderRadius: 999, fontSize: 13, fontWeight: 600,
                    color: porVencer ? tokens.warning : tokens.text2, bgcolor: porVencer ? '#FFF7ED' : tokens.hover,
                }}>
                    <ScheduleOutlined sx={{ fontSize: 16 }} aria-hidden="true" />
                    {acceso}
                </Box>

                <Box sx={{ flex: 1 }} />
                {disponibles > 0 ? (
                    <Button fullWidth variant="contained" startIcon={<PlayArrowRounded />} onClick={onAbrir} sx={{ ...ctaSx, mt: 1.5 }}>
                        Ver curso
                    </Button>
                ) : (
                    <Button fullWidth variant="outlined" onClick={onAbrir} sx={{ mt: 1.5 }}>Ver contenido</Button>
                )}
            </Box>
        </Paper>
    );
};
