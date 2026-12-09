import { useEffect, useId, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { IDetallesCompraData } from '../../interface/ICurso.interface';
import { detalleCompraApi } from '../../api/CursoApi';
import { contarErrores, mensajeError, statusError, type ErroresCampo } from '../../utils/cursoUtils';
import {
    aFormulario, aplicarDuracion, construirBody, erroresDeApi, FORM_VACIO, resumenFechas, validar,
    type CampoDetalle, type IDetalleCompraForm,
} from '../detalleCompraUtils';
import { SelectorCursos } from './SelectorCursos';
import { Campo, CampoTexto, EncabezadoPagina, FilaSwitch, Pagina, Ruta, Tarjeta } from '../../../../shared/ui/ui';
import { tokens } from '../../../../shared/theme/theme';

interface Props {
    idDetalle: string | null;           // null = nuevo
    data     : IDetallesCompraData;
    onListado: () => void;
    onGuardado: (mensaje: string) => void;
}

const DURACIONES = [
    { meses: 1, label: '1 mes' }, { meses: 3, label: '3 meses' }, { meses: 6, label: '6 meses' }, { meses: 12, label: '1 año' },
];

const ACCESOS = [
    { valor: 'todos', titulo: 'Todos los cursos', ayuda: 'Incluye los que se publiquen después.' },
    { valor: 'algunos', titulo: 'Elegir cursos o secciones', ayuda: 'Marca un curso completo o solo algunas secciones.' },
] as const;

export const DetalleCompraForm = ({ idDetalle, data, onListado, onGuardado }: Props) => {
    const usuarioId = useId();
    const contenedor = useRef<HTMLDivElement>(null);
    const [f, setF] = useState<IDetalleCompraForm | null>(idDetalle ? null : FORM_VACIO);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState<ErroresCampo<CampoDetalle>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

    useEffect(() => {
        if (!idDetalle) return;
        let vigente = true;
        detalleCompraApi.obtener(idDetalle)
            .then((d) => { if (vigente) setF(aFormulario(d)); })
            .catch((e) => { if (vigente) setErrorCarga(mensajeError(e, 'No se pudo cargar el detalle de compra. Inténtalo nuevamente.')); });
        return () => { vigente = false; };
    }, [idDetalle]);

    const titulo = idDetalle ? 'Editar detalle de compra' : 'Nuevo detalle de compra';
    const ruta = <Ruta items={[{ label: 'Detalles de compra', onClick: onListado }, { label: titulo }]} />;

    if (!f) {
        return (
            <Pagina maxWidth={800}>
                {ruta}
                {errorCarga
                    ? <Alert severity="error" action={<Button size="small" onClick={onListado}>Volver al listado</Button>}>{errorCarga}</Alert>
                    : <><Skeleton variant="rounded" height={150} /><Skeleton variant="rounded" height={260} /></>}
            </Pagina>
        );
    }

    const set = (cambios: Partial<IDetalleCompraForm>, ...limpiar: CampoDetalle[]) => {
        setF((prev) => prev && { ...prev, ...cambios });
        setErrores((e) => ({ ...e, ...Object.fromEntries(limpiar.map((k) => [k, undefined])) }));
    };

    const guardar = async () => {
        const e = validar(f);
        // Una fecha a medio escribir llega como '' y se guardaría null sin avisar.
        for (const campo of ['inicioFechaSub', 'finFechaSub'] as const) {
            const input = contenedor.current?.querySelector<HTMLInputElement>(`input[name="${campo}"]`);
            if (input?.validity.badInput) e[campo] = 'Completa la fecha y la hora.';
        }
        setErrores(e);
        setErrorGeneral(null);
        if (contarErrores(e)) { subirAlInicio(); return; }

        setGuardando(true);
        try {
            const body = construirBody(f);
            if (idDetalle) await detalleCompraApi.actualizar(idDetalle, body);
            else await detalleCompraApi.registrar(body);
            onGuardado(idDetalle ? 'Cambios guardados.' : 'Detalle de compra registrado.');
        } catch (err) {
            const deApi = isAxiosError(err) && statusError(err) === 400 ? erroresDeApi(err.response?.data?.errors) : {};
            setErrores(deApi);
            if (!contarErrores(deApi)) {
                setErrorGeneral(statusError(err) === 404
                    ? 'Este registro ya no existe.'
                    : mensajeError(err, 'No se pudo guardar el detalle de compra. Inténtalo nuevamente.'));
            }
            setGuardando(false);
            subirAlInicio();
        }
    };

    const nErr = contarErrores(errores);
    const usuarioInactivo = !!f.idUsuarioCompra && !data.usuarios.some((u) => u.id === f.idUsuarioCompra);

    return (
        <Pagina maxWidth={800}>
            {ruta}
            <Box sx={{ mt: -1.5 }}>
                <EncabezadoPagina titulo={titulo} subtitulo="Define a qué cursos accede el usuario y hasta cuándo." />
            </Box>

            {nErr > 0 && (
                <Alert severity="error">No se pudo guardar. Revisa {nErr === 1 ? '1 campo marcado' : `${nErr} campos marcados`} en rojo.</Alert>
            )}
            {errorGeneral && <Alert severity="error" onClose={() => setErrorGeneral(null)}>{errorGeneral}</Alert>}

            <Tarjeta titulo="Usuario">
                <Campo label="Usuario que compró" htmlFor={usuarioId} error={errores.idUsuarioCompra} ayuda="Solo aparecen usuarios activos.">
                    <TextField id={usuarioId} select fullWidth value={f.idUsuarioCompra} error={!!errores.idUsuarioCompra}
                        onChange={(e) => set({ idUsuarioCompra: e.target.value }, 'idUsuarioCompra')} slotProps={{ select: { displayEmpty: true } }}>
                        <MenuItem value="" disabled><Box component="span" sx={{ color: tokens.text3 }}>Selecciona un usuario</Box></MenuItem>
                        {usuarioInactivo && <MenuItem value={f.idUsuarioCompra}>Usuario inactivo (elige otro)</MenuItem>}
                        {data.usuarios.map((u) => <MenuItem key={u.id} value={u.id}>{u.descripcion}</MenuItem>)}
                    </TextField>
                </Campo>
            </Tarjeta>

            <Tarjeta titulo="Acceso">
                <Box component="fieldset" sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
                    <Box component="legend" sx={{ p: 0, fontSize: 14, fontWeight: 500, mb: 1 }}>¿A qué cursos tiene acceso?</Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
                        {ACCESOS.map((a) => {
                            const elegido = f.acceso === a.valor;
                            return (
                                <Box key={a.valor} component="label" sx={{
                                    display: 'flex', gap: 1.5, alignItems: 'flex-start', py: 1.75, px: 2, borderRadius: '8px', cursor: 'pointer',
                                    border: `1px solid ${elegido ? tokens.accent : errores.acceso ? tokens.errorBorder : tokens.border}`,
                                    bgcolor: elegido ? tokens.rowActive : tokens.surface,
                                }}>
                                    <Radio name="acceso" value={a.valor} checked={elegido} sx={{ p: 0 }}
                                        onChange={() => set({ acceso: a.valor }, 'acceso', 'listaCursoSecciones')} />
                                    <Box>
                                        <Typography variant="body2" fontWeight={500}>{a.titulo}</Typography>
                                        <Typography variant="caption" component="div">{a.ayuda}</Typography>
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                    {errores.acceso && <Box role="alert" sx={{ mt: 0.75, fontSize: 12, fontWeight: 500, color: tokens.error }}>{errores.acceso}</Box>}
                </Box>

                {f.acceso === 'algunos' && (
                    <>
                        {f.legado && (
                            <Alert severity="info">Este registro tiene un texto antiguo: “{f.legado}”. Selecciona los cursos abajo para reemplazarlo.</Alert>
                        )}
                        <SelectorCursos cursos={data.cursos} sel={f.sel} error={errores.listaCursoSecciones}
                            onChange={(sel) => set({ sel }, 'listaCursoSecciones')} />
                    </>
                )}
            </Tarjeta>

            <Tarjeta titulo="Vigencia">
                <Box ref={contenedor} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
                    <CampoTexto label="Inicio" type="datetime-local" name="inicioFechaSub" value={f.inicio} error={errores.inicioFechaSub}
                        onChange={(e) => set({ inicio: e.target.value }, 'inicioFechaSub', 'finFechaSub')}
                        slotProps={{ htmlInput: { max: '9999-12-31T23:59' } }} />
                    <CampoTexto label="Fin" opcional type="datetime-local" name="finFechaSub" value={f.fin} error={errores.finFechaSub}
                        onChange={(e) => set({ fin: e.target.value }, 'finFechaSub')}
                        slotProps={{ htmlInput: { max: '9999-12-31T23:59' } }} />
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                    <Typography variant="caption" sx={{ mr: 0.5 }}>Duración rápida:</Typography>
                    {DURACIONES.map((d) => (
                        <Button key={d.meses} size="small" variant="outlined"
                            onClick={() => set(aplicarDuracion(f.inicio, d.meses), 'inicioFechaSub', 'finFechaSub')}>
                            {d.label}
                        </Button>
                    ))}
                </Box>
                <Typography variant="body2" sx={{ color: tokens.text2 }}>{resumenFechas(f.inicio, f.fin)}</Typography>
            </Tarjeta>

            <Tarjeta titulo="Estado">
                <FilaSwitch titulo="Acceso activo" ayuda="Si lo desactivas, el usuario deja de ver los cursos aunque siga vigente."
                    checked={f.activo} onChange={(activo) => set({ activo })} separador={false} />
            </Tarjeta>

            {/* Barra de acciones fija al pie */}
            <Box sx={{ position: 'sticky', bottom: 0, zIndex: 1, bgcolor: tokens.bg, borderTop: `1px solid ${tokens.border}`, pt: 2, pb: 3, mt: -1, display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
                <Button variant="outlined" onClick={onListado} disabled={guardando}>Cancelar</Button>
                <Button variant="contained" onClick={guardar} disabled={guardando}>
                    {guardando ? 'Guardando…' : idDetalle ? 'Guardar cambios' : 'Guardar detalle'}
                </Button>
            </Box>
        </Pagina>
    );
};

/** El scroll vive en el <main> del layout, no en window. */
const subirAlInicio = () => document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
