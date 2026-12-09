import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import ImageOutlined from '@mui/icons-material/ImageOutlined';
import BrokenImageOutlined from '@mui/icons-material/BrokenImageOutlined';
import UploadOutlined from '@mui/icons-material/FileUploadOutlined';
import { tokens } from '../../../shared/theme/theme';
import { ConfirmarDialog } from '../../../shared/ui/ui';
import { ACCEPT_IMAGEN, subirImagen, validarArchivoImagen, type TipoImagen } from '../api/ImagenApi';

interface Props {
    label     : string;
    tipo      : TipoImagen;
    /** id del curso o sección. null = aún no se guarda: el archivo queda pendiente y se sube después. */
    id        : string | null;
    /** URL actual guardada en el registro. */
    url       : string | null;
    /** Tras subir: la URL ya quedó guardada en el registro por la API. */
    onSubida? : (url: string) => void;
    /** Modo "registro nuevo": archivo elegido que se subirá al guardar. */
    pendiente?  : File | null;
    onPendiente?: (archivo: File | null) => void;
}

/**
 * Imagen en Cloudflare R2 (portada de curso o imagen de sección): vista previa, subir y reemplazar.
 * Con `id = null` solo guarda el archivo elegido; el padre lo sube con `subirImagen` después de crear el registro.
 */
export const CampoImagen = ({ label, tipo, id, url, onSubida, pendiente = null, onPendiente }: Props) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [subiendo, setSubiendo] = useState<{ archivo: File; pct: number } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [porReemplazar, setPorReemplazar] = useState<File | null>(null);
    const [urlRota, setUrlRota] = useState<string | null>(null);

    // Vista previa local del archivo que se está subiendo o que queda pendiente.
    const archivoLocal = subiendo?.archivo ?? pendiente;
    const urlLocal = useMemo(() => (archivoLocal ? URL.createObjectURL(archivoLocal) : null), [archivoLocal]);
    useEffect(() => () => { if (urlLocal) URL.revokeObjectURL(urlLocal); }, [urlLocal]);

    const subir = async (archivo: File) => {
        if (!id) return;
        setError(null);
        setSubiendo({ archivo, pct: 0 });
        try {
            const nueva = await subirImagen(tipo, id, archivo, (pct) => setSubiendo({ archivo, pct }));
            onSubida?.(nueva);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo subir la imagen.');
        } finally {
            setSubiendo(null);
        }
    };

    const alElegir = (e: ChangeEvent<HTMLInputElement>) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        const invalido = validarArchivoImagen(archivo);
        if (invalido) { setError(invalido); return; }
        setError(null);
        if (!id) onPendiente?.(archivo);
        else if (url) setPorReemplazar(archivo);
        else void subir(archivo);
    };

    const mostrada = urlLocal ?? url;
    const rota = !urlLocal && !!url && urlRota === url;
    const tieneImagen = !!url || !!pendiente;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography component="span" sx={{ fontSize: 14, fontWeight: 500 }}>
                {label} <Box component="span" sx={{ color: tokens.text3, fontWeight: 400 }}>(opcional)</Box>
            </Typography>
            <input ref={inputRef} type="file" accept={ACCEPT_IMAGEN} hidden onChange={alElegir} />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start' }}>
                {/* Vista previa 16:9 */}
                <Box sx={{ position: 'relative', width: 240, maxWidth: '100%', aspectRatio: '16 / 9', borderRadius: 2, overflow: 'hidden', border: `1px solid ${tokens.border}`, bgcolor: tokens.bgSubtle, flex: 'none' }}>
                    {mostrada && !rota ? (
                        <Box component="img" src={mostrada} alt={`Vista previa: ${label}`} onError={() => setUrlRota(url)}
                            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: subiendo ? 0.6 : 1 }} />
                    ) : (
                        <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: tokens.text3, textAlign: 'center', p: 1 }}>
                            <Box>
                                {rota ? <BrokenImageOutlined /> : <ImageOutlined />}
                                <Typography sx={{ fontSize: 12, mt: 0.5 }}>{rota ? 'No se pudo cargar la imagen' : 'Sin imagen'}</Typography>
                            </Box>
                        </Box>
                    )}
                    {subiendo && (
                        <LinearProgress variant={subiendo.pct < 100 ? 'determinate' : 'indeterminate'} value={subiendo.pct}
                            aria-label="Progreso de la subida" sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, borderRadius: 0 }} />
                    )}
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 180, flex: 1 }}>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Button variant="outlined" startIcon={<UploadOutlined />} onClick={() => inputRef.current?.click()} disabled={!!subiendo}>
                            {subiendo ? 'Subiendo…' : tieneImagen ? 'Cambiar imagen' : 'Subir imagen'}
                        </Button>
                        {!id && pendiente && <Button onClick={() => onPendiente?.(null)}>Quitar</Button>}
                    </Box>
                    <Typography sx={{ fontSize: 12, color: tokens.text3 }} role={subiendo ? 'status' : undefined}>
                        {subiendo ? `Subiendo… ${subiendo.pct} %`
                            : !id && pendiente ? 'Se subirá al guardar.'
                            : 'JPG, PNG o WebP. Recomendado 1280×720 (16:9). Se optimiza antes de subir.'}
                    </Typography>
                </Box>
            </Box>

            {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

            <ConfirmarDialog
                abierto={porReemplazar !== null}
                titulo="¿Reemplazar imagen?"
                mensaje="La imagen actual se borrará y se reemplazará por la nueva."
                textoConfirmar="Reemplazar imagen"
                onCerrar={() => setPorReemplazar(null)}
                onConfirmar={async () => { const f = porReemplazar!; void subir(f); }}
            />
        </Box>
    );
};
