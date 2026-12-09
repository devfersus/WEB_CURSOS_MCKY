import { use, useState } from 'react';
import Alert from '@mui/material/Alert';
import type { ICursoDetalleCompra, IDetallesCompraData } from '../interface/ICurso.interface';
import { cambiarActivoDetalleCompra, getDetallesCompraData } from '../api/curso.actions';
import { mensajeError } from '../utils/cursoUtils';
import { nombreUsuario } from './detalleCompraUtils';
import { ConfirmarDialog } from '../../../shared/ui/ui';
import { DetalleCompraList } from './Pages/DetalleCompraList';
import { DetalleCompraForm } from './Pages/DetalleCompraForm';

interface Props {
    getDetalles: Promise<IDetallesCompraData>;
}

type Vista = { tipo: 'lista' } | { tipo: 'form'; id: string | null };

/** Pantalla Detalles de compra: listado → formulario (nuevo/editar). */
const DetallesCompra = ({ getDetalles }: Props) => {
    const [data, setData] = useState<IDetallesCompraData>(use(getDetalles));
    const [vista, setVista] = useState<Vista>({ tipo: 'lista' });
    const [aDesactivar, setADesactivar] = useState<ICursoDetalleCompra | null>(null);
    const [aviso, setAviso] = useState<{ tipo: 'success' | 'error'; texto: string } | null>(null);

    const irA = (v: Vista) => { setAviso(null); setVista(v); };

    /** El cambio ya se guardó: si falla la recarga, el aviso lo dice para no invitar a repetirlo. */
    const recargar = async (exito: string) => {
        try {
            setData(await getDetallesCompraData());
            setAviso({ tipo: 'success', texto: exito });
        } catch {
            setAviso({ tipo: 'error', texto: `${exito} No se pudo actualizar el listado: recarga la página.` });
        }
    };

    const activar = async (d: ICursoDetalleCompra) => {
        setAviso(null);
        try {
            await cambiarActivoDetalleCompra(d.idCursoDetalleCompra, true);
        } catch (e) {
            setAviso({ tipo: 'error', texto: mensajeError(e, 'No se pudo activar el acceso. Inténtalo nuevamente.') });
            return;
        }
        await recargar('Acceso activado.');
    };

    return (
        <>
            {vista.tipo === 'lista' ? (
                <DetalleCompraList
                    data={data}
                    aviso={aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)}>{aviso.texto}</Alert>}
                    onNuevo={() => irA({ tipo: 'form', id: null })}
                    onEditar={(d) => irA({ tipo: 'form', id: d.idCursoDetalleCompra })}
                    onActivar={activar}
                    onDesactivar={setADesactivar}
                />
            ) : (
                <DetalleCompraForm
                    key={vista.id ?? 'nuevo'}
                    idDetalle={vista.id}
                    data={data}
                    onListado={() => irA({ tipo: 'lista' })}
                    onGuardado={async (mensaje) => { await recargar(mensaje); setVista({ tipo: 'lista' }); }}
                />
            )}

            <ConfirmarDialog
                abierto={aDesactivar !== null}
                titulo={`¿Desactivar el acceso de ${aDesactivar ? nombreUsuario(data.usuarios, aDesactivar.idUsuarioCompra) : ''}?`}
                mensaje="Dejará de ver los cursos de esta compra, aunque la fecha de fin no haya llegado. Puedes volver a activarlo después."
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await cambiarActivoDetalleCompra(aDesactivar!.idCursoDetalleCompra, false);
                    await recargar('Acceso desactivado.');
                }}
            />
        </>
    );
};

export default DetallesCompra;
