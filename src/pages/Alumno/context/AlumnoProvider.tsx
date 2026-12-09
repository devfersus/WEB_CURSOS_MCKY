import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { mensajeError } from '../../../shared/api/errores';
import type { IAlumnoApi, ICursoAlumno } from '../interface/IAlumno.interface';
import { aCursosAlumno, getMisCursos } from '../api/AlumnoApi';
import { AlumnoContext } from './alumnoContext';

/** Carga "Mis cursos" una vez y la comparte entre las pantallas del alumno. */
export const AlumnoProvider = ({ children }: { children: ReactNode }) => {
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [alumno, setAlumno] = useState<IAlumnoApi | null>(null);
    const [cursos, setCursos] = useState<ICursoAlumno[]>([]);
    const [intento, setIntento] = useState(0);

    useEffect(() => {
        let activo = true;
        (async () => {
            try {
                const r = await getMisCursos();
                if (!activo) return;
                setAlumno(r.alumno);
                setCursos(aCursosAlumno(r));
                setError(null);
            } catch (e) {
                if (activo) setError(mensajeError(e, 'No se pudieron cargar tus cursos. Inténtalo nuevamente.'));
            } finally {
                if (activo) setCargando(false);
            }
        })();
        return () => { activo = false; };
    }, [intento]);

    const recargar = useCallback(() => { setCargando(true); setIntento((n) => n + 1); }, []);

    const value = useMemo(() => ({ cargando, error, alumno, cursos, recargar }), [cargando, error, alumno, cursos, recargar]);

    return <AlumnoContext.Provider value={value}>{children}</AlumnoContext.Provider>;
};
