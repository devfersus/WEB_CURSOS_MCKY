import { use, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { INivelCurso, INivelCursoBody } from '../interface/ICurso.interface';
import { desactivar, nivelCursoApi } from '../api/CursoApi';
import { contarErrores, mensajeError, siguienteOrden, statusError, type ErroresCampo } from '../utils/cursoUtils';
import { CampoTexto, ConfirmarDialog, FilaSwitch, MenuAcciones } from '../../../shared/ui/ui';
import { CeldaAcciones, DialogoFormulario, ListadoMaestro } from '../../../shared/ui/maestro';
import { tokens } from '../../../shared/theme/theme';

interface Props {
    getNiveles: Promise<INivelCurso[]>;
}

type CampoNivel = 'codigo' | 'descripcion' | 'orden';
const VACIO: INivelCursoBody = { codigo: '', descripcion: '', orden: 1, activo: true };

const NivelesCurso = ({ getNiveles }: Props) => {
    const [niveles, setNiveles] = useState<INivelCurso[]>(use(getNiveles));
    const [form, setForm] = useState<{ id: string | null; datos: INivelCursoBody } | null>(null);
    const [aDesactivar, setADesactivar] = useState<INivelCurso | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState<ErroresCampo<CampoNivel>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [errorLista, setErrorLista] = useState<string | null>(null);

    const recargar = async () => setNiveles(await nivelCursoApi.listar());

    const abrir = (id: string | null, datos: INivelCursoBody) => { setErrores({}); setErrorGeneral(null); setForm({ id, datos }); };

    const abrirEditar = async (n: INivelCurso) => {
        setErrorLista(null);
        try {
            abrir(n.idNivelCurso, await nivelCursoApi.obtener(n.idNivelCurso));
        } catch (e) {
            setErrorLista(mensajeError(e, 'No se pudo abrir el nivel. Inténtalo nuevamente.'));
        }
    };

    const set = <K extends keyof INivelCursoBody>(k: K, v: INivelCursoBody[K]) => {
        setForm((f) => (f ? { ...f, datos: { ...f.datos, [k]: v } } : f));
        setErrores((e) => ({ ...e, [k]: undefined }));
    };

    const guardar = async (ev: FormEvent) => {
        ev.preventDefault();
        if (!form) return;
        const d = form.datos;
        const body: INivelCursoBody = { ...d, codigo: d.codigo.trim(), descripcion: d.descripcion.trim(), orden: Number(d.orden) };
        const e: ErroresCampo<CampoNivel> = {};
        if (!body.codigo) e.codigo = 'Escribe un código.';
        if (!body.descripcion) e.descripcion = 'Escribe el nombre del nivel.';
        if (!Number.isInteger(body.orden) || body.orden < 1) e.orden = 'Usa un número entero desde 1.';
        setErrores(e);
        setErrorGeneral(null);
        if (contarErrores(e)) return;

        setGuardando(true);
        try {
            if (form.id) await nivelCursoApi.actualizar(form.id, body);
            else await nivelCursoApi.registrar(body);
            await recargar();
            setForm(null);
        } catch (err) {
            const msg = mensajeError(err, 'No se pudo guardar el nivel. Inténtalo nuevamente.');
            const low = msg.toLowerCase();
            if (statusError(err) === 409 && low.includes('código')) setErrores({ codigo: msg });
            else if (statusError(err) === 409) setErrores({ descripcion: msg });
            else setErrorGeneral(msg);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <>
            <ListadoMaestro
                ruta={['Maestros', 'Niveles de curso']}
                titulo="Niveles de curso"
                subtitulo="Define los niveles de dificultad que se asignan a cada curso."
                textoNuevo="Nuevo nivel"
                onNuevo={() => abrir(null, { ...VACIO, orden: siguienteOrden(niveles) })}
                encabezados={['Posición', 'Código', 'Nombre', '']}
                total={niveles.length}
                nombrePlural="niveles"
                vacio={{ titulo: 'Aún no hay niveles', texto: 'Crea el primero con el botón “Nuevo nivel”.' }}
                error={errorLista && <Alert severity="error" onClose={() => setErrorLista(null)}>{errorLista}</Alert>}
            >
                {niveles.map((n) => (
                    <TableRow key={n.idNivelCurso} hover>
                        <TableCell sx={{ width: 100, color: tokens.text3, fontWeight: 600 }}>{n.orden}</TableCell>
                        <TableCell sx={{ color: tokens.textMuted }}>{n.codigo}</TableCell>
                        <TableCell><Typography variant="body2" fontWeight={500}>{n.descripcion}</Typography></TableCell>
                        <CeldaAcciones>
                            <Button onClick={() => abrirEditar(n)}>Editar</Button>
                            <MenuAcciones acciones={[{ label: 'Desactivar nivel', onClick: () => setADesactivar(n), peligro: true }]} />
                        </CeldaAcciones>
                    </TableRow>
                ))}
            </ListadoMaestro>

            <DialogoFormulario
                abierto={form !== null}
                titulo={form?.id ? 'Editar nivel' : 'Nuevo nivel'}
                onCerrar={() => setForm(null)}
                onSubmit={guardar}
                guardando={guardando}
                textoGuardar={form?.id ? 'Guardar cambios' : 'Crear nivel'}
                errorGeneral={errorGeneral}
                maxWidth="xs"
            >
                {form && (
                    <>
                        <CampoTexto label="Nombre" value={form.datos.descripcion} onChange={(e) => set('descripcion', e.target.value)}
                            placeholder="Ej. Básico" error={errores.descripcion} slotProps={{ htmlInput: { maxLength: 100 } }} autoFocus />
                        <CampoTexto label="Código" value={form.datos.codigo} onChange={(e) => set('codigo', e.target.value)}
                            placeholder="Ej. BAS" error={errores.codigo} slotProps={{ htmlInput: { maxLength: 20 } }}
                            ayuda="Abreviatura única, hasta 20 caracteres." />
                        <CampoTexto label="Posición" type="number" value={form.datos.orden} onChange={(e) => set('orden', Number(e.target.value))}
                            error={errores.orden} slotProps={{ htmlInput: { min: 1 } }} campoSx={{ maxWidth: 140 }}
                            ayuda="Orden en que aparece en las listas." />
                        <FilaSwitch titulo="Nivel activo" ayuda="Si lo desactivas, ya no se podrá elegir en los cursos."
                            checked={form.datos.activo} onChange={(v) => set('activo', v)} />
                    </>
                )}
            </DialogoFormulario>

            <ConfirmarDialog
                abierto={aDesactivar !== null}
                titulo={`¿Desactivar “${aDesactivar?.descripcion ?? ''}”?`}
                mensaje="Ya no se podrá elegir en los cursos. Los cursos que lo usan lo mostrarán como inactivo."
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await desactivar(nivelCursoApi, aDesactivar!.idNivelCurso);
                    await recargar();
                }}
            />
        </>
    );
};

export default NivelesCurso;
