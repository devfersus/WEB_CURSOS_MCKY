import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getPermisoPorId } from '../../pages/Seguridad/Permiso/api/getPermisos.action';
import { getPermisoDetalles } from '../../pages/Seguridad/Permiso/api/getPermisoDetalles.action';
import type { IPermisoDetalle } from '../../pages/Seguridad/Permiso/interface/IPermiso.interface';

export type TieneAcceso = (modulo: string, subModulo: string, accion: string) => boolean;

interface AccesoState {
    tieneAcceso : TieneAcceso;
    cargando    : boolean;
}

const AccesoContext = createContext<AccesoState>({
    tieneAcceso: () => false,
    cargando   : true,
});

export const useAcceso = () => useContext(AccesoContext);

export function AccesoProvider({ children }: { children: ReactNode }) {
    const [cargando,        setCargando]        = useState(true);
    const [esAdministrador, setEsAdministrador] = useState(false);
    const [detalles,        setDetalles]        = useState<IPermisoDetalle[]>([]);

    useEffect(() => {
        const permisoId = localStorage.getItem('permisoId');
        if (!permisoId) {
            setCargando(false);
            return;
        }

        (async () => {
            try {
                const permiso = await getPermisoPorId(permisoId);
                setEsAdministrador(permiso.esAdministrador);
                if (!permiso.esAdministrador) {
                    const lista = await getPermisoDetalles(permisoId);
                    setDetalles(lista);
                }
            } catch {
                setEsAdministrador(false);
                setDetalles([]);
            } finally {
                setCargando(false);
            }
        })();
    }, []);

    const tieneAcceso: TieneAcceso = (modulo, subModulo, accion) => {
        if (esAdministrador) return true;
        return detalles.some(
            (d) =>
                d.moduloDescripcion    === modulo    &&
                d.subModuloDescripcion === subModulo &&
                d.accionDescripcion    === accion
        );
    };

    return (
        <AccesoContext.Provider value={{ tieneAcceso, cargando }}>
            {children}
        </AccesoContext.Provider>
    );
}
