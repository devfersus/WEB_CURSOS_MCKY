import { Suspense } from 'react';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { ListSkeleton } from '../components/ListSkeleton';
import type { SeguridadRoute } from './seguridad.routes';

import DetallesCompra from '../../pages/Curso/DetalleCompra/DetalleCompra';
import { getDetallesCompraData } from '../../pages/Curso/api/curso.actions';
import type { IDetallesCompraData } from '../../pages/Curso/interface/ICurso.interface';

export const ventasRoutes: SeguridadRoute[] = [
  {
    id:          'ventas-detalles-compra',
    path:        '/ventas/detalles-compra',
    label:       'Detalles de compra',
    icon:        <ReceiptLongIcon fontSize="small" />,
    ocultarTitulo: true,
    fetcher:     getDetallesCompraData as () => Promise<unknown>,
    permisoMenu: { modulo: 'CURSOS', subModulo: 'COMPRAS', accion: 'LISTAR' },
    render: (p) => (
      <Suspense fallback={<ListSkeleton rows={6} cols={5} />}>
        <DetallesCompra getDetalles={p as Promise<IDetallesCompraData>} />
      </Suspense>
    ),
  },
];
