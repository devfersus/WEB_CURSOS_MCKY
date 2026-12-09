// ─── Tipos del módulo ALUMNO (ver ../API_ALUMNO.md) ──────────────────────────

export type VideoEstado = 'LISTO' | 'PROCESANDO' | 'PENDIENTE' | 'ERROR';

// ── Respuesta de GET /api/alumno/mis-cursos ──────────────────────────────────
export interface IAlumnoApi {
    nombre      : string;
    primerNombre: string;
    iniciales   : string;
}

export interface ISeccionMisCursosApi {
    idSeccion  : string;
    titulo     : string;
    descripcion: string | null;
    orden      : number;
    /** Imagen de la sección en R2 (null = sin imagen). */
    imagenUrl  : string | null;
    incluida   : boolean;
    videoEstado: VideoEstado | null;
    /** Solo llega si la sección está incluida y el video está LISTO. */
    urlVideo   : string | null;
}

export interface ICursoMisCursosApi {
    idCurso           : string;
    titulo            : string;
    slug              : string;
    descripcionCorta  : string | null;
    imagenUrl         : string | null;
    categoria         : string | null;
    nivel             : string | null;
    instructor        : string | null;
    /** "YYYY-MM-DDTHH:mm:ss" sin zona, o null = sin fecha de fin. */
    finAcceso         : string | null;
    totalSecciones    : number;
    seccionesIncluidas: number;
    secciones         : ISeccionMisCursosApi[];
}
export interface IMisCursosApi {
    alumno: IAlumnoApi | null;
    cursos: ICursoMisCursosApi[];
}

// ── Modelo de pantalla ───────────────────────────────────────────────────────
// Preparado para "secciones con varias lecciones". Mientras el backend no tenga
// lecciones, cada sección trae una sola lección con sus mismos datos.

export interface IRecurso {
    nombre: string;
    tipo  : string;
    tamano: string;
}

export interface ILeccion {
    id         : string;
    titulo     : string;
    /** 0 = desconocida (el backend aún no la envía). */
    duracionSeg: number;
    /** URL del reproductor (iframe). null = no se puede reproducir. */
    video      : string | null;
    videoEstado: VideoEstado | null;
    descripcion: string[];
    recursos   : IRecurso[];
}

export interface ISeccionAlumno {
    id       : string;
    titulo   : string;
    incluida : boolean;
    lecciones: ILeccion[];
}

export interface ICursoAlumno {
    id                : string;
    titulo            : string;
    descripcionCorta  : string | null;
    imagenUrl         : string | null;
    categoria         : string | null;
    nivel             : string | null;
    instructor        : string | null;
    finAcceso         : string | null;
    totalSecciones    : number;
    seccionesIncluidas: number;
    secciones         : ISeccionAlumno[];
}

// ── Respuesta de GET /api/alumno/cursos (catálogo "Explorar cursos") ─────────
export interface ISeccionCatalogo {
    idSeccion  : string;
    titulo     : string;
    descripcion: string | null;
    imagenUrl  : string | null;
    orden      : number;
}

export interface ICursoCatalogo {
    idCurso          : string;
    titulo           : string;
    slug             : string;
    descripcionCorta : string | null;
    descripcion      : string | null;
    imagenUrl        : string | null;
    /** null si no hay video o si aún se procesa en Cloudflare. */
    videoPromoUrl    : string | null;
    duracionTotalMin : number;
    categoria        : string | null;
    categoriaIconoUrl: string | null;
    nivel            : string | null;
    instructor       : string | null;
    instructorFotoUrl: string | null;
    /** true: compra vigente → "Ir al curso"; false → "Comprar". */
    tieneAcceso      : boolean;
    totalSecciones   : number;
    secciones        : ISeccionCatalogo[];
}
