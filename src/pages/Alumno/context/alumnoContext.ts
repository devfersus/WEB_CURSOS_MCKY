import { createContext, useContext } from 'react';
import type { IAlumnoApi, ICursoAlumno } from '../interface/IAlumno.interface';

export interface AlumnoContextValue {
    cargando: boolean;
    error   : string | null;
    /** null si el usuario del token no existe: saludo genérico. */
    alumno  : IAlumnoApi | null;
    cursos  : ICursoAlumno[];
    recargar: () => void;
}

export const AlumnoContext = createContext<AlumnoContextValue | null>(null);

export const useAlumno = () => {
    const ctx = useContext(AlumnoContext);
    if (!ctx) throw new Error('useAlumno debe usarse dentro de <AlumnoProvider>');
    return ctx;
};
