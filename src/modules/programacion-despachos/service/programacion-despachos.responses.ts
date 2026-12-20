import type { RES_CambiosLog } from "../../../service/responses/_generic/cambios-log";
import type { MotivoTraslado } from "../../../shared/enums/_generic/motivo-traslado";
import type { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import type { TipoRemitente } from "../../../shared/enums/_generic/tipo-remitente";

export interface DespachoListItem {
  id: number;
  id_cliente: number;
  cliente_razon_social: string;
  cliente_ruc: string;
  id_punto_destino: number | null;
  punto_destino_direccion: string | null;
  id_empresa: number | null;
  empresa_razon_social: string | null;
  id_empleado_registro: number;
  empleado_registro_nombre: string | null;
  id_empleado_anulacion: number | null;
  fecha_hora_anulacion: string | null;
  id_empleado_fin: number | null;
  empleado_fin_nombre: string | null;
  esta_finalizado: boolean;
  fecha_hora_fin: string | null;
  correlativo: string;
  numero_correlativo: number;
  es_anulado: boolean;
  created_at: string;
  total_distribuciones: number;
  peso_total_tomado: number;
  peso_total_pendiente: number;
}

export interface DespachoDetalleItem {
  id: number;
  id_despacho: number;
  id_blending: number | null;
  id_lote_mineral: number | null;
  peso_tomado: number;
  peso_actual: number;
  codigo_preliminar: string | null;
  blending_correlativo: string | null;
  blending_peso_neto: number | null;
  lote_correlativo: string | null;
  lote_peso_neto: number | null;
  lote_tipo_producto: string | null;
  lote_tipo_mineral: string | null;
  proveedor_razon_social: string | null;
  ley_oro_fabero?: number;
  ley_plata_fabero?: number;
  ley_oro_final?: number;
  ley_plata_final?: number;
  ley_oro_final_confirmada?: boolean;
  ley_plata_final_confirmada?: boolean;
  esta_valorizado_oro?: boolean;
  esta_valorizado_plata?: boolean;
  ley_oro_cliente_promedio?: number | null;
  ley_plata_cliente_promedio?: number | null;
  ley_humedad_cliente_promedio?: number | null;
  total_distribuciones?: number;
  total_distribuciones_con_leyes?: number;
  puede_confirmar_leyes?: boolean;
}

export interface DistribucionDetalleItem {
  id: number;
  id_distribucion: number;
  id_recepcion_unidad?: number;
  id_despacho_detalle: number;
  numero_particion: number | null;
  peso_tomado: number;
  id_ticket_balanza: number | null;
  ticket_correlativo: string | null;
  peso_tara: number | null;
  fecha_hora_peso_tara: string | null;
  peso_bruto: number | null;
  fecha_hora_peso_bruto: string | null;
  peso_neto: number | null;
  peso_tara_confirmado: boolean | null;
  peso_bruto_confirmado: boolean | null;
  observaciones?: string | null;
  detalle_id_lote_mineral: number | null;
  detalle_id_blending: number | null;
  lote_correlativo: string | null;
  lote_ley_humedad: number | null;
  lote_ley_oro: number | null;
  lote_ley_plata: number | null;
  blending_correlativo: string | null;
  blending_ley_humedad: number | null;
  blending_ley_oro: number | null;
  blending_ley_plata: number | null;
  proveedor_razon_social: string | null;
  despacho_correlativo: string | null;
  peso_neto_cliente: number | null;
  codigo_cliente: string | null;
  ley_oro_cliente: number | null;
  ley_plata_cliente: number | null;
  ley_humedad_cliente: number | null;
}

export interface DistribucionItem {
  id: number;
  id_recepcion_unidad: number;
  id_despacho: number;
  id_sucursal: number | null;
  sucursal_nombre: string | null;
  id_empresa_transporte: number | null;
  empresa_transporte_razon_social: string | null;
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  id_empresa_transporte_carreta: number | null;
  empresa_transporte_carreta_razon_social: string | null;
  id_vehiculo_carreta: number | null;
  vehiculo_carreta_placa: string | null;
  id_empleado_registro: number | null;
  empleado_registro_nombre: string | null;
  fecha_estimada_llegada: string | null;
  fecha_llegada_cliente: string | null;
  log_cambios: RES_CambiosLog[] | null;
  estado: string;
  estado_despacho?: string;
  created_at: string;
  recepcion_estado: string | null;
  recepcion_estado_pesaje: string | null;
  recepcion_estado_salida: string | null;
  recepcion_fecha_hora_ingreso: string | null;
  recepcion_fecha_hora_salida: string | null;
  tipo_vehiculo_nombre: string | null;
  id_conductor: number | null;
  conductor_nombre_completo: string | null;
  capacidad_vehiculo: number | null;
  detalles: DistribucionDetalleItem[];
  guia_segundo_tramo: GuiaSegundoTramo | null;
}

export interface DespachoDetalle {
  cabecera: DespachoCabecera;
  detalles: DespachoDetalleItem[];
  distribuciones: DistribucionItem[];
}

export interface DespachoCabecera {
  id: number;
  id_cliente: number;
  cliente_razon_social: string;
  cliente_ruc: string;
  id_punto_destino: number | null;
  punto_destino_direccion: string | null;
  id_empresa: number | null;
  empresa_razon_social: string | null;
  empresa_ruc: string | null;
  id_empleado_registro: number;
  empleado_registro_nombre: string | null;
  id_empleado_anulacion: number | null;
  empleado_anulacion_nombre: string | null;
  fecha_hora_anulacion: string | null;
  id_empleado_fin: number | null;
  empleado_fin_nombre: string | null;
  esta_finalizado: boolean;
  fecha_hora_fin: string | null;
  correlativo: string;
  numero_correlativo: number;
  es_anulado: boolean;
  created_at: string;
}

export interface ItemDisponibleDespacho {
  tipo_item: "LOTE" | "BLENDING";
  id: number;
  id_lote_mineral: number | null;
  id_blending: number | null;
  id_empresa: number | null;
  empresa_razon_social: string | null;
  lote_correlativo: string | null;
  blending_correlativo: string | null;
  correlativo: string;
  numero_correlativo: number;
  tipo_producto: string | null;
  tipo_mineral: string | null;
  peso_neto: number;
  peso_actual: number;
  created_at: string;
  proveedor_razon_social: string | null;
}

export interface CrearDistribucionResult {
  despacho: DespachoDetalle;
  id_recepcion_unidad: number;
  advertencias: string[];
}

export interface GuiaSegundoTramoDocumento {
  url: string;
  path_relativo: string;
  nombre_original: string | null;
  extension: string | null;
}

export interface GuiaSegundoTramoDocumentos {
  guia_remitente: GuiaSegundoTramoDocumento | null;
  guia_transportista: GuiaSegundoTramoDocumento | null;
}

export interface GuiaSegundoTramo {
  id: number;
  id_recepcion_unidad?: number | null;
  id_empleado_registro: number | null;
  empleado_registro_nombre: string | null;
  id_punto_destino?: number | null;
  punto_destino_direccion?: string | null;
  id_empresa_emisora?: number | null;
  id_cliente_emisor?: number | null;
  momento?: string | null;
  emisor?: string | null;
  motivo_traslado: MotivoTraslado | string | null;
  fecha_inicio_traslado: string | null;
  fecha_emision: string | null;
  fecha_en_planta: string | null;
  guia_transportista: string | null;
  guia_remitente: string | null;
  id_remitente: number | null;
  tipo_remitente: TipoRemitente | string | null;
  sin_guia_transportista: boolean;
  log_cambios: RES_CambiosLog[] | null;
  documentos: GuiaSegundoTramoDocumentos | null;
  estado: EstadoBase | string;
  created_at: string;
}

export interface ActaSalidaEmpresa {
  razon_social: string;
  ruc: string;
  domicilio_fiscal: string;
  sede_productiva: string;
}

export interface ActaSalidaProveedor {
  razon_social: string;
  ruc: string;
  direccion_partida: string;
}

export interface ActaSalidaRemitente extends ActaSalidaProveedor {
  direccion_destino?: string;
}

export interface ActaSalidaDestino {
  razon_social: string;
  ruc: string;
  direccion: string;
}

export interface ActaSalidaVehiculoRef {
  placa: string;
  marca_trabajo: string;
  configuracion_vehicular?: string;
}

export interface ActaSalidaTransportista {
  razon_social: string;
  ruc: string;
  plataforma_contratista?: string;
}

export interface ActaSalidaConductor {
  nombre_completo: string;
  licencia: string;
}

export interface ActaSalidaVehiculoData {
  correlativo: string;
  tsv: string;
  numero_correlativo: number | null;
  empresa_remitente: ActaSalidaEmpresa;
  remitente?: ActaSalidaRemitente;
  proveedor: ActaSalidaProveedor;
  destino: ActaSalidaDestino;
  vehiculo: ActaSalidaVehiculoRef;
  carreta: ActaSalidaVehiculoRef | null;
  transportista: ActaSalidaTransportista;
  conductor: ActaSalidaConductor;
  guia_remitente: string;
  producto: string;
  guia_transportista: string;
  fecha_ingreso: string;
  hora_ingreso?: string;
  fecha_salida?: string;
  hora_salida: string;
  peso_guia_tm: number;
  peso_vehicular_total_tm: number;
  cod_lote: string;
  observaciones?: string;
}
