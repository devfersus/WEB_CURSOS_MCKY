import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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

interface Props {
    idLeccion: string;
    url      : string;
    titulo   : string;
    /** Avisa cuando cambia la posición guardada (al pausar, terminar o salir). */
    onGuardado?: () => void;
}

/**
 * Iframe de Cloudflare Stream que recuerda dónde se quedó el alumno y retoma desde ahí.
 * Montarlo con `key={idLeccion}`.
 */
export const ReproductorStream = ({ idLeccion, url, titulo, onGuardado }: Props) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    // Se lee una sola vez al abrir: si cambiara en cada render, el iframe se recargaría.
    const [inicio, setInicio] = useState(() => leerPosicion(idLeccion));
    const [recarga, setRecarga] = useState(0);
    // Al pedir "Ver desde el inicio" no se debe volver a guardar la posición vieja al desmontar.
    const reiniciando = useRef(false);
    const onGuardadoRef = useRef(onGuardado);
    const inicioRef = useRef(inicio);
    useEffect(() => { onGuardadoRef.current = onGuardado; inicioRef.current = inicio; });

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
            // Refuerzo por si el reproductor ignoró `startTime`: en el primer play se salta al segundo guardado.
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
        const alPausar = () => guardar(true);
        const alTerminar = () => { logPosicion('video terminado: se borra la posición'); borrarPosicion(idLeccion); onGuardadoRef.current?.(); };
        const alCerrarPestana = () => guardar(false);
        const alOcultar = () => { if (document.visibilityState === 'hidden') guardar(false); };

        logPosicion(`abrir lección ${idLeccion}: posición guardada ${inicioRef.current}s`);
        cargarSdk().then(() => {
            if (cancelado || !iframeRef.current || !window.Stream) return;
            player = window.Stream(iframeRef.current);
            logPosicion('SDK de Cloudflare listo');
            player.addEventListener('play', alReproducir);
            player.addEventListener('timeupdate', alAvanzar);
            player.addEventListener('pause', alPausar);
            player.addEventListener('seeked', alPausar);
            player.addEventListener('ended', alTerminar);
            window.addEventListener('pagehide', alCerrarPestana);
            document.addEventListener('visibilitychange', alOcultar);
        }).catch((e) => {
            // Sin SDK el video se ve igual, solo no se recuerda la posición.
            console.warn('[ReproductorStream]', e);
        });

        return () => {
            cancelado = true;
            window.removeEventListener('pagehide', alCerrarPestana);
            document.removeEventListener('visibilitychange', alOcultar);
            if (player) {
                if (!reiniciando.current) guardar(true);
                player.removeEventListener('play', alReproducir);
                player.removeEventListener('timeupdate', alAvanzar);
                player.removeEventListener('pause', alPausar);
                player.removeEventListener('seeked', alPausar);
                player.removeEventListener('ended', alTerminar);
            }
        };
    }, [idLeccion, recarga]);

    const desdeElInicio = () => {
        reiniciando.current = true;
        borrarPosicion(idLeccion);
        setInicio(0);
        setRecarga((n) => n + 1);   // recarga el iframe sin startTime
        onGuardado?.();
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Box component="iframe" ref={iframeRef} key={recarga} src={conInicio(url, inicio)} title={`Video: ${titulo}`}
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen
                sx={{ border: 0, width: '100%', aspectRatio: '16 / 9', borderRadius: 4, bgcolor: '#0B0F19', display: 'block', boxShadow: tokens.sombraHover }} />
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
