import { Suspense, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { ListSkeleton } from '../components/ListSkeleton';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import FolderIcon from '@mui/icons-material/Folder';
import BoltIcon from '@mui/icons-material/Bolt';
import LockIcon from '@mui/icons-material/Lock';
import BusinessIcon from '@mui/icons-material/Business';
import PersonIcon from '@mui/icons-material/Person';
import type { TieneAcceso } from '../context/AccesoContext';

import Modulos from '../../pages/Seguridad/Modulo/Modulo';
import { getModuloAll } from '../../pages/Seguridad/Modulo/api/getModulos.action';
import type { IModulo } from '../../pages/Seguridad/Modulo/interface/IModulo.interface';

import Submodulos from '../../pages/Seguridad/SubModulo/Submodulo';
import { getSubmoduloAll } from '../../pages/Seguridad/SubModulo/api/getSubmodulos.action';
import type { ISubmoduloListar } from '../../pages/Seguridad/SubModulo/CasoUso/Listar/interface/ISubmoduloListar.interface';

import Acciones from '../../pages/Seguridad/Accion/Accion';
import { getAccionAll } from '../../pages/Seguridad/Accion/api/getAccions.action';
import type { IAccion } from '../../pages/Seguridad/Accion/interface/IAccion.interface';

import Permisos from '../../pages/Seguridad/Permiso/Permiso';
import { getPermisoAll } from '../../pages/Seguridad/Permiso/api/getPermisos.action';
import type { IPermiso } from '../../pages/Seguridad/Permiso/interface/IPermiso.interface';

import Proveedores from '../../pages/Seguridad/Proveedor/Proveedor';
import { getProveedorAll } from '../../pages/Seguridad/Proveedor/api/getProveedores.action';
import type { IProveedor } from '../../pages/Seguridad/Proveedor/interface/IProveedor.interface';

import Usuarios from '../../pages/Seguridad/Usuario/Usuario';
import { getUsuarioAll } from '../../pages/Seguridad/Usuario/api/getUsuarios.action';
import type { IUsuario } from '../../pages/Seguridad/Usuario/interface/IUsuario.interface';

export function LoadingFallback({ label }: { label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 3 }}>
      <CircularProgress size={20} />
      <Typography variant="body2" color="text.secondary">{label}</Typography>
    </Box>
  );
}

export interface SeguridadRoute {
  id:          string;
  path:        string;
  label:       string;
  icon:        ReactNode;
  fetcher:     () => Promise<unknown>;
  render:      (promise: Promise<unknown>, tieneAcceso: TieneAcceso) => ReactNode;
  /** Permiso mínimo para ver el módulo en menú y acceder. Si se omite, siempre visible. */
  permisoMenu? : { modulo: string; subModulo: string; accion: string };
  /** La pantalla dibuja su propio encabezado: no mostrar el título del drawer. */
  ocultarTitulo?: boolean;
}

export const seguridadRoutes: SeguridadRoute[] = [
  {
    id:          'modulo',
    path:        '/modulo',
    label:       'Módulo',
    icon:        <ViewModuleIcon fontSize="small" />,
    fetcher:     getModuloAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'SEGURIDAD', subModulo: 'MODULOS', accion: 'LISTAR' },
    render: (p, tieneAcceso) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={3} />}>
        <Modulos
          getModulo={p as Promise<IModulo[]>}
          permisos={{
            agregar: tieneAcceso('SEGURIDAD', 'MODULOS', 'REGISTRAR'),
            editar:  tieneAcceso('SEGURIDAD', 'MODULOS', 'ACTUALIZAR'),
          }}
        />
      </Suspense>
    ),
  },
  {
    id:          'submodulo',
    path:        '/submodulo',
    label:       'SubMódulo',
    icon:        <FolderIcon fontSize="small" />,
    fetcher:     getSubmoduloAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'SEGURIDAD', subModulo: 'SUBMODULOS', accion: 'LISTAR' },
    render: (p, tieneAcceso) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={3} />}>
        <Submodulos
          getSubmodulo={p as Promise<ISubmoduloListar[]>}
          permisos={{
            agregar: tieneAcceso('SEGURIDAD', 'SUBMODULOS', 'REGISTRAR'),
            editar:  tieneAcceso('SEGURIDAD', 'SUBMODULOS', 'ACTUALIZAR'),
          }}
        />
      </Suspense>
    ),
  },
  {
    id:          'accion',
    path:        '/accion',
    label:       'Acción',
    icon:        <BoltIcon fontSize="small" />,
    fetcher:     getAccionAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'SEGURIDAD', subModulo: 'ACCIONES', accion: 'LISTAR' },
    render: (p, tieneAcceso) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={3} />}>
        <Acciones
          getAccion={p as Promise<IAccion[]>}
          permisos={{
            agregar: tieneAcceso('SEGURIDAD', 'ACCIONES', 'REGISTRAR'),
            editar:  tieneAcceso('SEGURIDAD', 'ACCIONES', 'ACTUALIZAR'),
          }}
        />
      </Suspense>
    ),
  },
  {
    id:          'permiso',
    path:        '/permiso',
    label:       'Permiso',
    icon:        <LockIcon fontSize="small" />,
    fetcher:     getPermisoAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'SEGURIDAD', subModulo: 'PERMISOS', accion: 'LISTAR' },
    render: (p, tieneAcceso) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={4} />}>
        <Permisos
          getPermiso={p as Promise<IPermiso[]>}
          permisos={{
            agregar:  tieneAcceso('SEGURIDAD', 'PERMISOS', 'REGISTRAR'),
            editar:   tieneAcceso('SEGURIDAD', 'PERMISOS', 'ACTUALIZAR'),
            eliminar: tieneAcceso('SEGURIDAD', 'PERMISOS', 'ELIMINAR'),
          }}
        />
      </Suspense>
    ),
  },
  {
    id:          'proveedor',
    path:        '/proveedor',
    label:       'Proveedor',
    icon:        <BusinessIcon fontSize="small" />,
    fetcher:     getProveedorAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'SEGURIDAD', subModulo: 'PROVEEDORES', accion: 'LISTAR' },
    render: (p, tieneAcceso) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={5} />}>
        <Proveedores
          getProveedor={p as Promise<IProveedor[]>}
          permisos={{
            agregar: tieneAcceso('SEGURIDAD', 'PROVEEDORES', 'REGISTRAR'),
            editar:  tieneAcceso('SEGURIDAD', 'PROVEEDORES', 'ACTUALIZAR'),
          }}
        />
      </Suspense>
    ),
  },
  {
    id:          'usuario',
    path:        '/usuario',
    label:       'Usuario',
    icon:        <PersonIcon fontSize="small" />,
    fetcher:     getUsuarioAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'SEGURIDAD', subModulo: 'USUARIOS', accion: 'LISTAR' },
    render: (p, tieneAcceso) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={6} />}>
        <Usuarios
          getUsuario={p as Promise<IUsuario[]>}
          permisos={{
            agregar:  tieneAcceso('SEGURIDAD', 'USUARIOS', 'REGISTRAR'),
            editar:   tieneAcceso('SEGURIDAD', 'USUARIOS', 'ACTUALIZAR'),
            eliminar: tieneAcceso('SEGURIDAD', 'USUARIOS', 'ELIMINAR'),
          }}
        />
      </Suspense>
    ),
  },
];
