import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import InputBase from '@mui/material/InputBase';
import SearchRounded from '@mui/icons-material/SearchRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import ListAltOutlined from '@mui/icons-material/ListAltOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import { EstadoVacio } from '../../../shared/ui/ui';
import { formatDuracion } from '../../Curso/utils/cursoUtils';
import { colorCategoria, tarjetaSx, tokens } from '../theme/alumnoTema';
import type { ICursoCatalogo } from '../interface/IAlumno.interface';
import { useCatalogo } from '../hooks/useCatalogo';
import { ChipCategoria, DatoHero, HeroAlumno, InstructorMini, PortadaCurso } from '../components/AlumnoUi';

const TODAS = '__todas__';

/** Minúsculas y sin tildes, para buscar "diseno" y encontrar "Diseño". */
const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const ExplorarCursos = () => {
    const navigate = useNavigate();
    const { cursos, cargando, error, recargar } = useCatalogo();
    const [busqueda, setBusqueda] = useState('');
    const [categoria, setCategoria] = useState(TODAS);

    const categorias = useMemo(
        () => [...new Set(cursos.map((c) => c.categoria).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b, 'es')),
        [cursos],
    );

    const visibles = useMemo(() => {
        const q = normalizar(busqueda.trim());
        return cursos.filter((c) =>
            (categoria === TODAS || c.categoria === categoria)
            && (!q || normalizar([c.titulo, c.descripcionCorta, c.instructor, c.categoria].filter(Boolean).join(' ')).includes(q)));
    }, [cursos, busqueda, categoria]);

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Skeleton variant="rounded" height={230} sx={{ borderRadius: 5 }} />
                <Box sx={gridSx}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={380} sx={{ borderRadius: 4 }} />)}</Box>
            </Box>
        );
    }
    if (error) return <Alert severity="error" action={<Button variant="outlined" onClick={recargar}>Reintentar</Button>}>{error}</Alert>;

    const tuyos = cursos.filter((c) => c.tieneAcceso).length;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
            <HeroAlumno>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <Box sx={{ flex: '1 1 420px', maxWidth: 620 }}>
                        <Typography component="h1" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
                            ¿Qué quieres aprender hoy?
                        </Typography>
                        <Typography sx={{ mt: 1, fontSize: { xs: 15, md: 17 }, opacity: 0.92 }}>
                            {cursos.length === 0 ? 'Pronto habrá cursos publicados.' : 'Encuentra tu próximo curso y sube de nivel.'}
                        </Typography>
                        {cursos.length > 0 && (
                            <Box component="label" sx={{
                                mt: 2.5, display: 'flex', alignItems: 'center', gap: 1.25, px: 2, height: 52, borderRadius: 999,
                                bgcolor: '#fff', color: tokens.text, boxShadow: '0 10px 24px rgba(17,24,39,.18)',
                                '&:focus-within': { outline: '3px solid rgba(255,255,255,.6)' },
                            }}>
                                <SearchRounded sx={{ color: tokens.accent }} />
                                <InputBase value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Busca un curso, tema o instructor"
                                    inputProps={{ 'aria-label': 'Buscar cursos' }} sx={{ flex: 1, fontSize: 15 }} />
                            </Box>
                        )}
                    </Box>
                    {cursos.length > 0 && (
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                            <DatoHero valor={cursos.length} texto={cursos.length === 1 ? 'curso' : 'cursos'} />
                            <DatoHero valor={tuyos} texto={tuyos === 1 ? 'ya es tuyo' : 'ya son tuyos'} />
                        </Box>
                    )}
                </Box>
            </HeroAlumno>

            {categorias.length > 1 && (
                <Box role="group" aria-label="Filtrar por categoría" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {[TODAS, ...categorias].map((cat) => {
                        const activa = categoria === cat;
                        const c = cat === TODAS ? null : colorCategoria(cat);
                        return (
                            <ButtonBase key={cat} onClick={() => setCategoria(cat)} aria-pressed={activa}
                                sx={{
                                    height: 40, px: 2, borderRadius: 999, fontSize: 14, fontWeight: 700, transition: 'all .15s',
                                    border: `1.5px solid ${activa ? 'transparent' : tokens.border}`,
                                    background: activa ? (c?.degradado ?? tokens.degradado) : tokens.surface,
                                    color: activa ? '#fff' : (c?.fuerte ?? tokens.textMuted),
                                    boxShadow: activa ? '0 6px 16px rgba(17,24,39,.15)' : 'none',
                                    '&:hover': { borderColor: activa ? 'transparent' : (c?.fuerte ?? tokens.accent) },
                                }}>
                                {cat === TODAS ? '✨ Todas' : cat}
                            </ButtonBase>
                        );
                    })}
                </Box>
            )}

            {cursos.length === 0 ? (
                <Paper variant="outlined" sx={{ borderRadius: 4 }}><EstadoVacio titulo="Aún no hay cursos" texto="Cuando se publiquen cursos, aparecerán aquí." /></Paper>
            ) : visibles.length === 0 ? (
                <Paper variant="outlined" sx={{ borderRadius: 4 }}>
                    <EstadoVacio titulo="No encontramos cursos con ese filtro" texto="Prueba con otra palabra o elige otra categoría."
                        accion={<Button variant="outlined" onClick={() => { setBusqueda(''); setCategoria(TODAS); }}>Limpiar filtros</Button>} />
                </Paper>
            ) : (
                <Box sx={gridSx}>
                    {visibles.map((c) => <TarjetaCatalogo key={c.idCurso} curso={c} onAbrir={() => navigate(`/alumno/explorar/${c.idCurso}`)} />)}
                </Box>
            )}
        </Box>
    );
};

const gridSx = { display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } } as const;

const TarjetaCatalogo = ({ curso, onAbrir }: { curso: ICursoCatalogo; onAbrir: () => void }) => (
    <Paper component="article" sx={{ ...tarjetaSx, display: 'flex', bgcolor: tokens.surface }}>
        <ButtonBase onClick={onAbrir} aria-label={`Ver ${curso.titulo}`}
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', width: '100%', '&:hover h3': { color: tokens.accentHover } }}>
            <Box sx={{ position: 'relative' }}>
                <PortadaCurso imagenUrl={curso.imagenUrl} titulo={curso.titulo} categoria={curso.categoria} proporcion="16 / 8" />
                {curso.tieneAcceso ? (
                    <Box sx={{ ...insigniaSx, bgcolor: '#16A34A', color: '#fff' }}>
                        <CheckCircleRounded sx={{ fontSize: 16 }} aria-hidden="true" /> Ya lo tienes
                    </Box>
                ) : (
                    <Box sx={{ ...insigniaSx, bgcolor: 'rgba(255,255,255,.95)', color: tokens.textMuted }}>
                        <LockOutlined sx={{ fontSize: 15 }} aria-hidden="true" /> No lo tienes
                    </Box>
                )}
            </Box>
            <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1, flex: 1 }}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    {curso.categoria && <ChipCategoria nombre={curso.categoria} />}
                    {curso.nivel && <Typography component="span" sx={{ fontSize: 12, fontWeight: 600, color: tokens.text3 }}>{curso.nivel}</Typography>}
                </Box>
                <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.3, letterSpacing: '-0.01em', transition: 'color .15s' }}>
                    {curso.titulo}
                </Typography>
                {curso.descripcionCorta && (
                    <Typography sx={{ fontSize: 14, color: tokens.text2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {curso.descripcionCorta}
                    </Typography>
                )}
                <Box sx={{ flex: 1 }} />
                {curso.instructor && <Box sx={{ mt: 1 }}><InstructorMini nombre={curso.instructor} fotoUrl={curso.instructorFotoUrl} /></Box>}
                <Box sx={{ mt: 0.5, display: 'flex', gap: 2, fontSize: 13, fontWeight: 600, color: tokens.text3 }}>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                        <ListAltOutlined sx={{ fontSize: 16 }} aria-hidden="true" />
                        {curso.totalSecciones} {curso.totalSecciones === 1 ? 'sección' : 'secciones'}
                    </Box>
                    {curso.duracionTotalMin > 0 && (
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                            <ScheduleOutlined sx={{ fontSize: 16 }} aria-hidden="true" />
                            {formatDuracion(curso.duracionTotalMin)}
                        </Box>
                    )}
                </Box>
            </Box>
        </ButtonBase>
    </Paper>
);

const insigniaSx = {
    position: 'absolute', top: 12, left: 12, display: 'inline-flex', alignItems: 'center', gap: 0.5,
    height: 28, px: 1.25, borderRadius: 999, fontSize: 12, fontWeight: 700, boxShadow: '0 4px 12px rgba(17,24,39,.15)',
} as const;
