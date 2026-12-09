import { useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import ListAltOutlined from '@mui/icons-material/ListAltOutlined';
import SignalCellularAltRounded from '@mui/icons-material/SignalCellularAltRounded';
import LocalOfferOutlined from '@mui/icons-material/LocalOfferOutlined';
import { colorCategoria, ctaSx, tokens } from '../theme/alumnoTema';
import { Ruta } from '../../../shared/ui/ui';
import { formatDuracion } from '../../Curso/utils/cursoUtils';
import type { ICursoCatalogo } from '../interface/IAlumno.interface';
import { useCatalogo } from '../hooks/useCatalogo';
import { parrafos } from '../api/AlumnoApi';
import { ChipCategoria, ImagenOpcional, InstructorMini, PortadaCurso } from '../components/AlumnoUi';

/** Ficha pública de un curso del catálogo: presentación, temario y "Ir al curso" / "Comprar". */
export const FichaCurso = () => {
    const { idCurso } = useParams();
    const navigate = useNavigate();
    const { cursos, cargando, error, recargar } = useCatalogo();
    const [compraAbierta, setCompraAbierta] = useState(false);
    const irAlCatalogo = () => navigate('/alumno/explorar');

    if (cargando) {
        return (
            <Box sx={{ display: 'flex', gap: 4, flexDirection: { xs: 'column', md: 'row' } }}>
                <Box sx={{ flex: 1 }}>
                    <Skeleton variant="text" width={200} />
                    <Skeleton variant="rounded" sx={{ aspectRatio: '16 / 9', height: 'auto', borderRadius: 5, mt: 2 }} />
                    <Skeleton variant="text" width="60%" height={48} sx={{ mt: 2 }} />
                </Box>
                <Skeleton variant="rounded" sx={{ width: { xs: '100%', md: 340 }, height: 360, borderRadius: 5 }} />
            </Box>
        );
    }
    if (error) return <Alert severity="error" action={<Button variant="outlined" onClick={recargar}>Reintentar</Button>}>{error}</Alert>;

    const curso = cursos.find((c) => c.idCurso === idCurso);
    if (!curso) {
        return (
            <Alert severity="info" action={<Button variant="outlined" onClick={irAlCatalogo}>Ver catálogo</Button>}>
                Este curso no existe o ya no está publicado.
            </Alert>
        );
    }

    const descripcion = parrafos(curso.descripcion);
    const accion = curso.tieneAcceso
        ? <Button variant="contained" fullWidth size="large" sx={{ ...ctaSx, minHeight: 52, fontSize: 16 }} onClick={() => navigate(`/alumno/curso/${curso.idCurso}`)}>Ir al curso 🚀</Button>
        : <Button variant="contained" fullWidth size="large" sx={{ ...ctaSx, minHeight: 52, fontSize: 16 }} onClick={() => setCompraAbierta(true)}>Comprar curso</Button>;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Ruta items={[{ label: 'Explorar cursos', onClick: irAlCatalogo }, { label: curso.titulo }]} />

            <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start', flexDirection: { xs: 'column', md: 'row' } }}>
                {/* Columna principal */}
                <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
                    <Box sx={{ borderRadius: 5, overflow: 'hidden', bgcolor: '#0B0F19', boxShadow: tokens.sombraHover }}>
                        {curso.videoPromoUrl ? (
                            <Box component="iframe" src={curso.videoPromoUrl} title={`Presentación: ${curso.titulo}`}
                                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen
                                sx={{ border: 0, width: '100%', aspectRatio: '16 / 9', display: 'block' }} />
                        ) : (
                            <PortadaCurso imagenUrl={curso.imagenUrl} titulo={curso.titulo} categoria={curso.categoria} grande />
                        )}
                    </Box>

                    <Box component="header">
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                            {curso.categoria && <ChipCategoria nombre={curso.categoria} />}
                            {curso.nivel && <Typography component="span" sx={{ fontSize: 13, fontWeight: 600, color: tokens.text3 }}>{curso.nivel}</Typography>}
                        </Box>
                        <Typography component="h1" sx={{ fontSize: { xs: 28, md: 38 }, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em', mt: 1 }}>{curso.titulo}</Typography>
                        {curso.descripcionCorta && <Typography sx={{ mt: 1, fontSize: 17, color: tokens.text2 }}>{curso.descripcionCorta}</Typography>}
                        {curso.instructor && <Box sx={{ mt: 2 }}><InstructorMini nombre={curso.instructor} fotoUrl={curso.instructorFotoUrl} tamano={36} /></Box>}
                    </Box>

                    {/* En pantallas angostas la acción va aquí, antes del contenido largo. */}
                    <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                        <TarjetaAccion curso={curso} accion={accion} />
                    </Box>

                    {descripcion.length > 0 && (
                        <Paper variant="outlined" component="section" aria-labelledby="titulo-descripcion" sx={{ p: 3, borderRadius: 4 }}>
                            <Typography id="titulo-descripcion" component="h2" sx={{ fontSize: 20, fontWeight: 800, mb: 1.5 }}>Sobre este curso</Typography>
                            {descripcion.map((p, i) => (
                                <Typography key={i} sx={{ fontSize: 15, lineHeight: 1.65, color: tokens.textMuted, '& + &': { mt: 1.5 } }}>{p}</Typography>
                            ))}
                        </Paper>
                    )}

                    <Temario curso={curso} />
                </Box>

                {/* Tarjeta lateral (escritorio) */}
                <Box sx={{ display: { xs: 'none', md: 'block' }, width: 340, flex: 'none', position: 'sticky', top: 88 }}>
                    <TarjetaAccion curso={curso} accion={accion} />
                </Box>
            </Box>

            <Dialog open={compraAbierta} onClose={() => setCompraAbierta(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Comprar “{curso.titulo}”</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ color: tokens.text2, lineHeight: 1.5 }}>
                        La compra en línea todavía no está disponible. Comunícate con el equipo para activar tu acceso; en cuanto se registre tu compra, el curso aparecerá en "Mis cursos".
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button variant="contained" sx={ctaSx} onClick={() => setCompraAbierta(false)}>Entendido</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

const TarjetaAccion = ({ curso, accion }: { curso: ICursoCatalogo; accion: ReactNode }) => {
    const datos = [
        curso.categoria && { icono: curso.categoriaIconoUrl
            ? <ImagenOpcional key={curso.categoriaIconoUrl} src={curso.categoriaIconoUrl} sx={{ width: 20, height: 20, objectFit: 'contain' }} />
            : <LocalOfferOutlined sx={iconoSx} />, texto: curso.categoria },
        curso.nivel && { icono: <SignalCellularAltRounded sx={iconoSx} />, texto: `Nivel ${curso.nivel.toLowerCase()}` },
        { icono: <ListAltOutlined sx={iconoSx} />, texto: `${curso.totalSecciones} ${curso.totalSecciones === 1 ? 'sección' : 'secciones'}` },
        curso.duracionTotalMin > 0 && { icono: <ScheduleOutlined sx={iconoSx} />, texto: formatDuracion(curso.duracionTotalMin) },
    ].filter(Boolean) as { icono: ReactNode; texto: string }[];

    return (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 5, display: 'flex', flexDirection: 'column', gap: 2.5, boxShadow: tokens.sombraHover, borderColor: '#E9D5FF' }}>
            {curso.tieneAcceso ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 14, fontWeight: 500, color: '#14532D' }}>
                    <CheckCircleRounded sx={{ color: tokens.success, fontSize: 20 }} aria-hidden="true" />
                    Ya tienes acceso a este curso
                </Box>
            ) : (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 14, fontWeight: 500, color: tokens.textMuted }}>
                    <LockOutlined sx={{ color: tokens.text3, fontSize: 20 }} aria-hidden="true" />
                    No lo tienes
                </Box>
            )}
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {datos.map((d) => (
                    <Box component="li" key={d.texto} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, fontSize: 15, color: tokens.textMuted }}>
                        <Box sx={{ width: 20, display: 'grid', placeItems: 'center' }} aria-hidden="true">{d.icono}</Box>
                        {d.texto}
                    </Box>
                ))}
            </Box>
            {accion}
        </Paper>
    );
};

const iconoSx = { fontSize: 20, color: tokens.text3 } as const;

const Temario = ({ curso }: { curso: ICursoCatalogo }) => (
    <Paper variant="outlined" component="section" aria-labelledby="titulo-temario" sx={{ borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ p: 3, borderBottom: `1px solid ${tokens.border}` }}>
            <Typography id="titulo-temario" component="h2" sx={{ fontSize: 20, fontWeight: 800 }}>Temario</Typography>
            <Typography sx={{ mt: 0.5, fontSize: 14, color: tokens.text2 }}>
                {curso.totalSecciones} {curso.totalSecciones === 1 ? 'sección' : 'secciones'}
            </Typography>
        </Box>
        {curso.secciones.length === 0 ? (
            <Typography sx={{ p: 3, fontSize: 14, color: tokens.text3 }}>El temario se publicará pronto.</Typography>
        ) : (
            <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {/* El backend ya las ordena por `orden`; el número mostrado es la posición (orden puede no ser correlativo). */}
                {[...curso.secciones].sort((a, b) => a.orden - b.orden).map((s, i) => (
                    <Box component="li" key={s.idSeccion} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', px: 3, py: 2, borderTop: i === 0 ? 0 : `1px solid ${tokens.borderSoft}` }}>
                        <Box sx={{ width: 32, height: 32, borderRadius: '50%', background: colorCategoria(curso.categoria ?? curso.titulo).degradado, display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: 800, color: '#fff', flex: 'none' }}>
                            {i + 1}
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontSize: 15, fontWeight: 500 }}>{s.titulo}</Typography>
                            {s.descripcion && <Typography sx={{ mt: 0.25, fontSize: 14, color: tokens.text3 }}>{s.descripcion}</Typography>}
                        </Box>
                        {s.imagenUrl && (
                            <ImagenOpcional key={s.imagenUrl} src={s.imagenUrl}
                                sx={{ width: 96, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 1.5, border: `1px solid ${tokens.border}`, flex: 'none', display: { xs: 'none', sm: 'block' } }} />
                        )}
                    </Box>
                ))}
            </Box>
        )}
    </Paper>
);
