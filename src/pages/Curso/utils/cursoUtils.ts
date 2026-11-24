import axios from 'axios';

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
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('es-PE');
};

/** "" → null y recorta espacios (el backend guarda los opcionales vacíos como null). */
export const opcional = (v: string | null | undefined) => {
    const t = (v ?? '').trim();
    return t === '' ? null : t;
};

/**
 * Traduce un error de axios (ProblemDetails) a un mensaje para el usuario.
 * 400 / 409 → `detail` del backend; 404 → no existe; 5xx → mensaje genérico.
 */
export const mensajeError = (error: unknown, generico = 'Ocurrió un error inesperado. Inténtalo nuevamente.') => {
    if (!axios.isAxiosError(error)) return generico;
    const status = error.response?.status;
    const data = error.response?.data as
        | { detail?: string; title?: string; errors?: Record<string, string[]> }
        | undefined;

    if (!status) return 'No se pudo conectar con el servidor.';
    if (status >= 500) return generico;
    if (data?.detail) return data.detail;
    if (data?.errors) {
        const primero = Object.values(data.errors).flat()[0];
        if (primero) return primero;
    }
    if (status === 404) return 'El registro no existe o fue eliminado.';
    return data?.title ?? generico;
};

/** Color de relleno para la miniatura cuando el curso no tiene imagen. */
const THUMBS = ['#C9D6F5', '#CFE8D8', '#F3DCC4', '#D9D3F2', '#F2D3DB', '#D3ECF2'];
export const colorThumb = (semilla: string) => {
    let h = 0;
    for (const c of semilla) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return THUMBS[h % THUMBS.length];
};
