import type { IArchivo } from "../../../shared/interfaces/archivo";

export type TipoIngresoProgramacion =
  | "Recepción de Mineral"
  | "Despacho de Mineral"
  | "Otros Servicios";

export const TIPO_INGRESO_OPTIONS: Array<{
  value: TipoIngresoProgramacion;
  label: string;
}> = [
  { value: "Recepción de Mineral", label: "Recepción de Mineral" },
  { value: "Despacho de Mineral", label: "Despacho de Mineral" },
  { value: "Otros Servicios", label: "Otros Servicios" },
];

export interface GuiaProgramacionPayload {
  id?: number | null;
  momento?: "Entrada" | "Salida";
  id_proveedor?: number | null;
  id_proveedor_emisor?: number | null;
  id_cliente?: number | null;
  id_cliente_emisor?: number | null;
  id_punto_origen?: number | null;
  id_punto_destino?: number | null;
  id_concesion?: number | null;
  peso_guia_remision?: number | string | null;
  fecha_emision?: string | null;
  fecha_inicio_traslado?: string | null;
  guia_remitente: string;
  guia_transportista: string;
  guia_remitente_archivo: IArchivo | null;
  guia_transportista_archivo: IArchivo | null;
}

export interface GuiaProgramacionInput extends GuiaProgramacionPayload {
  guia_remitente_file: File | null;
  guia_transportista_file: File | null;
}

export type GuiaProgramacionArchivos = Partial<
  Record<
    number,
    {
      guia_remitente?: File;
      guia_transportista?: File;
    }
  >
>;

export interface CrearProgramacionRequest {
  id_empresa_transporte: number;
  id_vehiculo?: number;
  id_tipo_vehiculo?: number;
  id_conductor?: number;
  id_sucursal?: number;
  fecha_estimada_llegada?: string;
  id_vehiculo_carreta?: number | null;
  observacion?: string;
  tipo_ingreso?: TipoIngresoProgramacion | string | null;
  id_despacho?: number | null;
  proveedores: number[];
  clientes: number[];
  guias: GuiaProgramacionPayload[];
  guias_archivos: GuiaProgramacionArchivos;
}

export interface ProgramacionFilters {
  estado_confirmacion?: "todos" | "pendientes" | "confirmadas";
  solo_pendientes?: boolean;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
}
