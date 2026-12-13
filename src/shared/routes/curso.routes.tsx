import { Suspense } from 'react';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import CoPresentIcon from '@mui/icons-material/CoPresent';
import SchoolIcon from '@mui/icons-material/School';
import { ListSkeleton } from '../components/ListSkeleton';
import type { SeguridadRoute } from './seguridad.routes';

import NivelesCurso from '../../pages/Curso/NivelCurso/NivelCurso';
import CategoriasCurso from '../../pages/Curso/CategoriaCurso/CategoriaCurso';
import Instructores from '../../pages/Curso/Instructor/Instructor';
import Cursos from '../../pages/Curso/Cursos/Cursos';
import {
  getCategoriasCursoAll, getCursosData, getInstructoresData, getNivelesCursoAll,
  type IInstructoresData,
} from '../../pages/Curso/api/curso.actions';
import type { ICategoriaCurso, ICursosData, INivelCurso } from '../../pages/Curso/interface/ICurso.interface';

export const cursoRoutes: SeguridadRoute[] = [
  {
    id:          'curso-niveles',
    path:        '/curso/niveles',
    label:       'Niveles de curso',
    icon:        <SignalCellularAltIcon fontSize="small" />,
    ocultarTitulo: true,
    fetcher:     getNivelesCursoAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'CURSOS', subModulo: 'NIVELES', accion: 'LISTAR' },
    render: (p) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={5} />}>
        <NivelesCurso getNiveles={p as Promise<INivelCurso[]>} />
      </Suspense>
    ),
  },
  {
    id:          'curso-categorias',
    path:        '/curso/categorias',
    label:       'Categorías',
    icon:        <LocalOfferIcon fontSize="small" />,
    ocultarTitulo: true,
    fetcher:     getCategoriasCursoAll as () => Promise<unknown>,
    permisoMenu: { modulo: 'CURSOS', subModulo: 'CATEGORIAS', accion: 'LISTAR' },
    render: (p) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={5} />}>
        <CategoriasCurso getCategorias={p as Promise<ICategoriaCurso[]>} />
      </Suspense>
    ),
  },
  {
    id:          'curso-instructores',
    path:        '/curso/instructores',
    label:       'Instructores',
    icon:        <CoPresentIcon fontSize="small" />,
    ocultarTitulo: true,
    fetcher:     getInstructoresData as () => Promise<unknown>,
    permisoMenu: { modulo: 'CURSOS', subModulo: 'INSTRUCTORES', accion: 'LISTAR' },
    render: (p) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={6} />}>
        <Instructores getInstructores={p as Promise<IInstructoresData>} />
      </Suspense>
    ),
  },
  {
    id:          'curso-cursos',
    path:        '/curso/cursos',
    label:       'Cursos',
    icon:        <SchoolIcon fontSize="small" />,
    ocultarTitulo: true,
    fetcher:     getCursosData as () => Promise<unknown>,
    permisoMenu: { modulo: 'CURSOS', subModulo: 'CURSOS', accion: 'LISTAR' },
    render: (p) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={7} />}>
        <Cursos getCursos={p as Promise<ICursosData>} />
      </Suspense>
    ),
  },
];
