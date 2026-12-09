import { useMemo, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import type { ICursoDetalleCompra, IDetallesCompraData } from '../../interface/ICurso.interface';
import { nombreUsuario, textoAcceso, vigencia, type ClaveVigencia } from '../detalleCompraUtils';
import { MenuAcciones } from '../../../../shared/ui/ui';
import { CeldaAcciones, ListadoMaestro } from '../../../../shared/ui/maestro';
import { tokens } from '../../../../shared/theme/theme';

interface Props {
    data        : IDetallesCompraData;
    aviso       : ReactNode;
    onNuevo     : () => void;
    onEditar    : (d: ICursoDetalleCompra) => void;
    onActivar   : (d: ICursoDetalleCompra) => void;
    onDesactivar: (d: ICursoDetalleCompra) => void;
}

type ClaveEstado = 'act' | 'ina' | 'nul';

const VIGENCIAS: Record<ClaveVigencia, { label: string; color: string }> = {
    vig: { label: 'Vigente', color: tokens.success },
    pro: { label: 'Por iniciar', color: tokens.accent },
    ven: { label: 'Vencida', color: tokens.error },
    sin: { label: 'Sin fechas', color: tokens.neutralDot },
};
const ESTADOS: Record<ClaveEstado, { label: string; color: string }> = {
    act: { label: 'Activo', color: tokens.success },
    ina: { label: 'Inactivo', color: tokens.neutralDot },
    nul: { label: 'Sin definir', color: tokens.warning },
};

const estadoDe = (activo: boolean | null): ClaveEstado => {
    if (activo == null) return 'nul';
    return activo ? 'act' : 'ina';
};

/** Como EstadoPunto, con los colores propios de vigencia (azul) y "Sin definir" (ámbar). */
const Punto = ({ color, texto }: { color: string; texto: string }) => (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, fontSize: 14 }}>
        <Box component="span" aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', flex: 'none', bgcolor: color }} />
        {texto}
    </Box>
);

const Filtro = ({ etiqueta, todos, value, onChange, opciones }: {
    etiqueta: string; todos: string; value: string; onChange: (v: string) => void; opciones: Record<string, { label: string }>;
}) => (
    <TextField select value={value} onChange={(e) => onChange(e.target.value)} sx={{ minWidth: 180 }}
        slotProps={{ select: { displayEmpty: true, inputProps: { 'aria-label': etiqueta } } }}>
        <MenuItem value="">{todos}</MenuItem>
        {Object.entries(opciones).map(([k, o]) => <MenuItem key={k} value={k}>{o.label}</MenuItem>)}
    </TextField>
);

export const DetalleCompraList = ({ data, aviso, onNuevo, onEditar, onActivar, onDesactivar }: Props) => {
    const [q, setQ] = useState('');
    const [fVig, setFVig] = useState('');
    const [fEst, setFEst] = useState('');

    const filas = useMemo(() => {
        const texto = q.trim().toLowerCase();
        return data.detalles
            .map((d) => ({
                d,
                nombre: nombreUsuario(data.usuarios, d.idUsuarioCompra),
                acceso: textoAcceso(d, data.cursos),
                vig   : vigencia(d),
                est   : estadoDe(d.activo),
            }))
            .filter((r) => (!texto || r.nombre.toLowerCase().includes(texto)) && (!fVig || r.vig.clave === fVig) && (!fEst || r.est === fEst));
    }, [data, q, fVig, fEst]);

    const limpiar = () => { setQ(''); setFVig(''); setFEst(''); };

    return (
        <ListadoMaestro
            ruta={['Ventas', 'Detalles de compra']}
            titulo="Detalles de compra"
            subtitulo="Qué cursos puede ver cada usuario y durante cuánto tiempo."
            textoNuevo="Nuevo detalle"
            onNuevo={onNuevo}
            encabezados={['Usuario', 'Acceso', 'Vigencia', 'Estado', '']}
            total={filas.length}
            nombrePlural="registros"
            pie={`Mostrando ${filas.length} de ${data.detalles.length} registros`}
            vacio={data.detalles.length
                ? {
                    titulo: 'No hay detalles de compra que coincidan', texto: 'Prueba con otro nombre o quita los filtros.',
                    accion: <Button variant="outlined" onClick={limpiar}>Quitar filtros</Button>,
                }
                : { titulo: 'Aún no hay detalles de compra', texto: 'Registra el primero con “Nuevo detalle”.' }}
            error={aviso}
            minWidth={900}
            filtros={
                <>
                    <TextField type="search" placeholder="Buscar por nombre" value={q} onChange={(e) => setQ(e.target.value)} sx={{ flex: '1 1 280px' }}
                        slotProps={{
                            htmlInput: { 'aria-label': 'Buscar por usuario' },
                            input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: tokens.text3 }} /></InputAdornment> },
                        }} />
                    <Filtro etiqueta="Vigencia" todos="Toda vigencia" value={fVig} onChange={setFVig} opciones={VIGENCIAS} />
                    <Filtro etiqueta="Estado" todos="Todos los estados" value={fEst} onChange={setFEst} opciones={ESTADOS} />
                </>
            }
        >
            {filas.map(({ d, nombre, acceso, vig, est }) => (
                <TableRow key={d.idCursoDetalleCompra} hover>
                    <TableCell sx={{ fontWeight: 500 }}>{nombre}</TableCell>
                    <TableCell>
                        <div>{acceso.titulo}</div>
                        <Typography variant="caption" component="div" sx={{ mt: 0.25, maxWidth: 340, overflowWrap: 'anywhere' }}>{acceso.detalle}</Typography>
                    </TableCell>
                    <TableCell>
                        <Punto color={VIGENCIAS[vig.clave].color} texto={vig.texto} />
                        <Typography variant="caption" component="div" sx={{ mt: 0.25, whiteSpace: 'nowrap' }}>{vig.rango}</Typography>
                    </TableCell>
                    <TableCell><Punto color={ESTADOS[est].color} texto={ESTADOS[est].label} /></TableCell>
                    <CeldaAcciones>
                        <Button onClick={() => onEditar(d)}>Editar</Button>
                        <MenuAcciones acciones={[est === 'act'
                            ? { label: 'Desactivar acceso', onClick: () => onDesactivar(d), peligro: true }
                            : { label: 'Activar acceso', onClick: () => onActivar(d) }]} />
                    </CeldaAcciones>
                </TableRow>
            ))}
        </ListadoMaestro>
    );
};
