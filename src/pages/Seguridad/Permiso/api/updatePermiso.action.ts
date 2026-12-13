import { permisoApi } from './PermisoApi';

// Actualizar (PUT — 204 sin body)
export const updatePermisoForm = async (
    id: string,
    _prevState: unknown,
    queryData: FormData
): Promise<void> => {
    const entries         = Object.fromEntries(queryData.entries());
    const activo          = queryData.get('activo')          === 'true';
    const esAdministrador = queryData.get('esAdministrador') === 'true';
    try {
        await permisoApi.put(`/${id}`, {
            descripcion: entries.descripcion,
            activo,
            esAdministrador,
        }, {
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        console.error('Error al actualizar el permiso:', error);
        throw error;
    }
};
