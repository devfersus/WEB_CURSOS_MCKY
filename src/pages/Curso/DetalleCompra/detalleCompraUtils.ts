import type {
    IComboItem, ICursoDetalleCompraBody, ICursoSeccionesCombo, ISeleccionCurso,
} from '../interface/ICurso.interface';
import type { ErroresCampo } from '../utils/cursoUtils';

// ─── Fechas (sin zona horaria: nunca toISOString) ────────────────────────────

const z = (n: number) => String(n).padStart(2, '0');

const aLocal = (d: Date) =>
    `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;

/** Valor del input → "YYYY-MM-DDTHH:mm:ss" (el navegador omite los segundos cuando son 00); '' → null. */
export const aFechaApi = (v: string) => {
    if (!v) return null;
    return v.length === 16 ? `${v}:00` : v.slice(0, 19);
};

const fmtFecha = (s: string) => s.slice(0, 10).split('-').reverse().join('/');

/** Suma meses sin desbordar: 31/01 + 1 mes = 28/02 (no 03/03). */
export const aplicarDuracion = (inicio: string, meses: number) => {
    const ini = inicio ? new Date(inicio) : new Date(new Date().setHours(0, 0, 0, 0));
    const fin = new Date(ini);
    fin.setDate(1);
    fin.setMonth(fin.getMonth() + meses);
    const ultimoDia = new Date(fin.getFullYear(), fin.getMonth() + 1, 0).getDate();
    fin.setDate(Math.min(ini.getDate(), ultimoDia));
    return { inicio: aLocal(ini), fin: aLocal(fin) };
};

export const resumenFechas = (inicio: string, fin: string) => {
    if (!inicio) return 'Sin fecha de inicio todavía.';
    if (!fin) return 'Acceso sin fecha de fin.';
    const ms = new Date(fin).getTime() - new Date(inicio).getTime();
    if (ms <= 0) return 'La fecha de fin debe ser posterior al inicio.';
    const dias = Math.round(ms / 86400000);
    if (dias === 0) return 'Acceso por menos de un día.';
    return `Acceso por ${dias} ${dias === 1 ? 'día' : 'días'}.`;
};

export type ClaveVigencia = 'vig' | 'pro' | 'ven' | 'sin';

export const vigencia = (d: ICursoDetalleCompraBody): { clave: ClaveVigencia; texto: string; rango: string } => {
    if (!d.inicioFechaSub && !d.finFechaSub) return { clave: 'sin', texto: 'Sin fechas', rango: 'No registradas' };
    const ahora = Date.now();
    const rango = `${d.inicioFechaSub ? fmtFecha(d.inicioFechaSub) : '—'} – ${d.finFechaSub ? fmtFecha(d.finFechaSub) : 'sin fin'}`;
    if (d.inicioFechaSub && new Date(d.inicioFechaSub).getTime() > ahora) return { clave: 'pro', texto: 'Por iniciar', rango };
    if (!d.finFechaSub) return { clave: 'vig', texto: 'Vigente', rango };
    const resta = new Date(d.finFechaSub).getTime() - ahora;
    if (resta < 0) return { clave: 'ven', texto: 'Vencida', rango };
    const dias = Math.ceil(resta / 86400000);
    return { clave: 'vig', texto: `Vigente · ${dias === 1 ? 'queda 1 día' : `quedan ${dias} días`}`, rango };
};

// ─── Selección de cursos y secciones ─────────────────────────────────────────

export type EstadoCurso = 'no' | 'parcial' | 'todo';

export const buscarSel = (sel: ISeleccionCurso[], idCurso: string) => sel.find((s) => s.idCurso === idCurso);

export const estadoCurso = (sel: ISeleccionCurso[], idCurso: string): EstadoCurso => {
    const s = buscarSel(sel, idCurso);
    if (!s) return 'no';
    if (s.todasSecciones) return 'todo';
    return s.secciones.length ? 'parcial' : 'no';
};

/** Reemplaza la entrada del curso en su lugar; si no existía la agrega, y con null la quita. */
const conCurso = (sel: ISeleccionCurso[], idCurso: string, nueva: ISeleccionCurso | null) => {
    if (!nueva) return sel.filter((s) => s.idCurso !== idCurso);
    return buscarSel(sel, idCurso) ? sel.map((s) => (s.idCurso === idCurso ? nueva : s)) : [...sel, nueva];
};

const completo = (idCurso: string): ISeleccionCurso => ({ idCurso, todasSecciones: true, secciones: [] });

export const toggleCurso = (sel: ISeleccionCurso[], idCurso: string) =>
    conCurso(sel, idCurso, estadoCurso(sel, idCurso) === 'todo' ? null : completo(idCurso));

/** Al marcar todas las secciones pasa a "curso completo". Las secciones inactivas ya guardadas se conservan. */
export const toggleSeccion = (sel: ISeleccionCurso[], curso: ICursoSeccionesCombo, idSeccion: string) => {
    const actual = buscarSel(sel, curso.id);
    const todas = curso.secciones.map((s) => s.id);
    const marcadas = new Set(actual?.todasSecciones ? todas : actual?.secciones);
    if (!marcadas.delete(idSeccion)) marcadas.add(idSeccion);
    if (marcadas.size === 0) return conCurso(sel, curso.id, null);
    if (todas.every((id) => marcadas.has(id))) return conCurso(sel, curso.id, completo(curso.id));
    const inactivas = [...marcadas].filter((id) => !todas.includes(id));
    return conCurso(sel, curso.id, {
        idCurso: curso.id, todasSecciones: false, secciones: [...todas.filter((id) => marcadas.has(id)), ...inactivas],
    });
};

const esSeleccion = (x: unknown): x is ISeleccionCurso => {
    const s = x as ISeleccionCurso | null;
    return typeof s?.idCurso === 'string' && typeof s.todasSecciones === 'boolean' &&
        Array.isArray(s.secciones) && s.secciones.every((id) => typeof id === 'string');
};

/** Lo que no tenga el formato esperado se trata como texto antiguo y no se pierde hasta reemplazarlo. */
export const parsearLista = (texto: string | null): { sel: ISeleccionCurso[]; legado: string | null } => {
    if (!texto?.trim()) return { sel: [], legado: null };
    try {
        const d: unknown = JSON.parse(texto);
        if (Array.isArray(d) && d.every(esSeleccion)) return { sel: d, legado: null };
    } catch { /* texto libre */ }
    return { sel: [], legado: texto };
};

export const resumenSeleccion = (sel: ISeleccionCurso[], cursos: ICursoSeccionesCombo[]) =>
    sel.map((s) => {
        const c = cursos.find((k) => k.id === s.idCurso);
        if (!c) return { id: s.idCurso, titulo: 'Curso no disponible', detalle: 'Inactivo: quítalo o reemplázalo', completo: false };
        if (s.todasSecciones) return { id: s.idCurso, titulo: c.descripcion, detalle: 'Curso completo', completo: true };
        const detalle = s.secciones.map((id) => c.secciones.find((k) => k.id === id)?.descripcion ?? 'Sección no disponible').join(', ');
        return { id: s.idCurso, titulo: c.descripcion, detalle, completo: false };
    });

export const textoAcceso = (d: ICursoDetalleCompraBody, cursos: ICursoSeccionesCombo[]) => {
    if (d.accesoTodosCurso == null) return { titulo: 'Sin definir', detalle: '' };
    if (d.accesoTodosCurso) return { titulo: 'Todos los cursos', detalle: 'Incluye cursos futuros' };
    const { sel, legado } = parsearLista(d.listaCursoSecciones);
    if (legado) return { titulo: 'Cursos específicos', detalle: legado };
    return {
        titulo : d.accesoTodosSecciones ? 'Cursos específicos' : 'Secciones específicas',
        detalle: resumenSeleccion(sel, cursos).map((r) => (r.completo ? r.titulo : `${r.titulo}: ${r.detalle}`)).join(' · ') || 'Sin cursos',
    };
};

export const nombreUsuario = (usuarios: IComboItem[], id: string) =>
    usuarios.find((u) => u.id === id)?.descripcion ?? 'Usuario inactivo';

// ─── Formulario ↔ API ────────────────────────────────────────────────────────

export interface IDetalleCompraForm {
    idUsuarioCompra : string;
    /** '' = registro guardado sin definir: hay que elegir, para no dar acceso total por omisión. */
    acceso          : 'todos' | 'algunos' | '';
    sel             : ISeleccionCurso[];
    legado          : string | null;
    /** accesoTodosSecciones original: se conserva mientras siga el texto antiguo. */
    seccionesLegado : boolean | null;
    inicio          : string;
    fin             : string;
    activo          : boolean;
}

export type CampoDetalle = 'idUsuarioCompra' | 'acceso' | 'listaCursoSecciones' | 'inicioFechaSub' | 'finFechaSub';

export const FORM_VACIO: IDetalleCompraForm = {
    idUsuarioCompra: '', acceso: 'todos', sel: [], legado: null, seccionesLegado: null, inicio: '', fin: '', activo: true,
};

const accesoDe = (v: boolean | null): IDetalleCompraForm['acceso'] => {
    if (v == null) return '';
    return v ? 'todos' : 'algunos';
};

export const aFormulario = (d: ICursoDetalleCompraBody): IDetalleCompraForm => ({
    idUsuarioCompra: d.idUsuarioCompra,
    acceso         : accesoDe(d.accesoTodosCurso),
    ...parsearLista(d.listaCursoSecciones),
    seccionesLegado: d.accesoTodosSecciones,
    inicio         : d.inicioFechaSub?.slice(0, 19) ?? '',
    fin            : d.finFechaSub?.slice(0, 19) ?? '',
    activo         : d.activo !== false,
});

export const construirBody = (f: IDetalleCompraForm): ICursoDetalleCompraBody => {
    const todos = f.acceso === 'todos';
    const conSel = f.sel.length > 0;
    const accesoTodosSecciones = conSel ? f.sel.every((s) => s.todasSecciones) : f.seccionesLegado;
    return {
        idUsuarioCompra     : f.idUsuarioCompra,
        accesoTodosCurso    : todos,
        accesoTodosSecciones: todos ? true : accesoTodosSecciones,
        listaCursoSecciones : todos ? null : (conSel ? JSON.stringify(f.sel) : f.legado),
        inicioFechaSub      : aFechaApi(f.inicio),
        finFechaSub         : aFechaApi(f.fin),
        activo              : f.activo,
    };
};

export const validar = (f: IDetalleCompraForm): ErroresCampo<CampoDetalle> => {
    const e: ErroresCampo<CampoDetalle> = {};
    const inicio = aFechaApi(f.inicio);
    const fin = aFechaApi(f.fin);
    if (!f.idUsuarioCompra) e.idUsuarioCompra = 'Elige el usuario que compró.';
    if (!f.acceso) e.acceso = 'Elige a qué cursos tiene acceso.';
    if (f.acceso === 'algunos' && !f.sel.length && !f.legado) e.listaCursoSecciones = 'Selecciona al menos un curso o una sección.';
    if (!inicio) e.inicioFechaSub = 'Indica desde cuándo tiene acceso.';
    if (inicio && fin && fin <= inicio) e.finFechaSub = 'Debe ser posterior al inicio.';
    return e;
};

/** `errors` de un 400 ("IdUsuarioCompra" o "$.idUsuarioCompra") → campo del formulario. */
export const erroresDeApi = (errors: Record<string, string[]> | undefined): ErroresCampo<CampoDetalle> => {
    const campos: Record<string, CampoDetalle> = {
        idusuariocompra: 'idUsuarioCompra', accesotodoscurso: 'acceso', listacursosecciones: 'listaCursoSecciones',
        iniciofechasub: 'inicioFechaSub', finfechasub: 'finFechaSub',
    };
    const out: ErroresCampo<CampoDetalle> = {};
    for (const [k, v] of Object.entries(errors ?? {})) {
        const campo = campos[k.replace(/^\$\./, '').toLowerCase()];
        if (campo) out[campo] = v[0] ?? 'Dato inválido.';
    }
    return out;
};
