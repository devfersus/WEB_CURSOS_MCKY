export { mensajeError, statusError } from '../../../shared/api/errores';

export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "Diseño Bioclimático" → "diseno-bioclimatico" */
export const slugify = (texto: string) =>
    texto
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

/** 750 → "12 h 30 min" */
export const formatDuracion = (min: number) => {
    const total = Number(min) || 0;
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
};

export const formatFecha = (iso: string | null | undefined) => {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

/** "" → null y recorta espacios (el backend guarda los opcionales vacíos como null). */
export const opcional = (v: string | null | undefined) => {
    const t = (v ?? '').trim();
    return t === '' ? null : t;
};

/** Siguiente número de orden disponible. */
export const siguienteOrden = (lista: { orden: number }[]) => lista.reduce((m, x) => Math.max(m, x.orden), 0) + 1;

/** Errores de validación por campo: { campo: mensaje }. */
export type ErroresCampo<K extends string> = Partial<Record<K, string>>;

export const contarErrores = (e: Record<string, string | undefined>) => Object.values(e).filter(Boolean).length;

/** URL absoluta http(s). Evita guardar textos como "22", que el navegador trataría como una ruta de la propia app. */
export const esUrlValida = (v: string) => {
    try {
        const u = new URL(v);
        return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
        return false;
    }
};
