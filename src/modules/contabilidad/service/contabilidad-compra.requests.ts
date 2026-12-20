import { z } from "zod";
import type { MedioPagoComprobante } from "../../../shared/enums/contabilidad-compra/medio-pago-comprobante";
import type { TipoAprobacionComprobante } from "../../../shared/enums/contabilidad-compra/tipo-aprobacion-comprobante";
import type { TipoNotaComprobante } from "../../../shared/enums/contabilidad-compra/tipo-nota-comprobante";

export interface REQ_FiltroComprobantes {
  id_proveedor?: number;
  estado?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
}

export interface REQ_CrearComprobante {
  id_valorizacion_compra: number;
  serie: string;
  numero: string;
  fecha_emision: string;
  porcentaje_igv?: number;
  porcentaje_detraccion?: number;
  /**
   * Tipo de cambio de venta APLICADO al comprobante. Si se omite, el backend
   * usa el valor de venta del tipo de cambio registrado para la fecha de emisión.
   */
  tipo_cambio_venta?: number;
  es_al_contado?: boolean;
  es_al_credito?: boolean;
  plazo_credito?: number | null;
  plazo_credito_periodo?: string | null;
  total_cuotas?: number | null;
  metodo_pago?: string;
  evidencias?: File[];
}

/**
 * Gestión de evidencias de un comprobante ya creado: archivos nuevos a adjuntar
 * y `path_relativo` de las evidencias existentes a quitar.
 */
export interface REQ_GestionarEvidenciasComprobante {
  evidencias?: File[];
  eliminar?: string[];
}

export interface REQ_AprobarComprobante {
  tipo: TipoAprobacionComprobante;
}

export const Schema_EditarComprobanteCompra = z.object({
  serie: z
    .string()
    .trim()
    .min(1, "Ingrese la serie")
    .max(10, "Máximo 10 caracteres"),
  numero: z
    .string()
    .trim()
    .min(1, "Ingrese el número")
    .max(20, "Máximo 20 caracteres"),
  fecha_emision: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener formato YYYY-MM-DD"),
  tipo_cambio_venta: z
    .number({ error: "Ingrese un tipo de cambio válido" })
    .positive("El tipo de cambio debe ser mayor a 0"),
  motivo: z.string().max(500, "Máximo 500 caracteres").optional().or(z.literal("")),
});

export type REQ_EditarComprobanteCompra = Partial<
  z.infer<typeof Schema_EditarComprobanteCompra>
>;

export interface REQ_AnularComprobante {
  motivo: string;
  codigo_nota?: string;
  fecha_emision_nota?: string;
  documentos_nota?: File[];
}

export interface REQ_CrearTipoCambio {
  valor_compra: number;
  valor_venta: number;
  fecha: string;
}

export interface REQ_RegistrarPago {
  id_cuenta_bancaria_empresa?: number | null;
  id_cuenta_bancaria_proveedor?: number | null;
  es_para_detraccion: boolean;
  medio_pago: MedioPagoComprobante;
  monto_pagado: number;
  fecha_hora_pago?: string;
  numero_operacion?: string | null;
  observacion?: string | null;
  evidencias?: File[];
}

export interface REQ_AnularPago {
  motivo: string;
  evidencias_anulacion?: File[];
}

/**
 * Nota de crédito / débito sobre un comprobante de compra.
 * El monto se registra en USD (moneda operativa del comprobante) para notas
 * monetarias (dirimencia).
 */
export const Schema_RegistrarNotaComprobante = z.object({
  tipo: z.enum(["Credito", "Debito"], {
    error: "Seleccione el tipo de nota",
  }),
  monto: z
    .number({ error: "Ingrese el monto de la nota" })
    .min(0, "El monto no puede ser negativo")
    .max(9_999_999.99, "El monto es demasiado grande")
    .optional(),
  codigo_nota: z
    .string()
    .max(50, "El código es demasiado largo")
    .optional()
    .or(z.literal("")),
  motivo: z
    .string({ error: "Seleccione el motivo" })
    .min(1, "Seleccione el motivo"),
  sentido: z
    .enum(["Aumento en el valor", "Descuento en el valor"])
    .optional(),
  fecha_emision: z
    .string({ error: "Ingrese la fecha de emisión" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener formato YYYY-MM-DD"),
  serie: z.string().max(10, "Máximo 10 caracteres").optional().or(z.literal("")),
  numero: z.string().max(20, "Máximo 20 caracteres").optional().or(z.literal("")),
  fecha_emision_comprobante: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener formato YYYY-MM-DD")
    .optional()
    .or(z.literal("")),
  tipo_cambio_venta: z
    .number({ error: "Ingrese un tipo de cambio válido" })
    .positive("El tipo de cambio debe ser mayor a 0")
    .optional(),
  motivo_refacturacion: z
    .string()
    .max(500, "Máximo 500 caracteres")
    .optional()
    .or(z.literal("")),
});

export type REQ_RegistrarNotaComprobante = Omit<
  z.infer<typeof Schema_RegistrarNotaComprobante>,
  "tipo"
> & {
  tipo: TipoNotaComprobante;
  documentos?: File[];
};

export interface REQ_AnularNotaComprobante {
  motivo: string;
}