import { use, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { ICategoriaCurso, ICategoriaCursoBody } from '../interface/ICurso.interface';
import { categoriaCursoApi, desactivar } from '../api/CursoApi';
import {
    contarErrores, mensajeError, opcional, siguienteOrden, slugify, SLUG_REGEX, statusError, type ErroresCampo,
} from '../utils/cursoUtils';
import { CampoTexto, ConfirmarDialog, FilaSwitch, MenuAcciones } from '../../../shared/ui/ui';
import { CeldaAcciones, DialogoFormulario, ListadoMaestro } from '../../../shared/ui/maestro';
import { tokens } from '../../../shared/theme/theme';

interface Props {
    getCategorias: Promise<ICategoriaCurso[]>;
}

type CampoCategoria = 'nombre' | 'slug' | 'orden';
const VACIO: ICategoriaCursoBody = { nombre: '', slug: '', descripcion: '', iconoUrl: '', orden: 1, activo: true };

interface FormState {
    id        : string | null;
    datos     : ICategoriaCursoBody;
    slugTocado: boolean;
}

const CategoriasCurso = ({ getCategorias }: Props) => {
    const [categorias, setCategorias] = useState<ICategoriaCurso[]>(use(getCategorias));
    const [form, setForm] = useState<FormState | null>(null);
    const [aDesactivar, setADesactivar] = useState<ICategoriaCurso | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState<ErroresCampo<CampoCategoria>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [errorLista, setErrorLista] = useState<string | null>(null);

    const recargar = async () => setCategorias(await categoriaCursoApi.listar());

    const abrir = (f: FormState) => { setErrores({}); setErrorGeneral(null); setForm(f); };

    const abrirEditar = async (c: ICategoriaCurso) => {
        setErrorLista(null);
        try {
            abrir({ id: c.idCategoria, datos: await categoriaCursoApi.obtener(c.idCategoria), slugTocado: true });
        } catch (e) {
            setErrorLista(mensajeError(e, 'No se pudo abrir la categoría. Inténtalo nuevamente.'));
        }
    };

    const set = <K extends keyof ICategoriaCursoBody>(k: K, v: ICategoriaCursoBody[K]) => {
        setForm((f) => (f ? { ...f, datos: { ...f.datos, [k]: v } } : f));
        setErrores((e) => ({ ...e, [k]: undefined }));
    };

    const onNombre = (v: string) => {
        setForm((f) => (f ? { ...f, datos: { ...f.datos, nombre: v, slug: f.slugTocado ? f.datos.slug : slugify(v) } } : f));
        setErrores((e) => ({ ...e, nombre: undefined }));
    };

    const guardar = async (ev: FormEvent) => {
        ev.preventDefault();
        if (!form) return;
        const d = form.datos;
        const body: ICategoriaCursoBody = {
            nombre     : d.nombre.trim(),
            slug       : d.slug.trim().toLowerCase(),
            descripcion: opcional(d.descripcion),
            iconoUrl   : opcional(d.iconoUrl),
            orden      : Number(d.orden),
            activo     : d.activo,
        };
        const e: ErroresCampo<CampoCategoria> = {};
        if (!body.nombre) e.nombre = 'Escribe el nombre de la categoría.';
        if (!body.slug) e.slug = 'Escribe la dirección web.';
        else if (!SLUG_REGEX.test(body.slug)) e.slug = 'Usa solo minúsculas, números y guiones simples (sin tildes ni espacios).';
        if (!Number.isInteger(body.orden) || body.orden < 1) e.orden = 'Usa un número entero desde 1.';
        setErrores(e);
        setErrorGeneral(null);
        if (contarErrores(e)) return;

        setGuardando(true);
        try {
            if (form.id) await categoriaCursoApi.actualizar(form.id, body);
            else await categoriaCursoApi.registrar(body);
            await recargar();
            setForm(null);
        } catch (err) {
            const msg = mensajeError(err, 'No se pudo guardar la categoría. Inténtalo nuevamente.');
            const st = statusError(err);
            if ((st === 409 || st === 400) && msg.toLowerCase().includes('slug')) setErrores({ slug: msg });
            else if (st === 409) setErrores({ nombre: msg });
            else setErrorGeneral(msg);
        } finally {
            setGuardando(false);
        }
    };

    return (
        <>
            <ListadoMaestro
                ruta={['Maestros', 'Categorías']}
                titulo="Categorías"
                subtitulo="Agrupa los cursos por tema para que los alumnos los encuentren fácilmente."
                textoNuevo="Nueva categoría"
                onNuevo={() => abrir({ id: null, datos: { ...VACIO, orden: siguienteOrden(categorias) }, slugTocado: false })}
                encabezados={['Posición', 'Categoría', 'Descripción', '']}
                total={categorias.length}
                nombrePlural="categorías"
                vacio={{ titulo: 'Aún no hay categorías', texto: 'Crea la primera con el botón “Nueva categoría”.' }}
                error={errorLista && <Alert severity="error" onClose={() => setErrorLista(null)}>{errorLista}</Alert>}
                minWidth={760}
            >
                {categorias.map((c) => (
                    <TableRow key={c.idCategoria} hover>
                        <TableCell sx={{ width: 100, color: tokens.text3, fontWeight: 600 }}>{c.orden}</TableCell>
                        <TableCell>
                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                <Avatar src={c.iconoUrl ?? undefined} variant="rounded"
                                    sx={{ width: 32, height: 32, fontSize: 14, bgcolor: tokens.accentSoft, color: tokens.accentHover }}>
                                    {c.nombre.charAt(0)}
                                </Avatar>
                                <Box>
                                    <Typography variant="body2" fontWeight={500}>{c.nombre}</Typography>
                                    <Typography variant="caption" component="div">{c.slug}</Typography>
                                </Box>
                            </Box>
                        </TableCell>
                        <TableCell sx={{ color: tokens.text2, maxWidth: 420 }}>{c.descripcion || '—'}</TableCell>
                        <CeldaAcciones>
                            <Button onClick={() => abrirEditar(c)}>Editar</Button>
                            <MenuAcciones acciones={[{ label: 'Desactivar categoría', onClick: () => setADesactivar(c), peligro: true }]} />
                        </CeldaAcciones>
                    </TableRow>
                ))}
            </ListadoMaestro>

            <DialogoFormulario
                abierto={form !== null}
                titulo={form?.id ? 'Editar categoría' : 'Nueva categoría'}
                onCerrar={() => setForm(null)}
                onSubmit={guardar}
                guardando={guardando}
                textoGuardar={form?.id ? 'Guardar cambios' : 'Crear categoría'}
                errorGeneral={errorGeneral}
            >
                {form && (
                    <>
                        <CampoTexto label="Nombre" value={form.datos.nombre} onChange={(e) => onNombre(e.target.value)}
                            placeholder="Ej. Desarrollo web" error={errores.nombre} slotProps={{ htmlInput: { maxLength: 100 } }} autoFocus />
                        <CampoTexto label="Dirección web (slug)" value={form.datos.slug} error={errores.slug}
                            onChange={(e) => { setForm({ ...form, slugTocado: true, datos: { ...form.datos, slug: e.target.value.toLowerCase() } }); setErrores({ ...errores, slug: undefined }); }}
                            slotProps={{ htmlInput: { maxLength: 120 } }}
                            ayuda="Se completa solo a partir del nombre. Usa minúsculas, números y guiones." />
                        <CampoTexto label="Descripción" opcional value={form.datos.descripcion ?? ''} onChange={(e) => set('descripcion', e.target.value)}
                            multiline minRows={3} slotProps={{ htmlInput: { maxLength: 500 } }}
                            ayuda={`${(form.datos.descripcion ?? '').length}/500 caracteres`} />
                        <CampoTexto label="Ícono" opcional type="url" value={form.datos.iconoUrl ?? ''} onChange={(e) => set('iconoUrl', e.target.value)}
                            placeholder="https://…/icono.png" slotProps={{ htmlInput: { maxLength: 500 } }} ayuda="Pega la URL de la imagen" />
                        <CampoTexto label="Posición" type="number" value={form.datos.orden} onChange={(e) => set('orden', Number(e.target.value))}
                            error={errores.orden} slotProps={{ htmlInput: { min: 1 } }} campoSx={{ maxWidth: 140 }} />
                        <FilaSwitch titulo="Categoría activa" ayuda="Si la desactivas, ya no se podrá elegir en los cursos."
                            checked={form.datos.activo} onChange={(v) => set('activo', v)} />
                    </>
                )}
            </DialogoFormulario>

            <ConfirmarDialog
                abierto={aDesactivar !== null}
                titulo={`¿Desactivar “${aDesactivar?.nombre ?? ''}”?`}
                mensaje="Ya no se podrá elegir en los cursos. Los cursos que la usan la mostrarán como inactiva."
                onCerrar={() => setADesactivar(null)}
                onConfirmar={async () => {
                    await desactivar(categoriaCursoApi, aDesactivar!.idCategoria);
                    await recargar();
                }}
            />
        </>
    );
};

export default CategoriasCurso;
