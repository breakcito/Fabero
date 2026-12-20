import type { EstadoValorizacionCompra } from "../../../shared/enums/valorizacion-compra/estado-valorizacion-compra";
import type { TipoPagoValorizacionCompra } from "../../../shared/enums/valorizacion-compra/tipo-pago-valorizacion-compra";
import type { ElementoQuimicoValorizacion } from "../../../shared/enums/_generic/elemento-quimico-valorizacion";
import type { EstadoTransaccionAnticipo } from "../../../shared/enums/valorizacion-compra/estado-transaccion-anticipo";
import type { IArchivo } from "../../../shared/interfaces/archivo";

export interface RES_GrupoAnalisisLote {
  id: number;
  nombre: string;
  numero_correlativo: number;
  ley_oro_cierre: number;
  ley_plata_cierre: number;
  ley_humedad_cierre: number;
  ley_recuperacion_cierre: number;
  estado_valorizacion_oro?: string | null;
  estado_valorizacion_plata?: string | null;
  tiene_propuesta_oro?: boolean;
  tiene_propuesta_plata?: boolean;
}

export interface RES_CondicionComercialLote {
  id: number;
  elemento_quimico: string;
  ley_inicio: number;
  ley_fin: number;
  recuperacion: number;
  maquila: number;
  consumo: number;
  riesgo_comercial?: number;
}

export interface RES_CondicionResumen {
  id_condicion_comercial: number;
  recuperacion: number;
  maquila: number;
  consumo: number;
}

export interface RES_LoteDisponibleValorizacion {
  id_lote_mineral: number;
  numero_correlativo: number | null;
  correlativo_lote: string;
  tiene_particion: boolean;
  grr: string;
  grt: string;
  fecha_en_planta: string | null;
  created_at: string | null;
  fecha_muestreo: string | null;
  tmh: number;
  ley_humedad: number;
  tms: number;
  ley_oro: number;
  ley_plata: number;
  ley_recuperacion?: number;
  id_grupo_analisis?: number | null;
  grupos_analisis?: RES_GrupoAnalisisLote[];
  condiciones_comerciales?: RES_CondicionComercialLote[];
  esta_valorizado: boolean;
  con_valor_comercial: boolean | null;
  condicion_oro: RES_CondicionResumen | null;
  condicion_plata: RES_CondicionResumen | null;
}

export interface RES_ValorizacionCompraDetalle {
  id: number;
  id_valorizacion_compra: number;
  id_lote_mineral: number;
  id_grupo_analisis?: number | null;
  grupo_analisis_nombre?: string | null;
  id_condicion_comercial: number | null;
  id_valor_elemento_quimico: number | null;
  elemento_quimico: ElementoQuimicoValorizacion;
  numero_correlativo: number | null;
  lote_correlativo: string | null;
  con_valor_comercial?: boolean | null;
  grr: string | null;
  grt: string | null;
  fecha_ingreso: string | null;
  lote_created_at?: string | null;
  lote_fecha_muestreo?: string | null;
  fecha_documento?: string | null;
  tmh: number;
  peso_neto_lote?: number;
  peso_neto_guia?: number;
  peso_contabilizado?: number;
  ley_humedad: number;
  tms: number;
  ley: number;
  inter: number;
  des_inter: number;
  recuperacion: number;
  maquila: number;
  consumo: number;
  factor: number;
  precio_por_tonelada: number;
  monto_penalidad?: number;
  monto_flete?: number;
  descuento?: number;
  subtotal_sin_descuento?: number;
  subtotal: number;
  log_cambios?: Record<string, unknown>[];
}

export interface RES_TransaccionAnticipoValorizacion {
  id: number;
  id_anticipo_proveedor: number;
  id_valorizacion_compra: number;
  factura: string | null;
  monto_retirado: number;
  saldo_actual: number;
  estado: EstadoTransaccionAnticipo;
  created_at: string;
  log_cambios?: Record<string, unknown>[];
}

export interface RES_NotaComprobanteValorizacion {
  id: number;
  tipo: string;
  tipo_descripcion: string;
  codigo_nota: string | null;
  motivo: string | null;
  motivo_descripcion: string | null;
  monto: number;
  fecha_emision: string;
  es_anulado: boolean;
}

export interface RES_ValorizacionCompra {
  id: number;
  numero_correlativo: string;
  correlativo: string | null;
  numero_version: number;
  uuid_grupo: string;
  id_proveedor_minero: number;
  proveedor_nombre: string | null;
  proveedor_ruc: string | null;
  proveedor_documento?: string | null;
  id_contacto_proveedor?: number | null;
  contacto_proveedor_nombre?: string | null;
  contacto_proveedor_telefono?: string | null;
  contacto_proveedor_correo?: string | null;
  contacto_proveedor_dni?: string | null;
  porcentaje_igv?: number;
  porcentaje_detraccion?: number;
  id_concesion: number;
  concesion_nombre: string | null;
  id_cuenta_bancaria: number | null;
  cuenta_bancaria_info: string | null;
  id_cuenta_detraccion: number | null;
  cuenta_detraccion_info: string | null;
  cuenta_detraccion_banco?: string | null;
  cuenta_detraccion_numero?: string | null;
  cuenta_detraccion_cci?: string | null;
  tipo_pago: TipoPagoValorizacionCompra;
  estado: EstadoValorizacionCompra;
  created_at: string;
  fecha_hora_aprobacion: string | null;
  fecha_hora_anulacion?: string | null;
  fecha_hora_valorizacion?: string | null;
  id_empleado_solicita_oc?: number | null;
  fecha_hora_solicitud_oc?: string | null;
  empleado_solicita_oc?: string | null;
  monto_penalidad?: number;
  monto_flete?: number;
  id_empleado_anulacion?: number | null;
  empleado_registro: string | null;
  empleado_aprobacion: string | null;
  empleado_anulacion?: string | null;
  motivo_anulacion?: string | null;
  evidencias_anulacion?: (IArchivo | string)[];
  total_subtotal: number;
  total_anticipos: number;
  monto_transferencia: number;
  proveedor_direccion?: string | null;
  concesion_codigo_reinfo?: string | null;
  concesion_ubicacion?: string | null;
  cuenta_bancaria_banco?: string | null;
  cuenta_bancaria_numero?: string | null;
  cuenta_bancaria_cci?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  lugar_compra?: string | null;
  tmh_total_gr?: string | number | null;
  tmh_total_balanza?: number | null;
  factura_asociada?: string | null;
  fecha_factura?: string | null;
  tiene_factura?: boolean;
  /** Dirimencia: la valorización tiene al menos una nota de crédito/débito. */
  con_dirimencia?: boolean;
  correlativo_dirimencia?: string | null;
  numero_correlativo_dirimencia?: number | null;
  comprobante_id?: number | null;
  notas_comprobante?: RES_NotaComprobanteValorizacion[];
  tiene_notas?: boolean;
  monto_neto_comprobante?: number;
  monto_neto_comprobante_efectivo?: number;
  monto_detraccion_soles_comprobante?: number;
  monto_detraccion_soles_comprobante_efectivo?: number;
  saldo_a_favor_neto?: number;
  saldo_a_favor_detraccion?: number;
  igv?: number | null;
  total_con_igv?: number | null;
  monto_detraccion?: number | null;
  neto_a_pagar?: number | null;
  evidencias?: (IArchivo | string)[];
  log_cambios?: Record<string, unknown>[];
  detalles: RES_ValorizacionCompraDetalle[];
  transacciones_anticipo: RES_TransaccionAnticipoValorizacion[];
}
