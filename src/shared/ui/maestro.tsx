import type { FormEvent, ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import AddIcon from '@mui/icons-material/Add';
import { EncabezadoPagina, EstadoVacio, Pagina, Ruta } from './ui';
import { tokens } from '../theme/theme';

/** Pantalla de maestro: ruta, título, botón principal y tabla con pie "Mostrando N…". */
export const ListadoMaestro = ({
    ruta, titulo, subtitulo, textoNuevo, onNuevo, encabezados, total, nombrePlural, vacio, error, children, minWidth = 640, filtros, pie,
}: {
    ruta: string[]; titulo: string; subtitulo: string; textoNuevo: string; onNuevo: () => void;
    encabezados: ReactNode[]; total: number; nombrePlural: string;
    vacio: { titulo: string; texto: string; accion?: ReactNode }; error?: ReactNode; children: ReactNode; minWidth?: number;
    /** Barra de búsqueda/filtros sobre la tabla. */
    filtros?: ReactNode;
    /** Reemplaza el pie "Mostrando N … activos". */
    pie?: ReactNode;
}) => (
    <Pagina>
        <Ruta items={ruta.map((label) => ({ label }))} />
        <Box sx={{ mt: -1.5 }}>
            <EncabezadoPagina titulo={titulo} subtitulo={subtitulo}
                accion={<Button variant="contained" startIcon={<AddIcon />} onClick={onNuevo}>{textoNuevo}</Button>} />
        </Box>
        {error}
        <Paper variant="outlined">
            {filtros && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2, borderBottom: `1px solid ${tokens.border}` }}>{filtros}</Box>
            )}
            <TableContainer>
                <Table sx={{ minWidth }}>
                    <TableHead>
                        <TableRow>
                            {encabezados.map((h, i) => (
                                <TableCell key={i} align={i === encabezados.length - 1 ? 'right' : 'left'}>{h}</TableCell>
                            ))}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {total === 0 ? (
                            <TableRow>
                                <TableCell colSpan={encabezados.length} sx={{ borderBottom: 0 }}>
                                    <EstadoVacio titulo={vacio.titulo} texto={vacio.texto} accion={vacio.accion} />
                                </TableCell>
                            </TableRow>
                        ) : children}
                    </TableBody>
                </Table>
            </TableContainer>
            <Box sx={{ px: 2, py: 1.5, borderTop: `1px solid ${tokens.border}`, fontSize: 13, color: tokens.text3 }}>
                {pie ?? <>Mostrando {total} {nombrePlural} activos</>}
            </Box>
        </Paper>
    </Pagina>
);

/** Diálogo con formulario: Cancelar (secundario) + Guardar (principal). */
export const DialogoFormulario = ({
    abierto, titulo, onCerrar, onSubmit, guardando, textoGuardar, errorGeneral, maxWidth = 'sm', children,
}: {
    abierto: boolean; titulo: string; onCerrar: () => void; onSubmit: (e: FormEvent) => void;
    guardando: boolean; textoGuardar: string; errorGeneral?: string | null;
    maxWidth?: 'xs' | 'sm' | 'md'; children: ReactNode;
}) => (
    <Dialog open={abierto} onClose={guardando ? undefined : onCerrar} maxWidth={maxWidth} fullWidth>
        <Box component="form" onSubmit={onSubmit} noValidate>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '12px !important' }}>
                {guardando && <LinearProgress />}
                {children}
                {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
                <Button type="submit" variant="contained" disabled={guardando}>{guardando ? 'Guardando…' : textoGuardar}</Button>
            </DialogActions>
        </Box>
    </Dialog>
);

/** Celda de acciones por fila: Editar + menú ⋯. */
export const CeldaAcciones = ({ children }: { children: ReactNode }) => (
    <TableCell align="right" sx={{ whiteSpace: 'nowrap', py: 1 }}>{children}</TableCell>
);
