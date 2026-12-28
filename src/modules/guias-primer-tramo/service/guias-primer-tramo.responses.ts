import type { MotivoTraslado } from "../../../shared/enums/_generic/motivo-traslado";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import type { TipoProducto } from "../../../shared/enums/_generic/tipo-producto";
import type { EstadoGuiaPrimerTramo } from "../../../shared/enums/_generic/estado-guia-primer-tramo";
import type {
  IGuiaRecepcion,
  IProveedorRecepcion,
} from "../../../shared/interfaces/guia-recepcion";

export interface RES_ConcesionPorProveedor {
  id_concesion: number;
  id_departamento: number | null;
  departamento: string | null;
  id_provincia: number | null;
  provincia: string | null;
  id_distrito: number | null;
  distrito: string | null;
  nombre: string;
  codigo_reinfo: string | null;
  estado: string | null;
  id_concesion_proveedor: number;
}

import type { RES_CambiosLog } from "../../../service/responses/_generic/cambios-log";

export type TipoItem = "LOTE" | "PARTICION";

export interface RES_LoteGuia {
  id: number;
  id_guia?: number;
  id_guia_primer_tramo: number;
  id_lote_mineral: number | null;
  id_particion_lote_mineral: number | null;
  tipo_item: TipoItem;
  correlativo: string | null;
  tipo_producto: TipoProducto | string | null;
  tipo_mineral: string | null;
  peso_inicial: number | null;
  peso_final: number | null;
  peso_neto: number | null;
  balanza_peso_inicial?: number | null;
  balanza_peso_final?: number | null;
  balanza_peso_neto?: number | null;
  id_ticket_balanza?: number | null;
  ticket_correlativo?: string | null;
  log_cambios?: RES_CambiosLog[] | null;
  created_at: string | null;
}

export interface RES_DocumentoGuia {
  url: string;
  path_relativo: string;
  nombre_original: string;
  extension: string;
}

export interface RES_GuiaDocumentos {
  guia_remitente: RES_DocumentoGuia | null;
  guia_transportista: RES_DocumentoGuia | null;
  nota_no_conformidad?: RES_DocumentoGuia | null;
}

export interface RES_GuiaPrimerTramo {
  id: number;
  id_sucursal: number;
  id_ticket_recepcion_unidades: number;
  codigo_ticket_ingreso: string;
  recepcion_tipo_ingreso?: string | null;
  sucursal_nombre?: string;
  momento?: "Entrada" | "Salida" | string;
  emisor?: "Empresa" | "Proveedor" | "Cliente" | string;
  id_punto_origen?: number | null;
  punto_origen_direccion?: string | null;
  id_punto_destino?: number | null;
  punto_destino_direccion?: string | null;
  id_empresa_emisora?: number | null;
  empresa_emisora_razon_social?: string | null;
  id_cliente_emisor?: number | null;
  cliente_razon_social?: string | null;
  cliente_documento?: string | null;
  cliente_correo?: string | null;
  id_proveedor_emisor?: number | null;
  id_proveedor: number;
  proveedor_razon_social?: string;
  proveedor_documento?: string | null;
  proveedor_correo?: string | null;
  id_concesion: number;
  concesion_nombre?: string | null;
  id_conductor: number;
  conductor_nombre?: string;
  conductor_dni?: string;
  conductor_licencia?: string | null;
  id_vehiculo: number;
  vehiculo_placa?: string | null;
  id_empresa_transporte: number | null;
  empresa_transporte_razon_social?: string | null;
  id_vehiculo_carreta: number | null;
  vehiculo_carreta_serie?: string | null;
  vehiculo_carreta_placa?: string | null;
  motivo_traslado: MotivoTraslado | string | null;
  numero_contacto?: string | null;
  fecha_inicio_traslado: string | null;
  fecha_emision: string | null;
  fecha_en_planta: string | null;
  guia_remitente: string | null;
  guia_transportista: string | null;
  sin_guia_transportista: boolean;
  documentos: RES_GuiaDocumentos | null;
  id_recepcion_unidad?: number | null;
  con_no_conformidad?: boolean;
  peso_guia_remision?: number | null;
  peso_vehicular_total?: number | null;
  correo_enviado?: boolean;
  fecha_hora_correo_enviado?: string | null;
  id_empleado_registro: number | null;
  log_cambios: RES_CambiosLog[] | null;
  estado: EstadoGuiaPrimerTramo | EstadoBase | string;
  created_at: string;
  lotes: RES_LoteGuia[];
}

export interface RES_ItemMineralDisponible {
  id: number;
  id_lote_mineral: number | null;
  id_particion_lote_mineral: number | null;
  /** Unidad donde vive el item. Para una PARTICION puede ser una "recepción ficticia". */
  id_recepcion_unidad: number;
  // Unidad del LOTE PADRE: es donde se capturaron las guías del viaje
  // (guia_remitente, guia_transportista y documentos_programacion). Es el campo
  // que hay que usar para el autocompletado de los inputs de guías: la
  // recepción ficticia de una partición no tiene esos datos.
  // Para LOTE: la misma que `id_recepcion_unidad`.
  id_recepcion_unidad_padre?: number | null;
  id_proveedor_minero: number | null;
  tipo_item: TipoItem;
  correlativo: string;
  numero_correlativo: number;
  tipo_producto: string | null;
  tipo_mineral: string | null;
  peso_inicial: number | null;
  peso_final: number | null;
  peso_neto: number | null;
  balanza_peso_inicial?: number | null;
  balanza_peso_final?: number | null;
  balanza_peso_neto?: number | null;
  id_ticket_balanza?: number | null;
  ticket_correlativo?: string | null;
  created_at: string;
  proveedor_nombre: string | null;
  id_vehiculo?: number | null;
  vehiculo_placa?: string | null;
  id_vehiculo_carreta?: number | null;
  vehiculo_carreta_placa?: string | null;
  id_conductor?: number | null;
  id_empresa_transporte?: number | null;
  fecha_hora_ingreso_vehiculo?: string | null;
  en_guia: boolean;
  // Datos de la recepcion que el modal de guia-primer-tramo usa para
  // autocompletar inputs de guias (texto + archivos) cuando los items
  // seleccionados pertenecen a una sola recepcion.
  guia_remitente_recepcion?: string | null;
  guia_transportista_recepcion?: string | null;
  documentos_programacion_recepcion?: RES_GuiaDocumentos | null;
}

export interface RES_ArchivosGuiasRecepcion {
  id_recepcion_unidad?: number | null;
  id_vehiculo?: number | null;
  id_vehiculo_carreta?: number | null;
  id_conductor?: number | null;
  id_empresa_transporte?: number | null;
  guia_remitente: string | null;
  guia_transportista: string | null;
  documentos: RES_GuiaDocumentos | null;
  /** Guías de la unidad, una entrada por proveedor (modelo nuevo). */
  guias?: IGuiaRecepcion[];
  /** Proveedores de la carga de la unidad. */
  proveedores?: IProveedorRecepcion[];
}

/**
 * Unidad vehicular (recepción de unidad) con items de mineral, proveedores,
 * clientes o despachos pendientes de asociar a una guía.
 */
export interface RES_ClienteUnidad {
  id_cliente: number;
  razon_social: string;
  ruc: string | null;
}

export interface RES_UnidadGuia {
  id: number;
  placa: string | null;
  fecha_hora_ingreso: string | null;
  tipo_ingreso?: string | null;
  id_vehiculo?: number | null;
  id_vehiculo_carreta?: number | null;
  id_empresa_transporte?: number | null;
  id_conductor?: number | null;
  id_despacho?: number | null;
  despacho_correlativo?: string | null;
  despacho_id_empresa?: number | null;
  despacho_id_cliente?: number | null;
  despacho_cliente_razon_social?: string | null;
  despacho_id_punto_destino?: number | null;
  proveedores_pendientes?: RES_ProveedorUnidad[];
  clientes_pendientes?: RES_ClienteUnidad[];
}

/**
 * Proveedor de la carga de una unidad. Es un subconjunto de `RES_Proveedor`:
 * el catálogo de guías solo necesita el id y la razón social para armar el
 * filtro del selector de proveedor.
 */
export interface RES_ProveedorUnidad {
  id_proveedor: number;
  razon_social: string;
  ruc: string | null;
}

export interface RES_FiltrosMetadataGuia {
  proveedores: Array<{ id: number; razon_social: string }>;
}

/**
 * Respuesta del endpoint `POST /api/guias-primer-tramo/validar-duplicado`.
 *
 * Tres flags independientes para que el frontend pueda resaltar inputs y
 * bloquear el submit segun el caso:
 *   - `existe_combinacion`:    la combinacion exacta (remitente + transportista
 *                              / sin_transportista) ya esta usada por otra guia.
 *   - `existe_remitente`:      otra guia activa tiene el mismo `guia_remitente`
 *                              (cualquier transportista).
 *   - `existe_transportista`:  otra guia activa tiene el mismo
 *                              `guia_transportista` (cualquier remitente). No
 *                              aplica si `sin_guia_transportista=true`.
 *
 * `messages` mapea cada flag con su mensaje legible del backend.
 */
export interface RES_ValidarDuplicadoGuia {
  existe: boolean;
  existe_combinacion: boolean;
  existe_remitente: boolean;
  existe_transportista: boolean;
  id_guia_combinacion: number | null;
  id_guia_remitente: number | null;
  id_guia_transportista: number | null;
  messages: {
    combinacion?: string;
    remitente?: string;
    transportista?: string;
  };
  guia?: RES_GuiaPrimerTramo;
}

export interface RES_EnviarCorreoGuia {
  destinatario: string;
  adjuntos_enviados: number;
  guia?: RES_GuiaPrimerTramo;
}
