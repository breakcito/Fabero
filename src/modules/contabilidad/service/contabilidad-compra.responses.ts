import type { EstadoComprobanteCompra } from "../../../shared/enums/contabilidad-compra/estado-comprobante-compra";
import type { TipoAprobacionComprobante } from "../../../shared/enums/contabilidad-compra/tipo-aprobacion-comprobante";
import type { TipoNotaComprobante } from "../../../shared/enums/contabilidad-compra/tipo-nota-comprobante";
import type { IArchivo } from "../../../shared/interfaces/archivo";
import type { RES_CambiosLog } from "../../../service/responses/_generic/cambios-log";

export interface RES_AprobacionComprobante {
  tipo: TipoAprobacionComprobante;
  id_empleado: number | null;
  created_at: string | null;
  esta_aprobado: boolean;
  empleado_registro_nombre?: string | null;
}

export interface RES_LoteValorizadoComprobante {
  id: number;
  id_valorizacion_compra: number;
  id_lote_mineral: number | null;
  elemento_quimico: string;
  subtotal: number;
  precio_por_tonelada: number;
  inter: number;
  des_inter: number;
  recuperacion: number;
  maquila: number;
  consumo: number;
  factor: number;
  numero_correlativo: number | null;
  lote_correlativo: string | null;
}

export interface RES_PagoComprobante {
  id: number;
  id_comprobante_compra: number;
  id_cuenta_bancaria_empresa: number | null;
  id_cuenta_bancaria_proveedor: number | null;
  id_empleado_registro: number;
  id_empleado_anulacion: number | null;
  es_para_detraccion: boolean;
  medio_pago: string;
  monto_pagado: number;
  fecha_hora_pago: string;
  numero_operacion: string | null;
  observacion: string | null;
  evidencias?: IArchivo[];
  evidencias_anulacion?: IArchivo[];
  fecha_hora_anulacion: string | null;
  motivo_anulacion: string | null;
  es_anulado: boolean;
  created_at: string;
  empleado_registro_nombre: string | null;
  empleado_anulacion_nombre: string | null;
  banco_empresa_nombre: string | null;
  empresa_numero_cuenta: string | null;
  empresa_moneda: string | null;
  banco_proveedor_nombre: string | null;
  proveedor_numero_cuenta: string | null;
  proveedor_moneda: string | null;
}

export interface RES_ComprobanteNota {
  id: number;
  id_comprobante_compra: number;
  id_empleado_registro: number | null;
  id_empleado_anulacion: number | null;
  tipo: TipoNotaComprobante;
  fecha_emision: string;
  codigo_nota: string | null;
  motivo: string | null;
  motivo_descripcion: string | null;
  signo?: -1 | 0 | 1;
  afecta_monto?: boolean;
  monto: number;
  es_anulado: boolean;
  fecha_hora_anulacion: string | null;
  motivo_anulacion: string | null;
  created_at: string;
  empleado_registro_nombre: string | null;
  empleado_anulacion_nombre: string | null;
  documentos?: IArchivo[];
}

export interface RES_ComprobanteCompra {
  id: number;
  id_valorizacion_compra: number;
  valorizacion_correlativo: string;
  valorizacion_correlativo_dirimencia?: string | null;
  valorizacion_con_dirimencia?: boolean;
  /** Referencia al tipo de cambio registrado. Null si se usó un valor manual. */
  id_tipo_cambio: number | null;
  tipo_cambio_fecha: string | null;
  id_empleado_registro: number;
  id_empleado_anulacion: number | null;
  serie: string;
  numero: string;
  codigo_completo: string;
  fecha_emision: string;
  tipo_cambio_venta: number;
  porcentaje_igv: number;
  porcentaje_detraccion: number;
  subtotal_sin_descuento: number;
  descuento: number;
  monto_pagado_anticipos: number;
  valor_venta: number;
  monto_igv: number;
  total: number;
  monto_detraccion: number;
  monto_detraccion_soles: number;
  monto_neto: number;
  /** Snapshot del monto neto ajustado por notas de crédito/débito. */
  monto_neto_final: number;
  /** Snapshot de la detracción ajustada por notas de crédito/débito. */
  monto_detraccion_soles_final: number;
  /** Monto neto realmente pagable (con notas vigentes rige el snapshot). */
  monto_neto_efectivo: number;
  /** Detracción realmente pagable (con notas vigentes rige el snapshot). */
  monto_detraccion_soles_efectivo: number;
  /** Saldo a favor: lo pagado que supera el neto ajustado (tras notas de crédito). */
  saldo_a_favor_neto: number;
  /** Saldo a favor de la detracción (lo retenido que supera el monto ajustado). */
  saldo_a_favor_detraccion: number;
  /** Cantidad de notas de crédito/débito vigentes. */
  notas_count: number;
  /** Efecto firmado de las notas vigentes sobre el monto neto (USD). */
  delta_neto: number;
  avance_pago_neto: number;
  avance_pago_detraccion: number;
  id_cuenta_bancaria_proveedor_sugerida: number | null;
  monto_penalidad: number;
  monto_flete: number;
  es_al_contado?: boolean;
  es_al_credito?: boolean;
  plazo_credito?: number | null;
  plazo_credito_periodo?: string | null;
  total_cuotas?: number | null;
  metodo_pago?: string;
  empleado_solicita_oc_nombre?: string | null;
  aprobaciones: RES_AprobacionComprobante[];
  estado: EstadoComprobanteCompra;
  created_at: string;
  fecha_hora_anulacion: string | null;
  motivo_anulacion: string | null;
  id_proveedor: number;
  proveedor_nombre: string;
  proveedor_ruc: string | null;
  concesion_nombre: string | null;
  empleado_registro_nombre: string | null;
  total_pagado_neto: number;
  total_pagado_detraccion: number;
  ultima_fecha_pago_neto?: string | null;
  evidencias?: IArchivo[];
  cambios_log?: RES_CambiosLog[] | null;
  lotes_valorizados?: RES_LoteValorizadoComprobante[];
  pagos?: RES_PagoComprobante[];
  notas?: RES_ComprobanteNota[];
}