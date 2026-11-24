import { getUsuarioAll } from '../../Seguridad/Usuario/api/getUsuarios.action';
import type { IInstructor, ICursosData } from '../interface/ICurso.interface';
import { categoriaCursoApi, cursoApi, instructorApi, nivelCursoApi } from './CursoApi';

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
