import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import ExploreOutlined from '@mui/icons-material/ExploreOutlined';
import WorkspacePremiumOutlined from '@mui/icons-material/WorkspacePremiumOutlined';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import PlayCircleRounded from '@mui/icons-material/PlayCircleRounded';
import { Marca } from '../../../shared/ui/Marca';
import { colorCategoria, tokens } from '../theme/alumnoTema';
import { useAlumno } from '../context/alumnoContext';

/** Círculo con las iniciales del alumno (degradado). */
const CirculoIniciales = ({ tamano = 36 }: { tamano?: number }) => {
    const { alumno } = useAlumno();
    return (
        <Box aria-hidden="true" sx={{
            width: tamano, height: tamano, borderRadius: '50%', background: tokens.degradado, color: '#fff', flex: 'none',
            display: 'grid', placeItems: 'center', fontSize: tamano * 0.38, fontWeight: 800, boxShadow: '0 4px 12px rgba(124,58,237,.35)',
        }}>
            {alumno?.iniciales || <PersonOutlined sx={{ fontSize: tamano * 0.55 }} />}
        </Box>
    );
};

/** Botón de cuenta: avatar + primer nombre, con menú (mis cursos, admin, cerrar sesión). */
export const AvatarAlumno = () => {
    const navigate = useNavigate();
    const { alumno } = useAlumno();
    const [ancla, setAncla] = useState<HTMLElement | null>(null);
    const ir = (ruta: string) => { setAncla(null); navigate(ruta); };
    const cerrarSesion = () => {
        localStorage.removeItem('token');
        // Recarga completa para que la app vuelva a leer la sesión (igual que ante un 401).
        window.location.replace('/login');
    };

    return (
        <>
            <ButtonBase aria-label={alumno ? `Cuenta de ${alumno.nombre}` : 'Tu cuenta'} aria-haspopup="menu" aria-expanded={!!ancla}
                onClick={(e) => setAncla(e.currentTarget)}
                sx={{
                    display: 'flex', alignItems: 'center', gap: 1, p: 0.5, pr: { xs: 0.5, sm: 1.25 }, borderRadius: 999, flex: 'none',
                    border: `1px solid ${ancla ? '#D8B4FE' : tokens.border}`, bgcolor: tokens.surface, transition: 'border-color .15s, box-shadow .15s',
                    '&:hover': { borderColor: '#D8B4FE', boxShadow: '0 4px 14px rgba(124,58,237,.15)' },
                }}>
                <CirculoIniciales />
                {alumno && (
                    <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, fontSize: 14, fontWeight: 700, color: tokens.text, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {alumno.primerNombre}
                    </Box>
                )}
                <KeyboardArrowDownRounded sx={{ display: { xs: 'none', sm: 'block' }, fontSize: 20, color: tokens.text3, transition: 'transform .2s', transform: ancla ? 'rotate(180deg)' : 'none' }} />
            </ButtonBase>
            <Menu anchorEl={ancla} open={!!ancla} onClose={() => setAncla(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                slotProps={{ paper: { sx: { mt: 1, minWidth: 240, borderRadius: 3 } } }}>
                {alumno && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.25 }}>
                        <CirculoIniciales tamano={40} />
                        <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alumno.nombre}</Box>
                            <Box sx={{ fontSize: 12, color: tokens.text3 }}>Alumno</Box>
                        </Box>
                    </Box>
                )}
                {alumno && <Divider sx={{ my: 0.5 }} />}
                <MenuItem onClick={() => ir('/alumno')}><ListItemIcon><SchoolOutlined fontSize="small" /></ListItemIcon>Mis cursos</MenuItem>
                <MenuItem onClick={() => ir('/alumno/explorar')}><ListItemIcon><ExploreOutlined fontSize="small" /></ListItemIcon>Explorar cursos</MenuItem>
                <MenuItem onClick={() => ir('/')}><ListItemIcon><DashboardOutlined fontSize="small" /></ListItemIcon>Panel de administración</MenuItem>
                <Divider sx={{ my: 0.5 }} />
                <MenuItem onClick={cerrarSesion} sx={{ color: tokens.error }}>
                    <ListItemIcon><LogoutRounded fontSize="small" sx={{ color: tokens.error }} /></ListItemIcon>Cerrar sesión
                </MenuItem>
            </Menu>
        </>
    );
};

const ENLACES = [
    { to: '/alumno', label: 'Mis cursos', end: true, icono: <SchoolOutlined sx={{ fontSize: 20 }} /> },
    { to: '/alumno/explorar', label: 'Explorar', end: false, icono: <ExploreOutlined sx={{ fontSize: 20 }} /> },
    { to: '/alumno/certificados', label: 'Certificados', end: false, icono: <WorkspacePremiumOutlined sx={{ fontSize: 20 }} /> },
];

/** Layout de las pantallas generales del alumno: barra superior + contenido centrado. */
export const LayoutAlumno = ({ children }: { children: ReactNode }) => (
    <Box sx={{ minHeight: '100vh', bgcolor: tokens.bg }}>
        <Box component="header" sx={{
            position: 'sticky', top: 0, zIndex: 10, bgcolor: 'rgba(255,255,255,.9)', backdropFilter: 'saturate(180%) blur(14px)',
            borderBottom: `1px solid ${tokens.border}`, boxShadow: '0 4px 20px rgba(76,29,149,.05)',
        }}>
            {/* Franja de marca */}
            <Box aria-hidden="true" sx={{ height: 3, background: tokens.degradado }} />
            <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 1.5, md: 3 }, height: 68, display: 'flex', alignItems: 'center', gap: { xs: 1, md: 4 } }}>
                <Box component={NavLink} to="/alumno" aria-label="Tío Micky: inicio" sx={{ textDecoration: 'none', display: 'flex', flex: 'none', borderRadius: 2 }}>
                    <Box sx={{ display: { xs: 'none', sm: 'block' } }}><Marca tamano={38} texto={17} /></Box>
                    <Box sx={{ display: { xs: 'block', sm: 'none' } }}><Marca tamano={34} texto={0} /></Box>
                </Box>
                <Box component="nav" aria-label="Menú del alumno" sx={{ display: 'flex', gap: 0.5, flex: 1, minWidth: 0, justifyContent: { xs: 'center', sm: 'flex-start' } }}>
                    {ENLACES.map((e) => (
                        <Box key={e.to} component={NavLink} to={e.to} end={e.end} aria-label={e.label}
                            sx={{
                                display: 'flex', alignItems: 'center', gap: 0.75, height: 42, px: { xs: 1.5, sm: 2 }, borderRadius: 999, whiteSpace: 'nowrap',
                                fontSize: 14, fontWeight: 700, color: tokens.text2, textDecoration: 'none',
                                transition: 'background .2s, color .2s, box-shadow .2s, transform .15s',
                                '& svg': { color: tokens.text3, transition: 'color .2s' },
                                '&:hover': { color: tokens.accentHover, bgcolor: tokens.accentSoft, '& svg': { color: tokens.accent } },
                                '&.active': {
                                    color: '#fff', background: tokens.degradado, boxShadow: '0 6px 16px rgba(124,58,237,.35)',
                                    '& svg': { color: '#fff' },
                                },
                                '&:active': { transform: 'scale(.97)' },
                            }}>
                            {e.icono}
                            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{e.label}</Box>
                        </Box>
                    ))}
                </Box>
                <AvatarAlumno />
            </Box>
        </Box>
        <Box component="main" sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 3, md: 4 } }}>
            {children}
        </Box>
    </Box>
);

/** Encabezado con degradado de las pantallas generales (Mis cursos, Explorar). */
export const HeroAlumno = ({ children }: { children: ReactNode }) => (
    <Box component="section" sx={{
        position: 'relative', overflow: 'hidden', borderRadius: 5, color: '#fff',
        background: tokens.degradadoHero, px: { xs: 3, md: 5 }, py: { xs: 3.5, md: 5 },
        boxShadow: '0 18px 40px rgba(76,29,149,.25)',
    }}>
        {/* Círculos decorativos */}
        <Box aria-hidden="true" sx={{ position: 'absolute', width: 280, height: 280, borderRadius: '50%', right: -60, top: -110, bgcolor: 'rgba(255,255,255,.12)' }} />
        <Box aria-hidden="true" sx={{ position: 'absolute', width: 160, height: 160, borderRadius: '50%', right: 180, bottom: -90, bgcolor: 'rgba(255,255,255,.08)' }} />
        <Box sx={{ position: 'relative' }}>{children}</Box>
    </Box>
);

/** Dato destacado dentro del hero ("3 cursos", "12 secciones"). */
export const DatoHero = ({ valor, texto }: { valor: ReactNode; texto: string }) => (
    <Box sx={{ px: 2, py: 1.25, borderRadius: 3, bgcolor: 'rgba(255,255,255,.16)', border: '1px solid rgba(255,255,255,.22)', backdropFilter: 'blur(4px)' }}>
        <Box sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1.1 }}>{valor}</Box>
        <Box sx={{ fontSize: 13, opacity: 0.9 }}>{texto}</Box>
    </Box>
);

/** Etiqueta de categoría con su color. */
export const ChipCategoria = ({ nombre, sx }: { nombre: string; sx?: object }) => {
    const c = colorCategoria(nombre);
    return (
        <Box component="span" sx={[{
            display: 'inline-flex', alignItems: 'center', height: 24, px: 1.25, borderRadius: 999,
            fontSize: 12, fontWeight: 700, color: c.fuerte, bgcolor: c.suave, whiteSpace: 'nowrap',
        }, sx ?? {}]}>
            {nombre}
        </Box>
    );
};

/**
 * Portada del curso: imagen, o (si no tiene o no carga) un degradado del color de su categoría
 * con el título del curso.
 */
export const PortadaCurso = ({ imagenUrl, titulo, categoria, proporcion = '16 / 9', grande = false }: {
    imagenUrl: string | null; titulo: string; categoria?: string | null; proporcion?: string; grande?: boolean;
}) => {
    const [fallida, setFallida] = useState<string | null>(null);
    if (imagenUrl && fallida !== imagenUrl) {
        return (
            <Box component="img" src={imagenUrl} alt="" loading="lazy" onError={() => setFallida(imagenUrl)}
                sx={{ aspectRatio: proporcion, width: '100%', objectFit: 'cover', display: 'block', bgcolor: tokens.hover }} />
        );
    }
    const c = colorCategoria(categoria ?? titulo);
    return (
        <Box aria-hidden="true" sx={{
            position: 'relative', overflow: 'hidden', aspectRatio: proporcion, width: '100%', background: c.degradado,
            display: 'flex', alignItems: 'flex-end', p: grande ? 4 : 2.5, color: '#fff',
        }}>
            <Box sx={{ position: 'absolute', width: '60%', aspectRatio: '1', borderRadius: '50%', right: '-18%', top: '-40%', bgcolor: 'rgba(255,255,255,.15)' }} />
            <PlayCircleRounded sx={{ position: 'absolute', right: grande ? 32 : 16, top: grande ? 28 : 14, fontSize: grande ? 64 : 36, opacity: 0.85 }} />
            <Box sx={{
                position: 'relative', fontWeight: 800, lineHeight: 1.15, fontSize: grande ? 32 : 20, letterSpacing: '-0.01em',
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: '80%',
                textShadow: '0 2px 12px rgba(0,0,0,.18)',
            }}>
                {titulo}
            </Box>
        </Box>
    );
};

/** <img> que se oculta si no carga (íconos y miniaturas opcionales). */
export const ImagenOpcional = ({ src, sx }: { src: string; sx?: object }) => {
    const [fallida, setFallida] = useState(false);
    if (fallida) return null;
    return <Box component="img" src={src} alt="" loading="lazy" onError={() => setFallida(true)} sx={sx} />;
};

/** Foto (o inicial) + nombre del instructor. */
export const InstructorMini = ({ nombre, fotoUrl, tamano = 28 }: { nombre: string; fotoUrl: string | null; tamano?: number }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
        <Avatar src={fotoUrl ?? undefined} alt="" sx={{ width: tamano, height: tamano, fontSize: tamano * 0.45, fontWeight: 700, background: tokens.degradado, color: '#fff' }}>
            {nombre.charAt(0)}
        </Avatar>
        <Box component="span" sx={{ fontSize: 14, fontWeight: 500, color: tokens.text2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nombre}</Box>
    </Box>
);
