import type { ICursoAlumno, ILeccion, ISeccionAlumno } from '../interface/IAlumno.interface';

/** 252 → "4:12" */
export const formatTiempo = (seg: number) => {
    const s = Math.max(0, Math.floor(seg));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** "2027-01-09T01:55:00" o "2027-01-09" → "09/01/2027" */
export const formatFechaCorta = (fecha: string) => {
    const [y, m, d] = fecha.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
};

/** Días de calendario desde hoy hasta la fecha (negativo = ya pasó). */
export const diasHasta = (fecha: string) => {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const fin = new Date(`${fecha.slice(0, 10)}T00:00:00`);
    return Math.round((fin.getTime() - hoy.getTime()) / 86_400_000);
};

/** Minutos de la sección; 0 si el backend aún no envía duraciones. */
export const minutosSeccion = (s: ISeccionAlumno) => Math.round(s.lecciones.reduce((t, l) => t + l.duracionSeg, 0) / 60);

/** Etapa actual: cada sección tiene una sola lección (la propia sección). */
export const esCursoPlano = (c: ICursoAlumno) => c.secciones.every((s) => s.lecciones.length === 1);

export type EstadoLeccion = 'disponible' | 'bloqueada' | 'preparando' | 'noDisponible';

export const estadoLeccion = (seccion: ISeccionAlumno, l: ILeccion): EstadoLeccion => {
    if (!seccion.incluida) return 'bloqueada';
    if (l.video) return 'disponible';
    if (l.videoEstado === 'PENDIENTE' || l.videoEstado === 'PROCESANDO') return 'preparando';
    return 'noDisponible';
};

export interface UbicacionLeccion {
    leccion   : ILeccion;
    seccion   : ISeccionAlumno;
    numSeccion: number;
    numLeccion: number;
    estado    : EstadoLeccion;
}

/** Todas las lecciones del curso con su sección y numeración (por posición, no por `orden`). */
export const ubicaciones = (c: ICursoAlumno): UbicacionLeccion[] =>
    c.secciones.flatMap((seccion, i) => seccion.lecciones.map((leccion, j) => ({
        leccion, seccion, numSeccion: i + 1, numLeccion: j + 1, estado: estadoLeccion(seccion, leccion),
    })));

export const leccionesDisponibles = (c: ICursoAlumno) => ubicaciones(c).filter((u) => u.estado === 'disponible');

export const accesoIncompleto = (c: ICursoAlumno) => c.seccionesIncluidas < c.totalSecciones;

