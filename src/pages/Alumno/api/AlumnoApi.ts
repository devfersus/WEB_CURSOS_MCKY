import { createApiInstance } from '../../../shared/api/tareoApi';
import type { ICursoAlumno, ICursoCatalogo, IMisCursosApi } from '../interface/IAlumno.interface';

const api = createApiInstance('/api/alumno');

/**
 * Devuelve la URL solo si es absoluta http(s) (https si es para un iframe); si no, null.
 * Un texto como "22" en un <iframe> o <img> se resolvería como ruta de la propia app.
 */
export const urlSegura = (url: string | null | undefined, soloHttps = false): string | null => {
    if (!url) return null;
    try {
        const u = new URL(url);
        return u.protocol === 'https:' || (!soloHttps && u.protocol === 'http:') ? u.toString() : null;
    } catch {
        return null;
    }
};

/** GET /api/alumno/mis-cursos: alumno + cursos comprados con sus secciones. */
export const getMisCursos = async () => (await api.get<IMisCursosApi>('/mis-cursos')).data;

/** GET /api/alumno/cursos: todos los cursos activos y publicados (catálogo), con `tieneAcceso`. */
export const getCatalogo = async (): Promise<ICursoCatalogo[]> =>
    (await api.get<ICursoCatalogo[]>('/cursos')).data.map((c) => ({
        ...c,
        imagenUrl        : urlSegura(c.imagenUrl),
        videoPromoUrl    : urlSegura(c.videoPromoUrl, true),
        categoriaIconoUrl: urlSegura(c.categoriaIconoUrl),
        instructorFotoUrl: urlSegura(c.instructorFotoUrl),
        secciones        : c.secciones.map((s) => ({ ...s, imagenUrl: urlSegura(s.imagenUrl) })),
    }));

/** "Párrafo 1\n\nPárrafo 2" → ["Párrafo 1", "Párrafo 2"] */
export const parrafos = (texto: string | null) => (texto ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean);

/**
 * Respuesta de la API → modelo de pantalla.
 * Etapa actual: no hay lecciones, así que cada sección lleva una sola lección con sus mismos datos.
 */
export const aCursosAlumno = (r: IMisCursosApi): ICursoAlumno[] =>
    r.cursos.map((c) => ({
        id                : c.idCurso,
        titulo            : c.titulo,
        descripcionCorta  : c.descripcionCorta,
        imagenUrl         : urlSegura(c.imagenUrl),
        categoria         : c.categoria,
        nivel             : c.nivel,
        instructor        : c.instructor,
        finAcceso         : c.finAcceso,
        totalSecciones    : c.totalSecciones,
        seccionesIncluidas: c.seccionesIncluidas,
        // El backend ya las ordena por `orden`; se reordena por si acaso.
        secciones: [...c.secciones].sort((a, b) => a.orden - b.orden).map((s) => ({
            id      : s.idSeccion,
            titulo  : s.titulo,
            incluida: s.incluida,
            lecciones: [{
                id         : s.idSeccion,
                titulo     : s.titulo,
                duracionSeg: 0,
                video      : s.incluida ? urlSegura(s.urlVideo, true) : null,
                videoEstado: s.videoEstado,
                descripcion: parrafos(s.descripcion),
                recursos   : [],
            }],
        })),
    }));
