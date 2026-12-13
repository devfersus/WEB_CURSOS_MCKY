export interface ILoginCredentials {
  email      : string;
  contraseña : string;
}

export interface ILoginResponse {
  token     : string;
  permisoId : string | null;
}
