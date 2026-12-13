export interface IUsuario {
    id                  : string;
    codigo              : string | null;
    dni                 : string;
    nombre              : string;
    apellidoPaterno     : string;
    apellidoMaterno     : string;
    email               : string;
    activo              : boolean;
    permisoId           : string | null;
    permisoDescripcion  : string | null;
    fechaCreacion       : string;
    fechaModificacion   : string | null;
}
