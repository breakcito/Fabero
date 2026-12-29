import type { IArchivo } from "../../../shared/interfaces/archivo";
import type { IDocumentoProgramacion } from "../../../shared/interfaces/documentos-programacion";
import type {
  IGuiaRecepcion,
  IProveedorRecepcion,
} from "../../../shared/interfaces/guia-recepcion";
import type { RES_CambiosLog } from "../../../service/responses/_generic/cambios-log";
import type { TipoIngreso } from "../../../shared/enums/_generic/tipo-ingreso";
import type { EstadoSalida } from "../../../shared/enums/_generic/estado-salida";

export interface ClienteRecepcionItem {
  id_cliente: number;
  razon_social: string;
  ruc?: string | null;
}

export interface ClienteCatalogItem {
  id: number;
  ruc: string | null;
  razon_social: string;
  direccion: string | null;
  para_venta_mineral: boolean;
}

export interface PuntoGuiaItem {
  id: number;
  id_proveedor: number | null;
  id_cliente: number | null;
  tipo: string | null;
  direccion: string;
  id_departamento: number | null;
  departamento: string | null;
  id_provincia: number | null;
  provincia: string | null;
  id_distrito: number | null;
  distrito: string | null;
  ubigeo: string;
  estado: string | null;
}

export interface ConcesionProveedorItem {
  id: number;
  nombre: string;
  codigo_reinfo: string | null;
  estado: string | null;
  es_del_proveedor: boolean;
}

export interface DespachoActivoItem {
  id: number;
  correlativo: string;
  numero_correlativo: number | null;
  id_cliente: number | null;
  cliente: string;
  cliente_ruc: string | null;
  id_empresa: number | null;
  empresa_razon_social: string | null;
  id_punto_destino: number | null;
  created_at: string | null;
  puntos_destino: PuntoGuiaItem[];
}

export interface GuiaDocumentos {
  guia_remitente: IArchivo | null;
  guia_transportista: IArchivo | null;
  nota_no_conformidad?: IArchivo | null;
}

export interface GuiaProgramacionItem {
  id: number;
  id_empleado_registro?: number | null;
  id_recepcion_unidad?: number;
  id_punto_origen?: number | null;
  punto_origen_direccion?: string | null;
  id_punto_destino?: number | null;
  punto_destino_direccion?: string | null;
  momento?: "Entrada" | "Salida" | string | null;
  emisor?: "Empresa" | "Proveedor" | "Cliente" | string | null;
  id_empresa_emisora?: number | null;
  empresa_emisora_razon_social?: string | null;
  id_cliente_emisor?: number | null;
  cliente_emisor_razon_social?: string | null;
  id_proveedor_emisor?: number | null;
  proveedor_emisor_razon_social?: string | null;
  /** Alias legacy opcional para compatibilidad. */
  id_proveedor?: number;
  id_concesion?: number | null;
  concesion_nombre?: string | null;
  concesion_codigo_reinfo?: string | null;
  con_no_conformidad?: boolean;
  peso_guia_remision?: number;
  peso_vehicular_total?: number;
  motivo_traslado?: string | null;
  fecha_inicio_traslado?: string | null;
  fecha_emision?: string | null;
  fecha_en_planta?: string | null;
  guia_remitente: string;
  guia_transportista: string;
  sin_guia_transportista?: boolean;
  documentos?: GuiaDocumentos;
  guia_remitente_archivo: IArchivo | null;
  guia_transportista_archivo: IArchivo | null;
  created_at?: string | null;
  estado?: string | null;
}

export interface ProgramacionListItem {
  id: number;
  id_empleado_autoriza: number | null;
  empleado_autoriza_nombre: string | null;
  id_empresa_transporte: number;
  empresa_transporte_razon_social: string;
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  id_tipo_vehiculo: number | null;
  tipo_vehiculo_nombre: string | null;
  id_conductor: number | null;
  conductor_nombre_completo: string | null;
  conductor_numero_licencia: string | null;
  tipo_ingreso: TipoIngreso | string | null;
  id_despacho: number | null;
  despacho_correlativo: string | null;
  despacho_cliente_id?: number | null;
  despacho_cliente_razon_social?: string | null;
  estado_despacho?: string | null;
  fecha_llegada_cliente?: string | null;
  fecha_hora_salida?: string | null;
  guias: GuiaProgramacionItem[];
  guias_salida?: GuiaProgramacionItem[];
  proveedores: IProveedorRecepcion[];
  clientes: ClienteRecepcionItem[];
  fecha_estimada_llegada: string | null;
  observacion: string | null;
  es_programacion: boolean;
  id_empleado_recepcion: number | null;
  fecha_hora_ingreso: string | null;
  estado: string | null;
  id_ticket_recepcion_unidades: number | null;
  ticket_correlativo: string | null;
  ticket_numero_correlativo: number | null;
  created_at: string | null;
}

export interface ProgramacionVisitaPayload {
  id_recepcion_visita: number;
  id_motivo_ingreso: number | null;
  motivo_ingreso_nombre: string | null;
  fecha_hora_ingreso: string | null;
  observacion: string | null;
  estado: string | null;
  vehiculos?: ProgramacionVisitaVehiculo[];
  detalles?: ProgramacionVisitaDetalle[];
}

export interface ProgramacionVisitaVehiculo {
  id: number;
  id_recepcion_visita: number;
  placa: string;
  cantidad_personas: number;
  url_foto: string[] | null;
}

export interface ProgramacionVisitaDetalle {
  id_detalle: number;
  id_visitante: number;
  id_visita_vehiculo: number | null;
  es_conductor: boolean;
  estado: string;
  visitante_nombre: string;
  visitante_apellido: string | null;
  visitante_dni: string | null;
  visitante_telefono: string | null;
  url_foto_documento: string[] | null;
}

export interface ProgramacionDetail {
  id: number;
  id_empleado_registro: number;
  empleado_registro_nombre: string | null;
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  id_empresa_transporte: number;
  empresa_transporte_razon_social: string;
  id_tipo_vehiculo: number | null;
  tipo_vehiculo_nombre: string | null;
  id_conductor: number | null;
  conductor_nombre_completo: string | null;
  conductor_dni: string | null;
  conductor_numero_licencia: string | null;
  tipo_ingreso: TipoIngreso | string | null;
  id_despacho: number | null;
  despacho_correlativo: string | null;
  despacho_cliente_id?: number | null;
  despacho_cliente_razon_social?: string | null;
  despacho_empresa_id?: number | null;
  despacho_punto_destino_id?: number | null;
  estado_despacho?: string | null;
  fecha_llegada_cliente?: string | null;
  id_vehiculo_carreta: number | null;
  vehiculo_carreta_placa: string | null;
  fecha_hora_ingreso: string | null;
  evidencias: IArchivo[];
  observacion: string | null;
  estado: string | null;
  estado_salida: string | null;
  fecha_hora_salida: string | null;
  observacion_salida: string | null;
  id_sucursal: number | null;
  fecha_hora_inicio_pesaje: string | null;
  fecha_hora_final_pesaje: string | null;
  estado_pesaje: string | null;
  id_empleado_autoriza: number | null;
  empleado_autoriza_nombre: string | null;
  id_empleado_recepcion: number | null;
  empleado_recepcion_nombre: string | null;
  es_programacion: boolean;
  fecha_estimada_llegada: string | null;
  guias: GuiaProgramacionItem[];
  estado_ingreso: EstadoSalida | string | null;
  proveedores: IProveedorRecepcion[];
  clientes: ClienteRecepcionItem[];
  /** Campos opcionales mantenidos para compatibilidad de tipos con módulos consumidores. */
  guias_salida?: IGuiaRecepcion[];
  id_proveedor_minero?: number | null;
  proveedor_razon_social?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  documentos_programacion?: IDocumentoProgramacion | null;
  es_recepcion_ficticia: boolean;
  id_ticket_recepcion_unidades?: number | null;
  ticket_correlativo?: string | null;
  ticket_numero_correlativo?: number | null;
  campos_bloqueados?: string[];
  visita?: ProgramacionVisitaPayload | null;
  log_cambios?: RES_CambiosLog[] | null;
}
