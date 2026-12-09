import axios from 'axios';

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

    if (!status) return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    if (status >= 500) return generico;
    if (data?.detail) return data.detail;
    if (data?.errors) {
        const primero = Object.values(data.errors).flat()[0];
        if (primero) return primero;
    }
    if (status === 403) return 'No tienes acceso a esta información.';
    if (status === 404) return 'El registro no existe o fue eliminado.';
    return data?.title ?? generico;
};

/** Código HTTP de un error de axios (o undefined). */
export const statusError = (error: unknown) => (axios.isAxiosError(error) ? error.response?.status : undefined);
