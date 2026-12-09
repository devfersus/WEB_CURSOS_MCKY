// ─── Posición de reproducción guardada en el navegador ───────────────────────
// Provisional hasta que el backend tenga progreso (BACKEND_ALUMNO.md §3.4):
// entonces se reemplaza por PUT /api/alumno/lecciones/{id}/progreso.

/** Por debajo de esto no vale la pena retomar. */
const MIN_SEG = 5;
/** Cerca del final se considera terminado: el 10 % de la duración, como máximo 15 s (sirve también para videos cortos). */
const MARGEN_FINAL_SEG = 15;
const margenFinal = (duracion: number) => Math.min(MARGEN_FINAL_SEG, duracion * 0.1);

/** Mensajes de diagnóstico solo en desarrollo. */
export const logPosicion = (...args: unknown[]) => { if (import.meta.env.DEV) console.debug('[posicion-video]', ...args); };
/** Las posiciones más viejas se descartan. */
const VIGENCIA_MS = 90 * 24 * 60 * 60 * 1000;

interface PosicionGuardada { s: number; d: number; t: number; }

/** Id del usuario del JWT (para no mezclar posiciones si comparten el navegador). */
const usuarioActual = () => {
    try {
        const payload = (localStorage.getItem('token') ?? '').split('.')[1];
        const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
        return String(json.codigo ?? json.sub ?? json.nameid ?? 'anon');
    } catch {
        return 'anon';
    }
};

const clave = (idLeccion: string) => `mky:alumno:${usuarioActual()}:pos:${idLeccion}`;

/** Segundo donde se quedó, o 0 si no hay nada que retomar. */
export const leerPosicion = (idLeccion: string): number => {
    try {
        const raw = localStorage.getItem(clave(idLeccion));
        if (!raw) return 0;
        const p = JSON.parse(raw) as PosicionGuardada;
        if (Date.now() - p.t > VIGENCIA_MS) { localStorage.removeItem(clave(idLeccion)); return 0; }
        return p.s;
    } catch {
        return 0;
    }
};

export const borrarPosicion = (idLeccion: string) => {
    try { localStorage.removeItem(clave(idLeccion)); } catch { /* almacenamiento no disponible */ }
};

/** Guarda la posición; si está al inicio o casi al final, la borra (no hay nada que retomar). */
export const guardarPosicion = (idLeccion: string, segundo: number, duracion: number) => {
    if (!Number.isFinite(segundo)) return;
    const cercaDelFinal = duracion > 0 && segundo >= duracion - margenFinal(duracion);
    if (segundo < MIN_SEG || cercaDelFinal) {
        logPosicion(`no se guarda ${Math.floor(segundo)}s de ${Math.floor(duracion)}s (${segundo < MIN_SEG ? 'muy al inicio' : 'casi al final'}): se borra`);
        borrarPosicion(idLeccion);
        return;
    }
    logPosicion(`guardado ${Math.floor(segundo)}s de ${Math.floor(duracion)}s`, clave(idLeccion));
    try {
        localStorage.setItem(clave(idLeccion), JSON.stringify({ s: Math.floor(segundo), d: Math.floor(duracion), t: Date.now() } satisfies PosicionGuardada));
    } catch { /* almacenamiento lleno o bloqueado: se ignora */ }
};
