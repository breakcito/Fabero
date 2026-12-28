import type { RES_CambiosLog } from "../../../service/responses/_generic/cambios-log";
import type { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import type { IDocumentoProgramacion } from "../../../shared/interfaces/documentos-programacion";
import type { DistribucionDetalleItem } from "../../programacion-despachos/service/programacion-despachos.responses";
import type { IArchivo } from "../../../shared/interfaces/archivo";
import type {
  IGuiaRecepcion,
  IProveedorRecepcion,
} from "../../../shared/interfaces/guia-recepcion";

export interface IEvidenciasPesaje {
  peso_inicial: IArchivo | null;
  peso_final: IArchivo | null;
}

export interface IClienteRecepcion {
  id_cliente: number;
  razon_social: string;
  ruc: string | null;
}

export interface RES_DespachoDisponibleDetalle {
  id: number;
  id_despacho: number;
  id_lote_mineral: number | null;
  id_blending: number | null;
  tipo_item: "LOTE" | "BLENDING";
  codigo_preliminar: string | null;
  peso_aproximado: number;
  peso_actual: number;
  peso_cargado: number;
  peso_asignado: number;
  peso_pendiente: number;
  cantidad_cargas: number;
  lote_correlativo: string | null;
  lote_ley_humedad: number | null;
  blending_correlativo: string | null;
  blending_ley_humedad: number | null;
  proveedor_razon_social: string | null;
}

export interface RES_DespachoDisponible {
  id: number;
  id_empresa: number | null;
  id_cliente: number | null;
  cliente_razon_social: string | null;
  cliente_ruc: string | null;
  id_punto_destino: number | null;
  punto_destino_direccion: string | null;
  correlativo: string;
  numero_correlativo: number;
  esta_finalizado: boolean;
  es_anulado: boolean;
  created_at: string | null;
  detalles: RES_DespachoDisponibleDetalle[];
}

export interface RES_DistribucionDetalleBalanza extends DistribucionDetalleItem {
  id_recepcion_unidad?: number;
  id_despacho?: number | null;
  despacho_detalle_peso_tomado?: number | null;
  despacho_detalle_peso_actual?: number | null;
  codigo_preliminar?: string | null;
}

export interface RES_LoteMineral {
  id: number;
  id_recepcion_unidad: number | null;
  id_empresa?: number | null;
  empresa_nombre?: string;
  id_proveedor_minero: number | null;
  proveedor_nombre?: string;
  proveedor_telefono?: string;
  id_cliente?: number | null;
  cliente_nombre?: string | null;
  /**
   * Proveedor de la UNIDAD a la que pertenece el lote (modelo nuevo): el
   * proveedor principal de `proveedor_recepcion`, o el proveedor de la carga
   * del propio lote si la unidad no tiene proveedores registrados.
   */
  id_proveedor_minero_recepcion: number | null;
  proveedor_nombre_recepcion?: string;
  /**
   * Proveedores de la CARGA que trajo la unidad (`proveedor_recepcion`).
   * En el pesaje se sugieren PRIMERO; el resto del catálogo sigue disponible.
   */
  proveedores_recepcion?: IProveedorRecepcion[];
  id_empleado_registro: number;
  empleado_registro_nombre?: string;
  id_punto_origen: number | null;
  punto_origen_direccion?: string | null;
  correlativo: string;
  numero_correlativo: number | null;
  numero_contacto: string | null;
  tipo_producto: string | null;
  tipo_mineral: string | null;
  fecha_muestreo?: string | null;
  esta_validado?: boolean;
  fecha_hora_validacion?: string | null;
  esta_valorizado?: boolean;
  estado?: EstadoBase | string;
  log_cambios?: RES_CambiosLog[] | null;
  evidencias: IEvidenciasPesaje | IArchivo[] | null;
  peso_inicial: number | null;
  fecha_hora_peso_inicial: string | null;
  observaciones?: string | null;
  observacion_peso_inicial: string | null;
  peso_final: number | null;
  fecha_hora_peso_final: string | null;
  observacion_peso_final: string | null;
  peso_neto: number | null;
  peso_actual: number | null;
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  id_empresa_transporte: number | null;
  empresa_transporte_razon_social: string | null;
  id_tipo_vehiculo: number | null;
  tipo_vehiculo_nombre: string | null;
  id_conductor: number | null;
  conductor_nombre_completo: string | null;
  conductor_dni: string | null;
  created_at: string;
  // Balanza-particion fields
  particionado_desde_balanza?: boolean;
  particion_finalizada?: boolean;
  id_empleado_fin_particion?: number | null;
  fecha_hora_fin_particion?: string | null;
  tiene_particiones?: boolean;
  primera_particion?: RES_ParticionBalanza | null;
}

/**
 * Partición creada desde Balanza Recepción.
 * El backend hidrata los campos heredados del lote padre (`id_proveedor_minero`,
 * `id_punto_origen`, `numero_contacto`, `tipo_producto`, `tipo_mineral`, `lote_correlativo`)
 * para que la UI los muestre sin un fetch extra.
 */
export interface RES_ParticionBalanza {
  id: number;
  id_lote_mineral: number;
  id_ticket_balanza: number | null;
  ticket_correlativo: string | null;
  id_recepcion_unidad: number | null;
  recepcion_estado_pesaje?: string | null;
  vehiculo_placa?: string | null;
  correlativo: string;
  particion: string;
  peso_inicial: number | null;
  fecha_hora_peso_inicial: string | null;
  peso_final: number | null;
  fecha_hora_peso_final: string | null;
  peso_neto: number | null;
  estado: EstadoBase | string;
  es_bloqueado: boolean;
  esta_validado: boolean;
  evidencias: IEvidenciasPesaje | IArchivo[] | null;
  // Campos heredados del lote padre (hidratados por backend)
  id_proveedor_minero?: number | null;
  proveedor_nombre?: string | null;
  id_cliente?: number | null;
  cliente_nombre?: string | null;
  id_punto_origen?: number | null;
  punto_origen_direccion?: string | null;
  numero_contacto?: string | null;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  lote_correlativo?: string | null;
  observaciones?: string | null;
}

/**
 * Unión discriminada para el grid unificado de "Lotes" en `card-proceso-balanza`.
 */
export type LoteOParticionEnUnidad =
  | { tipo: "LOTE"; lote: RES_LoteMineral }
  | { tipo: "PARTICION"; particion: RES_ParticionBalanza };

/**
 * Lote padre particionado desde Balanza con sus métricas de particiones activas,
 * para alimentar el header global de la pantalla de Balanza Recepción.
 */
export interface RES_LotePadreParticionado {
  id: number;
  correlativo: string;
  numero_correlativo: number | null;
  id_empresa: number | null;
  particionado_desde_balanza: number | boolean;
  particion_finalizada: number | boolean;
  id_empleado_fin_particion: number | null;
  fecha_hora_fin_particion: string | null;
  tipo_producto: string | null;
  tipo_mineral: string | null;
  tiene_particion: number | boolean;
  tipo_ingreso?: string | null;
  total_particiones: number;
  particiones_sin_peso_final: number;
}

export interface RecepcionMineralResponse {
  id: number;
  id_empleado_registro: number;
  empleado_registro_nombre: string;
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  id_vehiculo_carreta: number | null;
  vehiculo_carreta_placa: string | null;
  id_empresa_transporte: number | null;
  empresa_transporte_razon_social: string | null;
  id_tipo_vehiculo: number | null;
  tipo_vehiculo_nombre: string | null;
  id_conductor: number | null;
  conductor_nombre_completo: string | null;
  conductor_dni: string | null;
  tipo_ingreso: string | null;
  fecha_hora_ingreso: string;
  fecha_hora_salida: string | null;
  fecha_hora_inicio_pesaje: string | null;
  fecha_hora_final_pesaje: string | null;
  evidencias: IArchivo[] | null;
  observacion: string | null;
  estado: string;
  estado_salida: string | null;
  estado_pesaje: string | null;
  es_programacion: number;
  id_sucursal: number | null;
  id_despacho: number | null;
  despacho_correlativo?: string | null;
  despacho_cliente_nombre?: string | null;
  despacho_destino_direccion?: string | null;
  fecha_llegada_cliente?: string | null;
  estado_despacho?: string | null;
  lotes: RES_LoteMineral[];
  distribucion_detalles: RES_DistribucionDetalleBalanza[];
  documentos_programacion: IDocumentoProgramacion | null;
  guias: IGuiaRecepcion[];
  proveedores: IProveedorRecepcion[];
  clientes?: IClienteRecepcion[];
  proveedor_principal?: IProveedorRecepcion | null;
  guia_remitente: string | null;
  guia_transportista: string | null;
  id_ticket_recepcion_unidades: number | null;
  ticket_correlativo: string | null;
  log_cambios?: RES_CambiosLog[] | null;
  id_proveedor_minero: number | null;
  proveedor_nombre_recepcion_unidad?: string;
}
