import type { IPermisoCombo } from '../interface/IPermiso.interface';
import { permisoApi } from './PermisoApi';

export const getPermisoCombo = async (): Promise<IPermisoCombo[]> => {
    try {
        const res = await permisoApi.get('/combo');
        return res.data;
    } catch (error) {
        console.error('Error al obtener combo de permisos:', error);
        throw error;
    }
};
