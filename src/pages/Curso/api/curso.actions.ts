import { getUsuarioAll } from '../../Seguridad/Usuario/api/getUsuarios.action';
import type { ICursosData, IDetallesCompraData, IInstructor } from '../interface/ICurso.interface';
import { categoriaCursoApi, cursoApi, detalleCompraApi, instructorApi, nivelCursoApi } from './CursoApi';

export const getNivelesCursoAll = () => nivelCursoApi.listar();
export const getCategoriasCursoAll = () => categoriaCursoApi.listar();

/** Listado de cursos + los tres combos (para cruzar nombres en la tabla y llenar selects). */
export const getCursosData = async (): Promise<ICursosData> => {
    const [cursos, categorias, niveles, instructores] = await Promise.all([
        cursoApi.listar(),
        categoriaCursoApi.combo(),
        nivelCursoApi.combo(),
        instructorApi.combo(),
    ]);
    return { cursos, categorias, niveles, instructores };
};

/** PUT con activo=false; fechaPublicacion es de solo lectura y no se envía. */
export const desactivarCurso = async (idCurso: string) => {
    const { fechaPublicacion, ...body } = await cursoApi.obtener(idCurso);
    void fechaPublicacion;
    await cursoApi.actualizar(idCurso, { ...body, activo: false });
};

export interface IUsuarioOpcion {
    id    : string;
    nombre: string;
    activo: boolean;
}

export interface IInstructoresData {
    instructores: IInstructor[];
    usuarios    : IUsuarioOpcion[];
}

/** `/listar` de instructores solo trae idUsuario: el nombre se cruza con los usuarios de SEGURIDAD. */
export const getInstructoresData = async (): Promise<IInstructoresData> => {
    const [instructores, usuarios] = await Promise.all([
        instructorApi.listar(),
        getUsuarioAll().catch(() => []),
    ]);
    return {
        instructores,
        usuarios: usuarios.map((u) => ({
            id    : u.id,
            nombre: `${u.nombre} ${u.apellidoPaterno} ${u.apellidoMaterno ?? ''}`.trim(),
            activo: u.activo,
        })),
    };
};

/** El backend no garantiza orden: primero las suscripciones que inician más tarde, sin fecha al final. */
export const getDetallesCompraData = async (): Promise<IDetallesCompraData> => {
    const [detalles, usuarios, cursos] = await Promise.all([
        detalleCompraApi.listar(),
        detalleCompraApi.comboUsuarios(),
        detalleCompraApi.comboCursos(),
    ]);
    detalles.sort((a, b) =>
        (b.inicioFechaSub ?? '').localeCompare(a.inicioFechaSub ?? '') ||
        a.idCursoDetalleCompra.localeCompare(b.idCursoDetalleCompra));
    return { detalles, usuarios, cursos };
};

/** PUT reemplaza todo el registro: se lee completo y solo se cambia `activo`. */
export const cambiarActivoDetalleCompra = async (id: string, activo: boolean) => {
    const detalle = await detalleCompraApi.obtener(id);
    await detalleCompraApi.actualizar(id, { ...detalle, activo });
};
