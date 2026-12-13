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
import CircularProgress from '@mui/material/CircularProgress';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import LockIcon from '@mui/icons-material/Lock';
import OndemandVideoIcon from '@mui/icons-material/OndemandVideo';

import { seguridadRoutes, type SeguridadRoute } from '../../../shared/routes/seguridad.routes';
import { cursoRoutes } from '../../../shared/routes/curso.routes';
import { ventasRoutes } from '../../../shared/routes/ventas.routes';
import { RouteErrorBoundary } from '../../../shared/ui/RouteErrorBoundary';
import { Ruta } from '../../../shared/ui/ui';
import { Marca } from '../../../shared/ui/Marca';
import { tokens } from '../../../shared/theme/theme';
import { useAcceso } from '../../../shared/context/AccesoContext';

const DRAWER_WIDTH = 240;

const GRUPOS: { label: string; routes: SeguridadRoute[] }[] = [
  { label: 'Maestros',  routes: cursoRoutes     },
  { label: 'Ventas',    routes: ventasRoutes    },
  { label: 'Seguridad', routes: seguridadRoutes },
];

const ALL_ROUTES = GRUPOS.flatMap((g) => g.routes);

interface DrawerDemoProps {
  onLogout: () => void;
}

export default function DrawerDemo({ onLogout }: DrawerDemoProps) {
  const navigate   = useNavigate();
  const location   = useLocation();
  const muiTheme   = useTheme();
  const escritorio = useMediaQuery(muiTheme.breakpoints.up('md'));
  const { tieneAcceso, cargando: cargandoPermisos } = useAcceso();

  const [movilAbierto, setMovilAbierto] = useState(false);
  const [promises,     setPromises]     = useState<Map<string, Promise<unknown>>>(new Map());
  const fetchedIds = useRef(new Set<string>());

  const activeRoute = ALL_ROUTES.find((r) => r.path === location.pathname) ?? null;
  const activeGroup = activeRoute ? GRUPOS.find((g) => g.routes.includes(activeRoute)) : undefined;

  // Helpers de acceso
  const estaPermitido = (route: SeguridadRoute): boolean => {
    if (!route.permisoMenu) return true;
    const { modulo, subModulo, accion } = route.permisoMenu;
    return tieneAcceso(modulo, subModulo, accion);
  };

  const activoPermitido = activeRoute ? estaPermitido(activeRoute) : true;

  // Grupos filtrados para el menú (ocultamos los vacíos)
  const GRUPOS_FILTRADOS = GRUPOS.map((g) => ({
    ...g,
    routes: g.routes.filter(estaPermitido),
  })).filter((g) => g.routes.length > 0);

  const cargar = (route: SeguridadRoute, forzar = false) => {
    if (!estaPermitido(route)) return;
    if (forzar || !fetchedIds.current.has(route.id)) {
      fetchedIds.current.add(route.id);
      const p = route.fetcher();
      p.catch(() => {});
      setPromises((prev) => new Map(prev).set(route.id, p));
    }
  };

  // Cargar datos al navegar por URL — esperar a que los permisos estén listos
  useEffect(() => {
    if (activeRoute && !cargandoPermisos) cargar(activeRoute);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoute?.id, cargandoPermisos]);

  const handleSelect = (route: SeguridadRoute) => {
    navigate(route.path);
    cargar(route);
    setMovilAbierto(false);
  };

  // Primera ruta accesible (para redirect desde "/")
  const primeraRutaAccesible = (): string | null => {
    if (cargandoPermisos) return null;
    for (const g of GRUPOS) {
      for (const r of g.routes) {
        if (estaPermitido(r)) return r.path;
      }
    }
    return null;
  };

  // Redirigir raíz → primera ruta accesible (una vez cargados los permisos)
  if (location.pathname === '/') {
    const ruta = primeraRutaAccesible();
    if (ruta) return <Navigate to={ruta} replace />;
  }

  const activePromise = activeRoute ? promises.get(activeRoute.id) : undefined;

  // Items del menú
  const menuItems = cargandoPermisos ? (
    <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
      <CircularProgress size={22} />
    </Box>
  ) : (
    GRUPOS_FILTRADOS.map((group) => (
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
    ))
  );

  const menu = (
    <Box component="nav" aria-label="Menú principal" sx={{ display: 'flex', flexDirection: 'column', height: '100%', px: 1.5, py: 2.5 }}>
      <Box sx={{ px: 1, pt: 0.5, pb: 2.5 }}><Marca /></Box>

      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {menuItems}

        {/* Prototipo del módulo Alumno */}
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

  // Contenido del área principal
  const renderContenido = () => {
    if (!activeRoute || !activePromise) return null;

    if (!activoPermitido) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 8 }}>
          <LockIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
          <Typography variant="h6" color="text.secondary">Sin acceso</Typography>
          <Typography variant="body2" color="text.disabled">
            No tiene permiso para acceder a este módulo.
          </Typography>
        </Box>
      );
    }

    return (
      <RouteErrorBoundary key={activeRoute.id} onReintentar={() => cargar(activeRoute, true)}>
        {activeRoute.render(activePromise, tieneAcceso)}
      </RouteErrorBoundary>
    );
  };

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
          {activeRoute && !activeRoute.ocultarTitulo && activoPermitido && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 3, maxWidth: 1200 }}>
              <Ruta items={[{ label: activeGroup?.label ?? '' }, { label: activeRoute.label }]} />
              <Typography component="h1" variant="h1">{activeRoute.label}</Typography>
            </Box>
          )}

          {renderContenido()}
        </Box>
      </Box>
    </Box>
  );
}
