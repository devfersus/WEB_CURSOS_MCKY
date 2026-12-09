import * as tus from 'tus-js-client';
import { createApiInstance } from '../../../shared/api/tareoApi';
import { mensajeError, statusError } from '../../../shared/api/errores';

// ─── Subida de videos a Cloudflare Stream (ver API_VIDEOS_FRONT.md) ──────────
//   1. Se pide a la API una URL de subida de un solo uso.
//   2. El archivo va DIRECTO a Cloudflare (no pasa por la API).
//   3. Se consulta el estado cada 5 s hasta LISTO o ERROR.
// El JWT solo se envía a nuestra API, nunca a Cloudflare.

export type TipoVideo = 'seccion' | 'curso';
export type EstadoVideo = 'PENDIENTE' | 'PROCESANDO' | 'LISTO' | 'ERROR';

export interface IEstadoVideo {
    tieneVideo: boolean;
    estado    : EstadoVideo | null;
    /** URL del reproductor (iframe). Solo cuando estado = LISTO. */
    urlVideo  : string | null;
}

interface ISubidaDirecta { uid: string; uploadUrl: string; }

const RUTA = '/api/curso/videos';
const http = createApiInstance(RUTA);
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

const LIMITE_SUBIDA_SIMPLE = 190 * 1024 * 1024;     // Cloudflare: 200 MB en subida simple
const LIMITE_MAXIMO = 30 * 1024 * 1024 * 1024;       // Cloudflare: 30 GB por archivo
const INTERVALO_ESTADO_MS = 5000;
const ESPERA_MAXIMA_MS = 30 * 60 * 1000;

const param = (tipo: TipoVideo, id: string) => ({ [tipo === 'seccion' ? 'idSeccion' : 'idCurso']: id });

/** URL absoluta de nuestra API (en desarrollo API_BASE es '' y se usa el proxy de Vite). */
const urlApi = (tipo: TipoVideo, accion: string, id: string) => {
    const u = new URL(`${API_BASE}${RUTA}/${tipo}/${accion}`, window.location.origin);
    Object.entries(param(tipo, id)).forEach(([k, v]) => u.searchParams.set(k, v));
    return u.toString();
};
const ORIGEN_API = new URL(API_BASE || '/', window.location.origin).origin;
const esNuestraApi = (url: string) => new URL(url, window.location.origin).origin === ORIGEN_API;

/** Mensaje para el usuario según el status de la API (ProblemDetails → detail). */
const mensajePorStatus = (status: number | undefined, detalle?: string) => {
    if (status === 404) return 'Guarda primero el registro y luego sube el video.';
    if (status === 502) return 'Cloudflare respondió con un error. Inténtalo de nuevo en unos minutos.';
    if (status === 503) return 'La subida de videos no está configurada en el servidor. Avisa al equipo de backend.';
    return detalle;
};

const errorApi = (e: unknown) =>
    new Error(mensajePorStatus(statusError(e)) ?? mensajeError(e, 'No se pudo preparar la subida del video.'));

export const validarArchivoVideo = (archivo: File): string | null => {
    if (!archivo.type.startsWith('video/')) return 'El archivo no es un video.';
    if (archivo.size > LIMITE_MAXIMO) return 'El video supera los 30 GB.';
    return null;
};

/**
 * Sube el video directo a Cloudflare: subida simple hasta 190 MB, por partes (tus) si es mayor.
 * Se cancela con `signal`.
 */
export async function subirVideo(
    tipo: TipoVideo, id: string, archivo: File, onProgreso: (porcentaje: number) => void, signal?: AbortSignal,
): Promise<void> {
    const invalido = validarArchivoVideo(archivo);
    if (invalido) throw new Error(invalido);

    if (archivo.size <= LIMITE_SUBIDA_SIMPLE) {
        let uploadUrl: string;
        try {
            uploadUrl = (await http.post<ISubidaDirecta>(`/${tipo}/subida`, null, { params: param(tipo, id), signal })).data.uploadUrl;
        } catch (e) {
            throw errorApi(e);
        }
        await subirConProgreso(uploadUrl, archivo, onProgreso, signal);
        return;
    }

    await new Promise<void>((resolve, reject) => {
        const upload = new tus.Upload(archivo, {
            endpoint: urlApi(tipo, 'tus', id),
            chunkSize: 50 * 1024 * 1024,              // múltiplo de 256 KiB, mínimo 5 MB
            retryDelays: [0, 3000, 5000, 10000, 20000],
            metadata: { name: archivo.name, filetype: archivo.type },
            removeFingerprintOnSuccess: true,
            onProgress: (subido, total) => onProgreso(Math.round((subido / total) * 100)),
            onSuccess: () => resolve(),
            onError: (e) => {
                const status = e instanceof tus.DetailedError ? e.originalResponse?.getStatus() : undefined;
                if (status === 401) { localStorage.removeItem('token'); window.location.replace('/login'); }
                let detalle: string | undefined;
                try { detalle = JSON.parse(e instanceof tus.DetailedError ? e.originalResponse?.getBody() ?? '' : '').detail; } catch { /* sin body JSON */ }
                reject(new Error(mensajePorStatus(status, detalle) ?? 'Se perdió la conexión durante la subida. Inténtalo de nuevo.'));
            },
            // El JWT solo va a nuestra API (creación del upload), nunca a Cloudflare (PATCH de las partes).
            onBeforeRequest: (req) => {
                if (esNuestraApi(req.getURL())) req.setHeader('Authorization', `Bearer ${localStorage.getItem('token') ?? ''}`);
            },
        });
        signal?.addEventListener('abort', () => { upload.abort(); reject(new DOMException('Subida cancelada', 'AbortError')); });
        upload.start();
    });
}

/** fetch no informa el progreso de subida; XMLHttpRequest sí. Sin cabecera Authorization. */
function subirConProgreso(url: string, archivo: File, onProgreso: (p: number) => void, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const form = new FormData();
        form.append('file', archivo);
        const xhr = new XMLHttpRequest();
        xhr.open('POST', url);
        xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgreso(Math.round((e.loaded / e.total) * 100)); };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300
            ? resolve()
            : reject(new Error(`Cloudflare no aceptó el archivo (${xhr.status}). Inténtalo con otro archivo (MP4 H.264).`)));
        xhr.onerror = () => reject(new Error('Se perdió la conexión durante la subida. Inténtalo de nuevo.'));
        xhr.onabort = () => reject(new DOMException('Subida cancelada', 'AbortError'));
        signal?.addEventListener('abort', () => xhr.abort());
        xhr.send(form);
    });
}

/** Estado actual del video (sin esperar). */
export async function obtenerEstadoVideo(tipo: TipoVideo, id: string, signal?: AbortSignal): Promise<IEstadoVideo> {
    try {
        return (await http.get<IEstadoVideo>(`/${tipo}/estado`, { params: param(tipo, id), signal })).data;
    } catch (e) {
        throw errorApi(e);
    }
}

const dormir = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); });
});

/** Consulta cada 5 s hasta LISTO o ERROR (máx. 30 min). Devuelve el último estado conocido. */
export async function esperarProcesado(tipo: TipoVideo, id: string, signal?: AbortSignal): Promise<IEstadoVideo> {
    const limite = Date.now() + ESPERA_MAXIMA_MS;
    let ultimo: IEstadoVideo = { tieneVideo: true, estado: 'PROCESANDO', urlVideo: null };
    while (Date.now() < limite && !signal?.aborted) {
        try {
            ultimo = await obtenerEstadoVideo(tipo, id, signal);
            if (ultimo.estado === 'LISTO' || ultimo.estado === 'ERROR') return ultimo;
        } catch {
            // Error puntual de red: se reintenta en la siguiente vuelta.
        }
        await dormir(INTERVALO_ESTADO_MS, signal);
    }
    return ultimo;
}
