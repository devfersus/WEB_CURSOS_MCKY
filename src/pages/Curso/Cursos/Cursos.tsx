import { use, useState } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import type { ICurso, ICursosData } from '../interface/ICurso.interface';
import { desactivarCurso, getCursosData } from '../api/curso.actions';
import { mensajeError } from '../utils/cursoUtils';
import { ConfirmarDialog } from '../../../shared/ui/ui';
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

    const irAListado = async () => {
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
                    onListado={irAListado}
                    onSecciones={(id) => setVista({ tipo: 'secciones', id })}
                />
            )}

            {vista.tipo === 'secciones' && (
                <CursoSecciones
                    key={vista.id}
                    idCurso={vista.id}
                    categorias={data.categorias}
                    niveles={data.niveles}
                    instructores={data.instructores}
                    onListado={irAListado}
                    onDatos={() => setVista({ tipo: 'form', id: vista.id })}
                />
            )}

            <ConfirmarDialog
                abierto={aDesactivar !== null}
                titulo={`¿Desactivar “${aDesactivar?.titulo ?? ''}”?`}
                mensaje="Dejará de aparecer en el listado y para los alumnos. Puedes reactivarlo más adelante desde su ficha."
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    const titulo = aDesactivar!.titulo;
                    await desactivarCurso(aDesactivar!.idCurso);
                    await recargar();
                    setAviso({ tipo: 'success', texto: `“${titulo}” se desactivó.` });
                }}
            />

            <Snackbar open={aviso !== null} autoHideDuration={3500} onClose={() => setAviso(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                {aviso ? <Alert severity={aviso.tipo} onClose={() => setAviso(null)}>{aviso.texto}</Alert> : undefined}
            </Snackbar>
        </>
    );
};

export default Cursos;
