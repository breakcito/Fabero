import type { NivelAcceso } from "../../../shared/enums/_generic/nivel-acceso";
import type { TipoCuenta } from "./cuentas.responses";

export interface REQ_Acceso {
  tipo: "menu" | "submenu" | "modulo";
  id: number;
  nivel_acceso: NivelAcceso;
}

export interface REQ_CrearCuenta {
  id_rol?: number;
  tipo: TipoCuenta;
  id_empleado?: number | null;
  id_cliente?: number | null;
  codigo?: string | null;
  username: string;
  password: string;
  sucursales?: number[];
  permisos?: string[];
  accesos?: REQ_Acceso[];
}

export interface REQ_ActualizarCuenta {
  id_rol?: number;
  id_cliente?: number | null;
  codigo?: string | null;
  username: string;
  password?: string;
  estado?: string;
  sucursales?: number[];
  permisos?: string[];
  accesos?: REQ_Acceso[];
}
