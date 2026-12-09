import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import OndemandVideoIcon from '@mui/icons-material/OndemandVideo';

import { seguridadRoutes, type SeguridadRoute } from '../../../shared/routes/seguridad.routes';
import { cursoRoutes } from '../../../shared/routes/curso.routes';
import { ventasRoutes } from '../../../shared/routes/ventas.routes';
import { RouteErrorBoundary } from '../../../shared/ui/RouteErrorBoundary';
import { Ruta } from '../../../shared/ui/ui';
import { Marca } from '../../../shared/ui/Marca';
import { tokens } from '../../../shared/theme/theme';

const DRAWER_WIDTH = 240;

const GRUPOS: { label: string; routes: SeguridadRoute[] }[] = [
  { label: 'Maestros',                 routes: cursoRoutes     },
  { label: 'Ventas',                   routes: ventasRoutes    },
  { label: 'Seguridad',                routes: seguridadRoutes },
];

const ALL_ROUTES = GRUPOS.flatMap((g) => g.routes);
const RUTA_INICIO = '/curso/cursos';

interface DrawerDemoProps {
  onLogout: () => void;
}

export default function DrawerDemo({ onLogout }: DrawerDemoProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const muiTheme = useTheme();
  const escritorio = useMediaQuery(muiTheme.breakpoints.up('md'));
  const [movilAbierto, setMovilAbierto] = useState(false);
  const [promises, setPromises] = useState<Map<string, Promise<unknown>>>(new Map());
  const fetchedIds = useRef(new Set<string>());

  const activeRoute = ALL_ROUTES.find((r) => r.path === location.pathname) ?? null;
  const activeGroup = activeRoute ? GRUPOS.find((g) => g.routes.includes(activeRoute)) : undefined;

  const cargar = (route: SeguridadRoute, forzar = false) => {
    if (forzar || !fetchedIds.current.has(route.id)) {
      fetchedIds.current.add(route.id);
      // Evita promesas rechazadas "no manejadas": el error lo muestra RouteErrorBoundary vía use().
      const p = route.fetcher();
      p.catch(() => {});
      setPromises((prev) => new Map(prev).set(route.id, p));
    }
  };

  // Cargar datos al navegar directamente por URL
  useEffect(() => {
    if (activeRoute) cargar(activeRoute);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoute?.id]);

  const handleSelect = (route: SeguridadRoute) => {
    navigate(route.path);
    cargar(route);
    setMovilAbierto(false);
  };

  // Redirigir raíz → primer módulo
  if (location.pathname === '/') return <Navigate to={RUTA_INICIO} replace />;

  const activePromise = activeRoute ? promises.get(activeRoute.id) : undefined;

  const menu = (
    <Box component="nav" aria-label="Menú principal" sx={{ display: 'flex', flexDirection: 'column', height: '100%', px: 1.5, py: 2.5 }}>
      <Box sx={{ px: 1, pt: 0.5, pb: 2.5 }}><Marca /></Box>

      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {GRUPOS.map((group) => (
          <Box key={group.label} sx={{ mb: 1.5 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 500, color: tokens.text3, px: 1.5, py: 1 }}>
              {group.label}
            </Typography>
            <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {group.routes.map((route) => {
                const activo = activeRoute?.id === route.id;
                return (
                  <ListItemButton
                    key={route.id}
                    selected={activo}
                    aria-current={activo ? 'page' : undefined}
                    onClick={() => handleSelect(route)}
                    sx={{
                      minHeight: 40, px: 1.5, borderRadius: 2, color: tokens.textMuted,
                      '& .MuiListItemIcon-root': { color: tokens.text3, minWidth: 32 },
                      '&:hover': { bgcolor: tokens.hover, color: tokens.text },
                      '&.Mui-selected, &.Mui-selected:hover': {
                        bgcolor: tokens.accentSoft, color: tokens.accentHover,
                        '& .MuiListItemIcon-root': { color: tokens.accentHover },
                      },
                    }}
                  >
                    <ListItemIcon>{route.icon}</ListItemIcon>
                    <ListItemText primary={route.label} slotProps={{ primary: { fontSize: 14, fontWeight: activo ? 600 : 400 } }} />
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        ))}

        {/* Prototipo del módulo Alumno: tiene su propio layout, por eso no es una ruta del menú. */}
        <Box sx={{ mb: 1.5 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 500, color: tokens.text3, px: 1.5, py: 1 }}>
            Alumno
          </Typography>
          <ListItemButton
            onClick={() => navigate('/alumno')}
            sx={{
              minHeight: 40, px: 1.5, borderRadius: 2, color: tokens.textMuted,
              '& .MuiListItemIcon-root': { color: tokens.text3, minWidth: 32 },
              '&:hover': { bgcolor: tokens.hover, color: tokens.text },
            }}
          >
            <ListItemIcon><OndemandVideoIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="Vista del alumno" secondary="Prototipo"
              slotProps={{ primary: { fontSize: 14 }, secondary: { fontSize: 12 } }} />
          </ListItemButton>
        </Box>
      </Box>

      <Box sx={{ borderTop: `1px solid ${tokens.border}`, pt: 1.5, mt: 1 }}>
        <Button fullWidth startIcon={<LogoutIcon fontSize="small" />} onClick={onLogout} sx={{ justifyContent: 'flex-start' }}>
          Cerrar sesión
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden', bgcolor: tokens.bg }}>
      <Drawer
        variant={escritorio ? 'permanent' : 'temporary'}
        open={escritorio || movilAbierto}
        onClose={() => setMovilAbierto(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: escritorio ? DRAWER_WIDTH : 0,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRight: `1px solid ${tokens.border}`, bgcolor: tokens.surface },
        }}
      >
        {menu}
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, overflowY: 'auto', height: '100vh' }}>
        {!escritorio && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1, bgcolor: tokens.surface, borderBottom: `1px solid ${tokens.border}`, position: 'sticky', top: 0, zIndex: 2 }}>
            <IconButton aria-label="Abrir menú" onClick={() => setMovilAbierto(true)}><MenuIcon /></IconButton>
            <Marca tamano={32} texto={16} />
          </Box>
        )}

        <Box sx={{ px: { xs: 2, md: 5 }, py: { xs: 3, md: 4 } }}>
          {/* Las pantallas con encabezado propio (módulo Cursos) dibujan su ruta y título. */}
          {activeRoute && !activeRoute.ocultarTitulo && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 3, maxWidth: 1200 }}>
              <Ruta items={[{ label: activeGroup?.label ?? '' }, { label: activeRoute.label }]} />
              <Typography component="h1" variant="h1">{activeRoute.label}</Typography>
            </Box>
          )}

          {activeRoute && activePromise && (
            <RouteErrorBoundary key={activeRoute.id} onReintentar={() => cargar(activeRoute, true)}>
              {activeRoute.render(activePromise)}
            </RouteErrorBoundary>
          )}
        </Box>
      </Box>
    </Box>
  );
}
