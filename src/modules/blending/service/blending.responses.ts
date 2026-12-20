import type { IArchivo } from "../../../shared/interfaces/archivo";

export interface ItemDisponibleResponse {
  id_lote_mineral: number | null;
  id_reblending: number | null;
  tipo_origen: "lote" | "blending";
  codigo: string;
  correlativo_origen: string;
  id_empresa?: number | null;
  empresa_nombre?: string | null;
  id_proveedor: number | null;
  proveedor_nombre: string;
  tmh_disponible: number;
  tms_disponible: number;
  ley_humedad: number;
  ley_oro: number;
  ley_plata: number;
  ley_recuperacion: number;
}

export interface BlendingDetalleResponse {
  id: number;
  id_blending: number;
  id_lote_mineral: number | null;
  id_reblending: number | null;
  peso_actual: number;
  peso_tomado: number;
  numero_particion: number | null;
  tms_tomado: number;
  created_at: string;
  codigo: string;
  correlativo_origen: string;
  proveedor_nombre: string;
  ley_humedad: number;
  ley_oro: number;
  ley_plata: number;
  ley_recuperacion: number;
}

/**
 * Estructura nativa que devuelve el backend en `BlendingResponse.log_cambios`.
 * Compatible con `RES_CambiosLog` vía el mapper en `modal-historial-blending.tsx`.
 */
export interface BlendingLogCambioItem {
  fecha_hora?: string;
  update_at?: string;
  id_empleado?: number;
  accion?: string;
  motivo?: string | null;
  cambios?: Array<{
    campo_bd: string | null;
    campo: string | null;
    valor_anterior: unknown;
    valor_nuevo: unknown;
  }>;
  detalles?: Record<string, unknown>;
  cambios_metadata?: Record<string, unknown>;
  adiciones_peso_kg?: number;
  nuevos_valores?: string[];
}

export interface BlendingResponse {
  id: number;
  id_empleado_registro: number;
  id_empleado_confirma: number | null;
  id_empresa: number | null;
  empleado_registro_nombre?: string;
  empleado_confirma_nombre?: string | null;
  correlativo: string;
  numero_correlativo: string | number;
  fecha_hora_blending: string;
  fecha_hora_confirmacion: string | null;
  esta_confirmado: boolean;
  usado_en_despacho: boolean;
  evidencias: IArchivo[];
  observacion: string | null;
  notas: string | null;
  peso_neto: number;
  peso_actual: number;
  ley_oro: number;
  ley_plata: number;
  ley_humedad: number;
  ley_recuperacion: number;
  log_cambios: BlendingLogCambioItem[];
  created_at: string;
  detalles: BlendingDetalleResponse[];
}
