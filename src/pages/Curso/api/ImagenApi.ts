import { createApiInstance } from '../../../shared/api/tareoApi';
import { mensajeError, statusError } from '../../../shared/api/errores';

// ─── Subida de imágenes a Cloudflare R2 (ver API_IMAGENES_FRONT.md) ──────────
// La imagen pasa por la API (multipart, campo "archivo"); la API la guarda en R2
// y deja la URL ya guardada en el curso o la sección.

export type TipoImagen = 'curso' | 'seccion';

const http = createApiInstance('/api/curso/imagenes');

const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
/** Tamaño recomendado de portada: 1280×720. Más grande se reduce antes de subir. */
const MAX_LADO = 1280;
/** Por debajo de este peso, una imagen que ya cabe en 1280 px se sube tal cual. */
const PESO_SIN_COMPRIMIR = 1.5 * 1024 * 1024;

export const ACCEPT_IMAGEN = TIPOS.join(',');

export const validarArchivoImagen = (archivo: File): string | null =>
    TIPOS.includes(archivo.type) ? null : 'Solo se aceptan imágenes JPG, PNG o WebP.';

const aBlob = (canvas: HTMLCanvasElement, tipo: string, calidad: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, calidad));

/** Reduce a 1280 px de lado como máximo y la convierte a WebP (o JPG si el navegador no tiene WebP). */
export async function prepararImagen(archivo: File): Promise<File> {
    let bmp: ImageBitmap;
    try {
        bmp = await createImageBitmap(archivo);
    } catch {
        throw new Error('El archivo no es una imagen válida.');
    }
    const escala = Math.min(1, MAX_LADO / Math.max(bmp.width, bmp.height));
    if (escala === 1 && archivo.size <= PESO_SIN_COMPRIMIR) { bmp.close(); return archivo; }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();

    let blob = await aBlob(canvas, 'image/webp', 0.85);
    if (!blob || blob.type !== 'image/webp') blob = await aBlob(canvas, 'image/jpeg', 0.85);
    if (!blob || blob.size >= archivo.size) return archivo;

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], archivo.name.replace(/\.[^.]+$/, '') + `.${ext}`, { type: blob.type });
}

/** Sube la imagen (ya preparada) y devuelve la URL pública, que ya quedó guardada en el registro. */
export async function subirImagen(
    tipo: TipoImagen, id: string, archivo: File, onProgreso?: (porcentaje: number) => void,
): Promise<string> {
    const invalido = validarArchivoImagen(archivo);
    if (invalido) throw new Error(invalido);
    const lista = await prepararImagen(archivo);
    if (lista.size > MAX_BYTES) throw new Error('La imagen no puede superar los 5 MB. Usa una más liviana.');

    const form = new FormData();
    form.append('archivo', lista);
    try {
        // Sin Content-Type a mano: el navegador arma el boundary del multipart.
        const r = await http.post<{ imagenUrl: string }>(`/${tipo}`, form, {
            params: { [tipo === 'curso' ? 'idCurso' : 'idSeccion']: id },
            onUploadProgress: (e) => { if (e.total) onProgreso?.(Math.round((e.loaded / e.total) * 100)); },
        });
        return r.data.imagenUrl;
    } catch (e) {
        const mensajes: Record<number, string> = {
            404: 'Guarda primero el registro y luego sube la imagen.',
            413: 'La imagen no puede superar los 5 MB. Usa una más liviana.',
            502: 'No se pudo guardar la imagen en Cloudflare. Inténtalo de nuevo en unos minutos.',
            503: 'La subida de imágenes no está configurada en el servidor. Avisa al equipo de backend.',
        };
        const status = statusError(e);
        throw new Error((status && mensajes[status]) || mensajeError(e, 'No se pudo subir la imagen. Inténtalo nuevamente.'), { cause: e });
    }
}
