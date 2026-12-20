import type { EstadoBase } from "../../shared/enums/_generic/estado-base";

export interface RES_Cliente {
  id: number;
  id_cliente: number;
  ruc: string;
  razon_social: string;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
  para_venta_mineral: boolean;
  estado: EstadoBase | string;
}

export interface ClientesAuxFilters {
  id_cliente?: number;
  estado?: EstadoBase;
  para_venta_mineral?: boolean;
  busqueda?: string;
  con_cuentas?: boolean;
  con_puntos_llegada?: boolean;
}
