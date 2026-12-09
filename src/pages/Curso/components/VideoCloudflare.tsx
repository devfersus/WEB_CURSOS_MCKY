import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined';
import MovieOutlined from '@mui/icons-material/MovieOutlined';
import { tokens } from '../../../shared/theme/theme';
import { ConfirmarDialog, EstadoPunto } from '../../../shared/ui/ui';
import {
    esperarProcesado, obtenerEstadoVideo, subirVideo, validarArchivoVideo, type IEstadoVideo, type TipoVideo,
} from '../api/VideoApi';

interface Props {
    tipo      : TipoVideo;
    /** id de la sección o del curso (ya guardado). */
    id        : string;
    label?    : string;
    /** Avisa cada vez que cambia el estado del video en Cloudflare. */
    onCambio? : (estado: IEstadoVideo) => void;
    /** true mientras se sube un archivo (para bloquear la navegación en el padre). */
    onOcupado?: (ocupado: boolean) => void;
    /** Archivo elegido antes de guardar el registro: se sube en cuanto se monta (si aún no tiene video). */
    archivoInicial?: File | null;
}

const esAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/**
 * Video en Cloudflare Stream de una sección o curso: estado, subida con progreso,
 * espera del procesado y reproductor. Montarlo con `key={id}` para reiniciarlo al cambiar de registro.
 */
export const VideoCloudflare = ({ tipo, id, label = 'Video', onCambio, onOcupado, archivoInicial }: Props) => {
    const [estado, setEstado] = useState<IEstadoVideo | null>(null);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [subiendo, setSubiendo] = useState<number | null>(null);
    const [esperando, setEsperando] = useState(false);
    const [errorSubida, setErrorSubida] = useState<string | null>(null);
    const [porReemplazar, setPorReemplazar] = useState<File | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const controlador = useRef(new AbortController());

    const archivoInicialRef = useRef(archivoInicial ?? null);
    const callbacks = useRef({ onCambio, onOcupado });
    useEffect(() => { callbacks.current = { onCambio, onOcupado }; });

    const aplicar = (e: IEstadoVideo) => { setEstado(e); callbacks.current.onCambio?.(e); };

    const esperar = async () => {
        setEsperando(true);
        const r = await esperarProcesado(tipo, id, controlador.current.signal);
        if (controlador.current.signal.aborted) return;
        aplicar(r);
        setEsperando(false);
    };

    const iniciar = async (archivo: File) => {
        setErrorSubida(null);
        setSubiendo(0);
        callbacks.current.onOcupado?.(true);
        try {
            await subirVideo(tipo, id, archivo, setSubiendo, controlador.current.signal);
            setSubiendo(null);
            callbacks.current.onOcupado?.(false);
            aplicar({ tieneVideo: true, estado: 'PROCESANDO', urlVideo: null });
            await esperar();
        } catch (e) {
            if (esAbort(e)) return;
            setSubiendo(null);
            callbacks.current.onOcupado?.(false);
            setErrorSubida(e instanceof Error ? e.message : 'No se pudo subir el video.');
            // Pedir la subida borra el video anterior: se vuelve a leer el estado real.
            try { aplicar(await obtenerEstadoVideo(tipo, id, controlador.current.signal)); } catch { /* se mantiene el último */ }
        }
    };

    // Al abrir: estado actual; si quedó pendiente o procesando, se retoma la espera.
    useEffect(() => {
        const ctrl = new AbortController();
        controlador.current = ctrl;
        (async () => {
            try {
                const r = await obtenerEstadoVideo(tipo, id, ctrl.signal);
                if (ctrl.signal.aborted) return;
                aplicar(r);
                const archivo = archivoInicialRef.current;
                archivoInicialRef.current = null;
                if (archivo && !r.tieneVideo) await iniciar(archivo);
                else if (r.estado === 'PENDIENTE' || r.estado === 'PROCESANDO') await esperar();
            } catch (e) {
                if (!ctrl.signal.aborted) setErrorCarga(e instanceof Error ? e.message : 'No se pudo consultar el video.');
            }
        })();
        // Al salir se cancelan la subida y la consulta en curso.
        return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tipo, id]);

    // Avisar antes de cerrar la pestaña durante la subida.
    useEffect(() => {
        if (subiendo === null) return;
        const alSalir = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', alSalir);
        return () => window.removeEventListener('beforeunload', alSalir);
    }, [subiendo]);

    const alElegir = (e: ChangeEvent<HTMLInputElement>) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';           // permite volver a elegir el mismo archivo
        if (!archivo) return;
        const invalido = validarArchivoVideo(archivo);
        if (invalido) { setErrorSubida(invalido); return; }
        if (estado?.tieneVideo) setPorReemplazar(archivo);
        else void iniciar(archivo);
    };

    const elegir = () => inputRef.current?.click();

    // ── Estado visible ───────────────────────────────────────────────────────
    const fase = errorCarga ? 'errorCarga'
        : estado === null ? 'cargando'
        : subiendo !== null ? 'subiendo'
        : estado.estado === 'LISTO' ? 'listo'
        : estado.estado === 'ERROR' ? 'error'
        : estado.estado === 'PROCESANDO' ? (esperando ? 'procesando' : 'sigueProcesando')
        : estado.estado === 'PENDIENTE' ? 'pendiente'
        : 'sinVideo';

    const punto = {
        sinVideo: <EstadoPunto texto="Sin video" color="gris" />,
        subiendo: <EstadoPunto texto={`Subiendo ${subiendo ?? 0} %`} color="gris" />,
        procesando: <EstadoPunto texto="Procesando…" color="gris" />,
        sigueProcesando: <EstadoPunto texto="Procesando…" color="gris" />,
        pendiente: <EstadoPunto texto="Pendiente" color="gris" />,
        listo: <EstadoPunto texto="Listo" color="verde" />,
        error: <EstadoPunto texto="Error" color="rojo" />,
    }[fase as string] ?? null;

    const botonSubir = (texto: string, variante: 'contained' | 'outlined' = 'outlined') => (
        <Button variant={variante} startIcon={<CloudUploadOutlined />} onClick={elegir} sx={{ alignSelf: 'flex-start' }}>{texto}</Button>
    );

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Typography component="span" sx={{ fontSize: 14, fontWeight: 500 }}>{label}</Typography>
                {punto}
            </Box>

            <input ref={inputRef} type="file" accept="video/*" hidden onChange={alElegir} />

            {fase === 'cargando' && <Skeleton variant="rounded" height={44} />}

            {fase === 'errorCarga' && <Alert severity="error">{errorCarga}</Alert>}

            {fase === 'sinVideo' && (
                <>
                    <Typography sx={{ fontSize: 13, color: tokens.text3 }}>Sube un archivo de video (MP4 recomendado). Máximo 30 GB.</Typography>
                    {botonSubir('Subir video')}
                </>
            )}

            {fase === 'subiendo' && (
                <Box role="status" aria-live="polite">
                    <LinearProgress variant="determinate" value={subiendo ?? 0} aria-label="Progreso de la subida" sx={{ height: 8 }} />
                    <Typography sx={{ mt: 1, fontSize: 13, color: tokens.text2 }}>
                        Subiendo… {subiendo ?? 0} %. No cierres esta pestaña hasta que termine.
                    </Typography>
                </Box>
            )}

            {fase === 'procesando' && (
                <Box role="status" aria-live="polite">
                    <LinearProgress aria-label="Procesando video" sx={{ height: 8 }} />
                    <Typography sx={{ mt: 1, fontSize: 13, color: tokens.text2 }}>
                        Cloudflare está procesando el video. Puede tardar unos minutos; puedes seguir trabajando.
                    </Typography>
                </Box>
            )}

            {fase === 'sigueProcesando' && (
                <>
                    <Typography sx={{ fontSize: 13, color: tokens.text2 }}>Sigue procesándose. Vuelve a consultar en unos minutos.</Typography>
                    <Button variant="outlined" onClick={() => void esperar()} sx={{ alignSelf: 'flex-start' }}>Consultar de nuevo</Button>
                </>
            )}

            {fase === 'pendiente' && (
                <>
                    <Typography sx={{ fontSize: 13, color: tokens.text2 }}>
                        La subida se pidió pero el archivo no terminó de llegar. Si se interrumpió, vuelve a subirlo.
                    </Typography>
                    {botonSubir('Volver a subir')}
                </>
            )}

            {fase === 'listo' && (
                <>
                    {estado?.urlVideo && (
                        <Box component="iframe" src={estado.urlVideo} title={`${label}: reproductor`}
                            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen
                            sx={{ border: 0, width: '100%', aspectRatio: '16 / 9', borderRadius: 2, bgcolor: '#0B0F19' }} />
                    )}
                    {botonSubir('Reemplazar video')}
                </>
            )}

            {fase === 'error' && (
                <>
                    <Alert severity="error">Cloudflare no pudo procesar el video. Prueba con otro archivo (MP4 H.264).</Alert>
                    {botonSubir('Volver a subir')}
                </>
            )}

            {errorSubida && <Alert severity="error" onClose={() => setErrorSubida(null)}>{errorSubida}</Alert>}

            <ConfirmarDialog
                abierto={porReemplazar !== null}
                titulo="¿Reemplazar video?"
                mensaje={`El video actual se borrará de Cloudflare y se subirá “${porReemplazar?.name ?? ''}” en su lugar. No se puede deshacer.`}
                textoConfirmar="Reemplazar video"
                onCerrar={() => setPorReemplazar(null)}
                onConfirmar={async () => { const f = porReemplazar!; void iniciar(f); }}
            />
        </Box>
    );
};

/**
 * Selector de MP4 para un registro que aún no se guarda: solo guarda el archivo elegido;
 * la subida la hace <VideoCloudflare archivoInicial> después de guardar.
 */
export const SelectorArchivoVideo = ({ label = 'Video', archivo, onCambio }: {
    label?: string; archivo: File | null; onCambio: (archivo: File | null) => void;
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);

    const alElegir = (e: ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const invalido = validarArchivoVideo(f);
        setError(invalido);
        if (!invalido) onCambio(f);
    };
    const mb = (bytes: number) => `${(bytes / (1024 * 1024)).toLocaleString('es-PE', { maximumFractionDigits: 1 })} MB`;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography component="span" sx={{ fontSize: 14, fontWeight: 500 }}>
                {label} <Box component="span" sx={{ color: tokens.text3, fontWeight: 400 }}>(opcional)</Box>
            </Typography>
            <input ref={inputRef} type="file" accept="video/*" hidden onChange={alElegir} />
            {archivo ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1.25, border: `1px solid ${tokens.border}`, borderRadius: 2 }}>
                    <MovieOutlined sx={{ color: tokens.text3 }} aria-hidden="true" />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{archivo.name}</Typography>
                        <Typography sx={{ fontSize: 12, color: tokens.text3 }}>{mb(archivo.size)}</Typography>
                    </Box>
                    <Button size="small" onClick={() => onCambio(null)}>Quitar</Button>
                </Box>
            ) : (
                <Button variant="outlined" startIcon={<CloudUploadOutlined />} onClick={() => inputRef.current?.click()} sx={{ alignSelf: 'flex-start' }}>
                    Elegir video (.mp4)
                </Button>
            )}
            <Typography sx={{ fontSize: 12, color: tokens.text3 }}>
                {archivo ? 'Se subirá a Cloudflare al guardar.' : 'MP4 recomendado. Máximo 30 GB.'}
            </Typography>
            {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
        </Box>
    );
};
