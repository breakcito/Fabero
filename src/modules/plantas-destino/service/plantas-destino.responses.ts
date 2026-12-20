import type { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import type { TipoPuntoGuia } from "../../../shared/enums/_generic/tipo-punto-guia";
import type { CuentaBancariaItem } from "../../../shared/interfaces/cuenta-bancaria";

export interface PlantaDestinoResponse {
  id: number;
  ruc: string;
  razon_social: string;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
  para_venta_mineral: boolean;
  cantidad_cuentas: number;
  cantidad_puntos_llegada: number;
  estado: EstadoBase;
}

export interface RES_PuntoLlegadaCliente {
  id: number;
  id_cliente: number;
  id_departamento: number;
  departamento: string | null;
  id_provincia: number;
  provincia: string | null;
  id_distrito: number;
  distrito: string | null;
  tipo: TipoPuntoGuia;
  direccion: string;
  estado: EstadoBase;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface CuentaBancariaPlantaResponse extends CuentaBancariaItem {}
