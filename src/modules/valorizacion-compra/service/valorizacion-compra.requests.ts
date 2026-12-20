import { z } from "zod";
import { TipoPagoValorizacionCompra } from "../../../shared/enums/valorizacion-compra/tipo-pago-valorizacion-compra";
import { ElementoQuimicoValorizacion } from "../../../shared/enums/_generic/elemento-quimico-valorizacion";
import type { IArchivo } from "../../../shared/interfaces/archivo";

export const Schema_ValorizacionDetalleItem = z.object({
  id_lote_mineral: z.number().int().positive("Debe seleccionar un lote válido"),
  elemento_quimico: z.nativeEnum(ElementoQuimicoValorizacion),
  id_grupo_analisis: z.number().int().positive().nullable().optional(),
  id_condicion_comercial: z.number().int().positive().nullable().optional(),
  id_valor_elemento_quimico: z.number().int().positive().nullable().optional(),
  inter: z.number().min(0, "El valor internacional debe ser mayor o igual a 0"),
  des_inter: z.number().min(0, "El descuento debe ser mayor o igual a 0"),
  recuperacion: z
    .number()
    .min(0, "La recuperación debe ser mayor o igual a 0")
    .max(100, "La recuperación no puede superar el 100%"),
  maquila: z.number().min(0, "La maquila debe ser mayor o igual a 0"),
  consumo: z.number().min(0, "El consumo debe ser mayor o igual a 0"),
  factor: z.number().min(0).optional(),
  monto_penalidad: z.number().min(0).optional(),
  monto_flete: z.number().min(0).optional(),
  fecha_documento: z.string().nullable().optional(),
  ley_oro_manual: z.number().min(0).optional(),
  ley_plata_manual: z.number().min(0).optional(),
  ley_humedad_manual: z.number().min(0).optional(),
  ley_recuperacion_manual: z.number().min(0).optional(),
});

export const Schema_ValorizacionAnticipoItem = z.object({
  id_anticipo_proveedor: z.number().int().positive("Anticipo inválido"),
  monto_retirado: z.number().positive("El monto retirado debe ser mayor a 0"),
  factura: z.string().optional(),
});

const validarMaxLotes = (items: Array<{ id_lote_mineral: number }>): boolean =>
  new Set(items.map((d) => d.id_lote_mineral)).size <= 10;

export const Schema_CrearValorizacion = z.object({
  id_proveedor_minero: z.number().int().positive("Seleccione un proveedor"),
  id_contacto_proveedor: z.number().int().positive().nullable().optional(),
  id_concesion: z.number().int().positive("Seleccione una concesión"),
  id_cuenta_bancaria: z.number().int().positive().nullable().optional(),
  id_cuenta_detraccion: z.number().int().positive().nullable().optional(),
  tipo_pago: z.nativeEnum(TipoPagoValorizacionCompra).optional(),
  porcentaje_igv: z.number().min(0).max(100).optional(),
  porcentaje_detraccion: z.number().min(0).max(100).optional(),
  detalles: z
    .array(Schema_ValorizacionDetalleItem)
    .min(1, "Debe agregar al menos un lote")
    .max(20, "Máximo 20 ítems (10 lotes con Oro y Plata)")
    .refine(validarMaxLotes, "Solo se permite un máximo de 10 lotes distintos"),
  anticipos: z.array(Schema_ValorizacionAnticipoItem).optional(),
  evidencias: z.array(z.instanceof(File)).optional(),
  fecha_hora_valorizacion: z.string().nullable().optional(),
  monto_penalidad: z.number().min(0).optional(),
  monto_flete: z.number().min(0).optional(),
});

export const Schema_EditarValorizacion = z.object({
  id_contacto_proveedor: z.number().int().positive().nullable().optional(),
  id_concesion: z.number().int().positive("Seleccione una concesión"),
  id_cuenta_bancaria: z.number().int().positive().nullable().optional(),
  id_cuenta_detraccion: z.number().int().positive().nullable().optional(),
  tipo_pago: z.nativeEnum(TipoPagoValorizacionCompra).optional(),
  porcentaje_igv: z.number().min(0).max(100).optional(),
  porcentaje_detraccion: z.number().min(0).max(100).optional(),
  detalles: z
    .array(Schema_ValorizacionDetalleItem)
    .min(1, "Debe agregar al menos un lote")
    .max(20, "Máximo 20 ítems (10 lotes con Oro y Plata)")
    .refine(validarMaxLotes, "Solo se permite un máximo de 10 lotes distintos"),
  anticipos: z.array(Schema_ValorizacionAnticipoItem).optional(),
  evidencias: z.array(z.instanceof(File)).optional(),
  evidencias_existentes: z.array(z.unknown()).optional(),
  motivo_edicion: z.string().min(3, "Ingrese un motivo de edición").optional(),
  fecha_hora_valorizacion: z.string().nullable().optional(),
  monto_penalidad: z.number().min(0).optional(),
  monto_flete: z.number().min(0).optional(),
});

export const Schema_AprobarValorizacion = z.object({
  id_cuenta_bancaria: z.number().int().positive("Seleccione una cuenta bancaria"),
  id_cuenta_detraccion: z.number().int().positive("Seleccione una cuenta de detracción"),
  tipo_pago: z.nativeEnum(TipoPagoValorizacionCompra),
  anticipos: z.array(Schema_ValorizacionAnticipoItem).optional(),
  evidencias: z.array(z.instanceof(File)).optional(),
});

export const Schema_AnularValorizacion = z.object({
  motivo_anulacion: z.string().min(5, "El motivo de anulación debe tener al menos 5 caracteres"),
  tipo_eliminacion: z.enum(["logica", "fisica"]),
  evidencias_anulacion: z.array(z.instanceof(File)).optional(),
});

export interface REQ_FiltroValorizaciones {
  id_proveedor?: number;
}

export interface REQ_ValorizacionDetalleItem {
  id_lote_mineral: number;
  elemento_quimico: ElementoQuimicoValorizacion;
  id_grupo_analisis?: number | null;
  id_condicion_comercial?: number | null;
  id_valor_elemento_quimico?: number | null;
  inter: number;
  des_inter: number;
  recuperacion: number;
  maquila: number;
  consumo: number;
  factor?: number;
  monto_penalidad?: number;
  monto_flete?: number;
  fecha_documento?: string | null;
  ley_oro_manual?: number;
  ley_plata_manual?: number;
  ley_humedad_manual?: number;
  ley_recuperacion_manual?: number;
}

export interface REQ_ValorizacionAnticipoItem {
  id_anticipo_proveedor: number;
  monto_retirado: number;
  factura?: string;
}

export interface REQ_CrearValorizacion {
  id_proveedor_minero: number;
  id_contacto_proveedor?: number | null;
  id_concesion: number;
  id_cuenta_bancaria?: number | null;
  id_cuenta_detraccion?: number | null;
  tipo_pago?: TipoPagoValorizacionCompra;
  porcentaje_igv?: number;
  porcentaje_detraccion?: number;
  detalles: REQ_ValorizacionDetalleItem[];
  anticipos?: REQ_ValorizacionAnticipoItem[];
  evidencias?: File[];
  fecha_hora_valorizacion?: string | null;
  monto_penalidad?: number;
  monto_flete?: number;
}

export interface REQ_EditarValorizacion {
  id_contacto_proveedor?: number | null;
  id_concesion: number;
  id_cuenta_bancaria?: number | null;
  id_cuenta_detraccion?: number | null;
  tipo_pago?: TipoPagoValorizacionCompra;
  porcentaje_igv?: number;
  porcentaje_detraccion?: number;
  detalles: REQ_ValorizacionDetalleItem[];
  anticipos?: REQ_ValorizacionAnticipoItem[];
  evidencias?: File[];
  evidencias_existentes?: IArchivo[];
  motivo_edicion?: string;
  fecha_hora_valorizacion?: string | null;
  monto_penalidad?: number;
  monto_flete?: number;
}

export interface REQ_AprobarValorizacion {
  id_cuenta_bancaria: number;
  id_cuenta_detraccion: number;
  tipo_pago: TipoPagoValorizacionCompra;
  anticipos?: REQ_ValorizacionAnticipoItem[];
  evidencias?: File[];
}

export interface REQ_AnularValorizacion {
  motivo_anulacion: string;
  tipo_eliminacion: "logica" | "fisica";
  evidencias_anulacion?: File[];
}
