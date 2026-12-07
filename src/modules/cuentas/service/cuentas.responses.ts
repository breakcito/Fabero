import type { CuentaBancariaItem } from "../../../shared/interfaces/cuenta-bancaria";
import type { NivelAcceso } from "../../../shared/enums/_generic/nivel-acceso";

export type TipoCuenta = "Interno" | "Cliente";

export interface RES_Cuenta {
  id_usuario: number;
  username: string;
  estado: string;
  /** `Interno` = trabajador de la planta · `Cliente` = planta destino. */
  tipo: TipoCuenta;
  /** Identificador del trabajador (solo cuentas Internas). */
  codigo: string | null;
  id_rol: number;
  id_empleado: number | null;
  /** Planta destino de la cuenta (solo cuentas Cliente). */
  id_cliente: number | null;
  nombre_cliente: string | null;
  ruc_cliente: string | null;
  nombre_rol: string;
  nombre_empleado: string | null;
  apellido_empleado: string | null;
  id_empresa_pertenece: number | null;
  path_foto: string | null;
  empresa_pertenece: string | null;
  sucursales: number[];
  /** Lista de códigos de permiso concedidos. */
  permisos: string[];
  /** Clave en claro (solo cuentas Cliente). */
  password_plano: string | null;
}

export interface RES_RolDisponible {
  id: number;
  nombre: string;
}

/** Nivel de acceso de un usuario en una vista del árbol. */
export interface RES_AccesoUsuario {
  tipo: "menu" | "submenu" | "modulo";
  id: number;
  nivel_acceso: NivelAcceso;
}

/** Nivel de acceso por nodo del árbol: 'modulo:9' => 'Visor'. */
export type MapaAccesos = Record<string, NivelAcceso>;

export type CuentaBancariaResponse = CuentaBancariaItem;
