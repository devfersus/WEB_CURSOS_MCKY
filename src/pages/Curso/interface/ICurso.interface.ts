// ─── Tipos del módulo CURSO (ver ux/API_CURSO.md) ────────────────────────────

/** Ítem de los endpoints `/combo`: solo registros activos. */
export interface IComboItem {
    id         : string;
    descripcion: string;
}

// ── Niveles de curso ─────────────────────────────────────────────────────────
export interface INivelCursoBody {
    codigo     : string;
    descripcion: string;
    orden      : number;
    activo     : boolean;
}
export interface INivelCurso extends INivelCursoBody {
    idNivelCurso: string;
}

// ── Categorías ───────────────────────────────────────────────────────────────
export interface ICategoriaCursoBody {
    nombre     : string;
    slug       : string;
    descripcion: string | null;
    iconoUrl   : string | null;
    orden      : number;
    activo     : boolean;
}
export interface ICategoriaCurso extends ICategoriaCursoBody {
    idCategoria: string;
}

// ── Instructores ─────────────────────────────────────────────────────────────
export interface IInstructorBody {
    idUsuario        : string;
    tituloProfesional: string | null;
    especialidad     : string | null;
    numeroColegiatura: string | null;
    biografiaCorta   : string | null;
    biografia        : string | null;
    fotoUrl          : string | null;
    linkedinUrl      : string | null;
    portafolioUrl    : string | null;
    aniosExperiencia : number | null;
    verificado       : boolean;
    activo           : boolean;
}
/** `/listar` no trae `biografia`. */
export interface IInstructor extends Omit<IInstructorBody, 'biografia'> {
    idInstructor: string;
}

// ── Cursos ───────────────────────────────────────────────────────────────────
export interface ICursoBody {
    idCategoria     : string;
    idNivelCurso    : string;
    idInstructor    : string;
    titulo          : string;
    slug            : string;
    descripcionCorta: string | null;
    descripcion     : string | null;
    imagenUrl       : string | null;
    videoPromoUrl   : string | null;
    duracionTotalMin: number;
    publicado       : boolean;
    activo          : boolean;
}
/** GET ?id= → body + fechaPublicacion (solo lectura). */
export interface ICursoDetalle extends ICursoBody {
    fechaPublicacion: string | null;
}
/** Ítem de `/listar` (sin descripcion ni videoPromoUrl). */
export interface ICurso {
    idCurso         : string;
    idCategoria     : string;
    idNivelCurso    : string;
    idInstructor    : string;
    titulo          : string;
    slug            : string;
    descripcionCorta: string | null;
    imagenUrl       : string | null;
    duracionTotalMin: number;
    publicado       : boolean;
    fechaPublicacion: string | null;
    activo          : boolean;
}

/** Datos que la pantalla de Cursos necesita al abrir: listado + combos. */
export interface ICursosData {
    cursos      : ICurso[];
    categorias  : IComboItem[];
    niveles     : IComboItem[];
    instructores: IComboItem[];
}

// ── Secciones ────────────────────────────────────────────────────────────────
export interface ISeccionBody {
    idCurso    : string;
    titulo     : string;
    descripcion: string | null;
    /** URL del video de la sección (Cloudflare), máx. 500. */
    video      : string | null;
    orden      : number;
    activo     : boolean;
}
export interface ISeccion extends ISeccionBody {
    idSeccion: string;
    /** Imagen en R2. Solo lectura: se cambia con POST /api/curso/imagenes/seccion (no va en POST/PUT). */
    imagenUrl: string | null;
}

// ── Detalle de compra de curso ───────────────────────────────────────────────
/** Body de POST/PUT y respuesta de GET ?id= (no trae el id). Fechas sin zona: "YYYY-MM-DDTHH:mm:ss". */
export interface ICursoDetalleCompraBody {
    idUsuarioCompra     : string;
    accesoTodosCurso    : boolean | null;
    accesoTodosSecciones: boolean | null;
    listaCursoSecciones : string | null;
    inicioFechaSub      : string | null;
    finFechaSub         : string | null;
    activo              : boolean | null;
}
/** Ítem de `/listar`: incluye activos, inactivos y sin definir. */
export interface ICursoDetalleCompra extends ICursoDetalleCompraBody {
    idCursoDetalleCompra: string;
}
/** `listaCursoSecciones` guarda un JSON con un arreglo de estos ítems. */
export interface ISeleccionCurso {
    idCurso       : string;
    todasSecciones: boolean;
    secciones     : string[];
}
/** `/combo-cursos`: cursos activos con sus secciones activas. */
export interface ICursoSeccionesCombo extends IComboItem {
    secciones: IComboItem[];
}
/** Datos que la pantalla necesita al abrir: listado + combos. */
export interface IDetallesCompraData {
    detalles: ICursoDetalleCompra[];
    usuarios: IComboItem[];
    cursos  : ICursoSeccionesCombo[];
}
