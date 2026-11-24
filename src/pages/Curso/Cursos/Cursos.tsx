import { use, useState } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import type { ICurso, ICursosData } from '../interface/ICurso.interface';
import { desactivarCurso, getCursosData } from '../api/curso.actions';
import { mensajeError } from '../utils/cursoUtils';
import { ConfirmarDesactivar } from '../components/CursoUi';
import { CursoList } from './Pages/CursoList';
import { CursoForm } from './Pages/CursoForm';
import { CursoSecciones } from './Pages/CursoSecciones';

interface Props {
    getCursos: Promise<ICursosData>;
}

type Vista =
    | { tipo: 'lista' }
    | { tipo: 'form'; id: string | null }
    | { tipo: 'secciones'; id: string };

/** Pantalla Cursos: listado → formulario (nuevo/editar) → secciones del curso. */
const Cursos = ({ getCursos }: Props) => {
    const [data, setData] = useState<ICursosData>(use(getCursos));
    const [vista, setVista] = useState<Vista>({ tipo: 'lista' });
    const [aDesactivar, setADesactivar] = useState<ICurso | null>(null);
    const [aviso, setAviso] = useState<{ tipo: 'success' | 'error'; texto: string } | null>(null);

    const recargar = async () => {
        try {
            setData(await getCursosData());
        } catch (e) {
            setAviso({ tipo: 'error', texto: mensajeError(e, 'No se pudo actualizar el listado de cursos.') });
        }
    };

    const volverALista = async () => {
        setVista({ tipo: 'lista' });
        await recargar();
    };

    return (
        <>
            {vista.tipo === 'lista' && (
                <CursoList
                    data={data}
                    onNuevo={() => setVista({ tipo: 'form', id: null })}
                    onEditar={(c) => setVista({ tipo: 'form', id: c.idCurso })}
                    onSecciones={(c) => setVista({ tipo: 'secciones', id: c.idCurso })}
                    onDesactivar={setADesactivar}
                />
            )}

            {vista.tipo === 'form' && (
                <CursoForm
                    key={vista.id ?? 'nuevo'}
                    idCurso={vista.id}
                    onCancelar={volverALista}
                    onGuardado={async (texto) => { setAviso({ tipo: 'success', texto }); await volverALista(); }}
                    onSecciones={(id) => setVista({ tipo: 'secciones', id })}
                />
            )}

            {vista.tipo === 'secciones' && (
                <CursoSecciones
                    idCurso={vista.id}
                    categorias={data.categorias}
                    niveles={data.niveles}
                    instructores={data.instructores}
                    onVolver={volverALista}
                    onDatos={() => setVista({ tipo: 'form', id: vista.id })}
                />
            )}

            <ConfirmarDesactivar
                abierto={aDesactivar !== null}
                nombre={aDesactivar?.titulo ?? ''}
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await desactivarCurso(aDesactivar!.idCurso);
                    await recargar();
                    setAviso({ tipo: 'success', texto: `Curso "${aDesactivar!.titulo}" desactivado.` });
                }}
            />

            <Snackbar
                open={aviso !== null}
                autoHideDuration={3500}
                onClose={() => setAviso(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                {aviso ? <Alert severity={aviso.tipo} variant="filled" onClose={() => setAviso(null)}>{aviso.texto}</Alert> : undefined}
            </Snackbar>
        </>
    );
};

export default Cursos;
