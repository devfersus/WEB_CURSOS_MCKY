import { useCallback, useEffect, useState } from 'react';
import { mensajeError } from '../../../shared/api/errores';
import type { ICursoCatalogo } from '../interface/IAlumno.interface';
import { getCatalogo } from '../api/AlumnoApi';

// Una sola petición compartida entre "Explorar cursos" y la ficha de un curso.
// Se asocia al token para no mostrar el catálogo (con `tieneAcceso`) de otro usuario tras cambiar de sesión.
let cache: { token: string; promesa: Promise<ICursoCatalogo[]> } | null = null;

const obtenerCatalogo = (forzar: boolean) => {
    const token = localStorage.getItem('token') ?? '';
    if (forzar || !cache || cache.token !== token) {
        const promesa = getCatalogo();
        cache = { token, promesa };
        promesa.catch(() => { if (cache?.promesa === promesa) cache = null; });   // un error no queda en caché
    }
    return cache.promesa;
};

/** GET /api/alumno/cursos con caché en memoria. */
export const useCatalogo = () => {
    const [cursos, setCursos] = useState<ICursoCatalogo[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        let activo = true;
        obtenerCatalogo(intento > 0)
            .then((r) => { if (activo) { setCursos(r); setError(null); } })
            .catch((e) => { if (activo) setError(mensajeError(e, 'No se pudo cargar el catálogo de cursos. Inténtalo nuevamente.')); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, [intento]);

    const recargar = useCallback(() => { setCargando(true); setIntento((n) => n + 1); }, []);

    return { cursos, cargando, error, recargar };
};
