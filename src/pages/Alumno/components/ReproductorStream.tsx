import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import ReplayRounded from '@mui/icons-material/ReplayRounded';
import { tokens } from '../theme/alumnoTema';
import { formatTiempo } from '../utils/alumnoUtils';
import { borrarPosicion, guardarPosicion, leerPosicion, logPosicion } from '../utils/posicionVideo';

// SDK oficial del reproductor de Cloudflare Stream: permite leer el segundo actual del iframe.
// https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/using-the-player-api/
const SDK_URL = 'https://embed.cloudflarestream.com/embed/sdk.latest.js';

interface StreamPlayer {
    currentTime: number;
    duration   : number;
    play       : () => Promise<void>;
    pause      : () => void;
    addEventListener   : (evento: string, fn: () => void) => void;
    removeEventListener: (evento: string, fn: () => void) => void;
}
declare global {
    interface Window { Stream?: (iframe: HTMLIFrameElement) => StreamPlayer; }
}

let sdkPromesa: Promise<void> | null = null;
const cargarSdk = () => {
    if (window.Stream) return Promise.resolve();
    sdkPromesa ??= new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = SDK_URL;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => { sdkPromesa = null; reject(new Error('No se pudo cargar el SDK de Cloudflare Stream')); };
        document.head.appendChild(script);
    });
    return sdkPromesa;
};

/** Cada cuánto se guarda la posición mientras reproduce. */
const GUARDAR_CADA_SEG = 5;

/** Agrega `startTime` a la URL del iframe para empezar en ese segundo. */
const conInicio = (url: string, seg: number) => {
    if (seg <= 0) return url;
    const u = new URL(url);
    u.searchParams.set('startTime', `${Math.floor(seg)}s`);
    return u.toString();
};

/**
 * Posiciones rotantes de la marca de agua [top%, left%].
 * Cambian cada 30 s para que no sea fácil recortarla en edición.
 */
const POSICIONES_MARCA: [number, number][] = [
    [8, 8], [8, 55], [38, 12], [38, 58],
    [65, 8], [65, 52], [78, 28], [22, 38],
];

interface Props {
    idLeccion    : string;
    url          : string;
    titulo       : string;
    /** Nombre o email del alumno que se superpone como marca de agua. */
    watermarkText?: string;
    /** Avisa cuando cambia la posición guardada (al pausar, terminar o salir). */
    onGuardado?  : () => void;
}

/**
 * Iframe de Cloudflare Stream con:
 *  - Reanudación desde la última posición.
 *  - Marca de agua dinámica (nombre del alumno).
 *  - Bloqueo de menú contextual.
 *  - Overlay cuando se detectan DevTools abiertos.
 *  - Pausa automática al interceptar getDisplayMedia (grabación de pantalla en el navegador).
 *
 * Montarlo con `key={idLeccion}`.
 */
export const ReproductorStream = ({ idLeccion, url, titulo, watermarkText, onGuardado }: Props) => {
    const iframeRef  = useRef<HTMLIFrameElement>(null);
    const playerRef  = useRef<StreamPlayer | null>(null);
    const [inicio, setInicio]         = useState(() => leerPosicion(idLeccion));
    const [recarga, setRecarga]       = useState(0);
    const [posMarca, setPosMarca]     = useState(0);
    const [devBlocker, setDevBlocker] = useState(false);
    const reiniciando    = useRef(false);
    const onGuardadoRef  = useRef(onGuardado);
    const inicioRef      = useRef(inicio);
    useEffect(() => { onGuardadoRef.current = onGuardado; inicioRef.current = inicio; });

    // ── Posición de reproducción + SDK ────────────────────────────────────────
    useEffect(() => {
        let player: StreamPlayer | null = null;
        let ultimoGuardado = 0;
        let cancelado = false;
        // Hasta el primer play el reproductor informa currentTime = 0: guardar antes borraría la posición buena.
        let reprodujo = false;
        let saltoHecho = false;
        reiniciando.current = false;

        const guardar = (avisar: boolean) => {
            if (!player || !reprodujo) return;
            guardarPosicion(idLeccion, player.currentTime, player.duration);
            if (avisar) onGuardadoRef.current?.();
        };
        const alReproducir = () => {
            logPosicion('play', { currentTime: player?.currentTime, inicioGuardado: inicioRef.current });
            reprodujo = true;
            const inicioGuardado = inicioRef.current;
            if (player && !saltoHecho && inicioGuardado > 0 && player.currentTime < inicioGuardado - 2) {
                player.currentTime = inicioGuardado;
            }
            saltoHecho = true;
        };
        const alAvanzar = () => {
            if (!player || !reprodujo) return;
            if (Math.abs(player.currentTime - ultimoGuardado) >= GUARDAR_CADA_SEG) {
                ultimoGuardado = player.currentTime;
                guardar(false);
            }
        };
        const alPausar       = () => guardar(true);
        const alTerminar     = () => { logPosicion('video terminado: se borra la posición'); borrarPosicion(idLeccion); onGuardadoRef.current?.(); };
        const alCerrarPestana = () => guardar(false);
        const alOcultar      = () => { if (document.visibilityState === 'hidden') guardar(false); };

        logPosicion(`abrir lección ${idLeccion}: posición guardada ${inicioRef.current}s`);
        cargarSdk().then(() => {
            if (cancelado || !iframeRef.current || !window.Stream) return;
            player = window.Stream(iframeRef.current);
            playerRef.current = player;
            logPosicion('SDK de Cloudflare listo');
            player.addEventListener('play',       alReproducir);
            player.addEventListener('timeupdate', alAvanzar);
            player.addEventListener('pause',      alPausar);
            player.addEventListener('seeked',     alPausar);
            player.addEventListener('ended',      alTerminar);
            window.addEventListener('pagehide',         alCerrarPestana);
            document.addEventListener('visibilitychange', alOcultar);
        }).catch((e) => {
            // Sin SDK el video se ve igual, solo no se recuerda la posición.
            console.warn('[ReproductorStream]', e);
        });

        return () => {
            cancelado = true;
            playerRef.current = null;
            window.removeEventListener('pagehide', alCerrarPestana);
            document.removeEventListener('visibilitychange', alOcultar);
            if (player) {
                if (!reiniciando.current) guardar(true);
                player.removeEventListener('play',       alReproducir);
                player.removeEventListener('timeupdate', alAvanzar);
                player.removeEventListener('pause',      alPausar);
                player.removeEventListener('seeked',     alPausar);
                player.removeEventListener('ended',      alTerminar);
            }
        };
    }, [idLeccion, recarga]);

    // ── Marca de agua: rota posición cada 30 s ────────────────────────────────
    useEffect(() => {
        if (!watermarkText) return;
        const id = setInterval(
            () => setPosMarca((p) => (p + 1) % POSICIONES_MARCA.length),
            30_000,
        );
        return () => clearInterval(id);
    }, [watermarkText]);

    // ── Detección de DevTools (heurística por tamaño de ventana) ─────────────
    // No es 100% infalible pero cubre el caso más común (panel lateral/inferior).
    useEffect(() => {
        const UMBRAL = 160;
        const detectar = () => {
            const abierto =
                window.outerWidth  - window.innerWidth  > UMBRAL ||
                window.outerHeight - window.innerHeight > UMBRAL;
            setDevBlocker(abierto);
            if (abierto) playerRef.current?.pause();
        };
        window.addEventListener('resize', detectar);
        return () => window.removeEventListener('resize', detectar);
    }, []);

    // ── Interceptar getDisplayMedia (grabación desde el navegador) ────────────
    // Pausa el video si el alumno usa la API de captura de pantalla del browser.
    // No bloquea grabadoras externas (OBS, Windows Game Bar, etc.).
    useEffect(() => {
        if (!navigator.mediaDevices?.getDisplayMedia) return;
        const original = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
        try {
            navigator.mediaDevices.getDisplayMedia = async (
                ...args: Parameters<MediaDevices['getDisplayMedia']>
            ): Promise<MediaStream> => {
                playerRef.current?.pause();
                return original(...args);
            };
            return () => { navigator.mediaDevices.getDisplayMedia = original; };
        } catch {
            // Algunos navegadores no permiten sobrescribir esta propiedad.
        }
    }, []);

    const desdeElInicio = () => {
        reiniciando.current = true;
        borrarPosicion(idLeccion);
        setInicio(0);
        setRecarga((n) => n + 1);
        onGuardado?.();
    };

    const [marcaTop, marcaLeft] = POSICIONES_MARCA[posMarca];

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {/* Wrapper con protecciones visuales */}
            <Box
                sx={{
                    position: 'relative', borderRadius: 4, overflow: 'hidden',
                    bgcolor: '#0B0F19', boxShadow: tokens.sombraHover,
                }}
                onContextMenu={(e) => e.preventDefault()}
            >
                {/* Iframe de Cloudflare Stream: sin picture-in-picture en allow */}
                <Box
                    component="iframe"
                    ref={iframeRef}
                    key={recarga}
                    src={conInicio(url, inicio)}
                    title={`Video: ${titulo}`}
                    allow="accelerometer; gyroscope; autoplay; encrypted-media"
                    allowFullScreen
                    sx={{ border: 0, width: '100%', aspectRatio: '16 / 9', display: 'block' }}
                />

                {/* Marca de agua dinámica: identifica al alumno si graba la pantalla */}
                {watermarkText && (
                    <Box
                        aria-hidden="true"
                        sx={{
                            position: 'absolute',
                            top:  `${marcaTop}%`,
                            left: `${marcaLeft}%`,
                            opacity: 0.09,
                            color: 'white',
                            fontSize: 13,
                            fontWeight: 500,
                            pointerEvents: 'none',
                            userSelect: 'none',
                            transform: 'rotate(-15deg)',
                            transition: 'top 1.2s ease, left 1.2s ease',
                            textShadow: '0 1px 4px rgba(0,0,0,0.95)',
                            whiteSpace: 'nowrap',
                            zIndex: 2,
                        }}
                    >
                        {watermarkText}
                    </Box>
                )}

                {/* Overlay cuando se detectan DevTools abiertos */}
                {devBlocker && (
                    <Box
                        aria-live="polite"
                        sx={{
                            position: 'absolute', inset: 0, zIndex: 10,
                            bgcolor: 'rgba(0,0,0,0.92)',
                            display: 'flex', flexDirection: 'column',
                            alignItems: 'center', justifyContent: 'center', gap: 1.5,
                        }}
                    >
                        <Typography sx={{ color: 'white', fontWeight: 600, fontSize: 17 }}>
                            Video pausado
                        </Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, textAlign: 'center', maxWidth: 300 }}>
                            Cierra las herramientas de desarrollador para continuar.
                        </Typography>
                    </Box>
                )}
            </Box>

            {inicio > 0 && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 14, color: tokens.text2 }}>
                    Retomando desde {formatTiempo(inicio)}.
                    <Button size="small" startIcon={<ReplayRounded />} onClick={desdeElInicio} sx={{ minHeight: 32 }}>
                        Ver desde el inicio
                    </Button>
                </Box>
            )}
        </Box>
    );
};
