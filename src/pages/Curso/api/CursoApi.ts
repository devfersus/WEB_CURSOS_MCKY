import { createApiInstance } from '../../../shared/api/tareoApi';
import type {
    ICategoriaCurso, ICategoriaCursoBody, IComboItem, ICurso, ICursoBody, ICursoDetalle,
    ICursoDetalleCompra, ICursoDetalleCompraBody, ICursoSeccionesCombo,
    IInstructor, IInstructorBody, INivelCurso, INivelCursoBody, ISeccion, ISeccionBody,
} from '../interface/ICurso.interface';

/**
 * Todos los maestros de CURSO siguen el mismo patrón:
 *   GET  {ruta}/listar   → array (solo activos; detalles-compra trae todos)
 *   GET  {ruta}?id=      → detalle (sin id)
 *   POST {ruta}          → 201 sin body
 *   PUT  {ruta}?id=      → 204 sin body
 *   GET  {ruta}/combo    → [{ id, descripcion }]   (solo niveles, categorías e instructores)
 * No hay DELETE: se desactiva con PUT activo=false.
 */
function crearCrud<TLista, TDetalle, TBody>(ruta: string) {
    const api = createApiInstance(ruta);
    return {
        listar    : async (params?: Record<string, string>) => (await api.get<TLista[]>('/listar', { params })).data,
        obtener   : async (id: string) => (await api.get<TDetalle>('', { params: { id } })).data,
        registrar : async (body: TBody) => { await api.post('', body); },
        actualizar: async (id: string, body: TBody) => { await api.put('', body, { params: { id } }); },
        combo     : async () => (await api.get<IComboItem[]>('/combo')).data,
    };
}

export const nivelCursoApi = crearCrud<INivelCurso, INivelCursoBody, INivelCursoBody>('/api/curso/niveles-curso');
export const categoriaCursoApi = crearCrud<ICategoriaCurso, ICategoriaCursoBody, ICategoriaCursoBody>('/api/curso/categorias');
export const instructorApi = crearCrud<IInstructor, IInstructorBody, IInstructorBody>('/api/curso/instructores');
export const cursoApi = crearCrud<ICurso, ICursoDetalle, ICursoBody>('/api/curso/cursos');
export const seccionApi = crearCrud<ISeccion, ISeccionBody, ISeccionBody>('/api/curso/secciones');

const RUTA_DETALLE_COMPRA = '/api/curso/detalles-compra';
const detalleCompraHttp = createApiInstance(RUTA_DETALLE_COMPRA);
export const detalleCompraApi = {
    ...crearCrud<ICursoDetalleCompra, ICursoDetalleCompraBody, ICursoDetalleCompraBody>(RUTA_DETALLE_COMPRA),
    comboCursos  : async () => (await detalleCompraHttp.get<ICursoSeccionesCombo[]>('/combo-cursos')).data,
    comboUsuarios: async () => (await detalleCompraHttp.get<IComboItem[]>('/combo-usuarios')).data,
};

/** Desactivar = leer el detalle y hacer PUT con activo=false. */
export async function desactivar<TBody extends { activo: boolean }>(
    crud: { obtener: (id: string) => Promise<TBody>; actualizar: (id: string, body: TBody) => Promise<void> },
    id: string,
    limpiar: (detalle: TBody) => TBody = (d) => d,
) {
    const detalle = await crud.obtener(id);
    await crud.actualizar(id, { ...limpiar(detalle), activo: false });
}
