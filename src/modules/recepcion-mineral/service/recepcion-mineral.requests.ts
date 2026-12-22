import type { IArchivo } from "../../../shared/interfaces/archivo";

export interface DTO_CrearLote {
  id_empresa: number;
  particionar?: boolean;
  /**
   * Correlativo a usar. Si difiere del que se generaría automáticamente, el
   * lote queda con código temporal (`con_codigo_temporal`).
   */
  correlativo?: string;
  numero_correlativo?: number;
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  observaciones?: string | null;
}

export interface DTO_ActualizarInformacionLote {
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  observaciones?: string | null;
}

export interface DTO_AsignacionLoteCambioTipo {
  id_lote_mineral: number;
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
}

export interface DTO_ActualizarTipoIngreso {
  tipo_ingreso: "Recepción de Mineral" | "Despacho de Mineral" | "Otros Servicios";
  id_despacho?: number | null;
  asignaciones_lotes?: DTO_AsignacionLoteCambioTipo[];
}

export interface DTO_AgregarCargaDespacho {
  id_despacho_detalle: number;
  peso_tomado?: number | null;
  peso_tara?: number | null;
  observaciones?: string | null;
}

export interface DTO_PesoTaraDespacho {
  peso_tara: number;
  observaciones?: string | null;
}

export interface DTO_PesoBrutoDespacho {
  peso_bruto: number;
  observaciones?: string | null;
}

export interface DTO_PesoInicial {
  id_proveedor_minero: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto: string;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  peso_inicial: number;
  observaciones?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  evidencias?: File[];
}

export interface DTO_PesoFinal {
  peso_final: number;
  observaciones?: string | null;
  evidencias?: File[];
  evidencias_existentes?: IArchivo[];
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  peso_inicial?: number;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  id_vehiculo?: number | null;
  id_empresa_transporte?: number | null;
  id_tipo_vehiculo?: number | null;
  id_conductor?: number | null;
  motivo?: string;
}

// ─── Particiones desde Balanza ──────────────────────────────────────────────

export interface DTO_CrearParticion {
  id_recepcion_unidad: number;
}

export interface DTO_UpdateCamposNoPeso {
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  observaciones?: string | null;
}

export interface DTO_PesoInicialParticion {
  peso_inicial: number;
  observaciones?: string | null;
  observacion_peso_inicial?: string | null;
  evidencias?: File[];
  evidencias_existentes?: IArchivo[];
  // Campos no-peso: cuando se pesan PARTICIONES, el backend los persiste
  // también en `lote_mineral` para que las demás particiones del mismo lote
  // los hereden vía JOIN (cascada). Todos opcionales.
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
}

export interface DTO_PesoFinalParticion {
  peso_final: number;
  observaciones?: string | null;
  observacion_peso_final?: string | null;
  evidencias?: File[];
  evidencias_existentes?: IArchivo[];
  // Ver DTO_PesoInicialParticion: cascada al lote padre para autocompletar
  // las demás particiones.
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
}

/**
 * Edición de una partición desde el Resumen de Balanza.
 * Los campos no-peso se persisten en el LOTE PADRE (cascada) y los pesos en
 * la propia partición. Las fechas de pesaje no se modifican.
 */
export interface DTO_ActualizarParticion {
  peso_inicial?: number | null;
  peso_final?: number | null;
  evidencias?: File[];
  evidencias_existentes?: IArchivo[];
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string | null;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  motivo?: string;
}
