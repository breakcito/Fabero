import type { RES_CambiosLog } from "../../../service/responses/_generic/cambios-log";
import type { IArchivo } from "../../../shared/interfaces/archivo";

export interface IEvidenciasPesaje {
  peso_inicial: IArchivo | null;
  peso_final: IArchivo | null;
}

export type EvidenciasPesajeData = IEvidenciasPesaje | IArchivo[] | null;

export const normalizarEvidenciasPesaje = (
  raw?: EvidenciasPesajeData,
): {
  peso_inicial: IArchivo | null;
  peso_final: IArchivo | null;
  extras: IArchivo[];
} => {
  if (!raw) {
    return { peso_inicial: null, peso_final: null, extras: [] };
  }
  if (Array.isArray(raw)) {
    return {
      peso_inicial: null,
      peso_final: null,
      extras: raw.filter(Boolean),
    };
  }
  return {
    peso_inicial: raw.peso_inicial ?? null,
    peso_final: raw.peso_final ?? null,
    extras: [],
  };
};

export const contarEvidenciasPesaje = (raw?: EvidenciasPesajeData): number => {
  const n = normalizarEvidenciasPesaje(raw);
  return (
    (n.peso_inicial ? 1 : 0) + (n.peso_final ? 1 : 0) + n.extras.length
  );
};

export const evidenciasPesajeAArray = (
  raw?: EvidenciasPesajeData,
): IArchivo[] => {
  const n = normalizarEvidenciasPesaje(raw);
  const lista: IArchivo[] = [];
  if (n.peso_inicial) lista.push(n.peso_inicial);
  if (n.peso_final) lista.push(n.peso_final);
  lista.push(...n.extras);
  return lista;
};

/**
 * Discriminador del tipo de fila:
 * - `LOTE_RECEPCION` → fila de `lote_mineral` pesado en una recepción (Bloque A).
 * - `PARTICION` → fila de `particion_lote_mineral` (partición de un lote pesado
 *   en balanza). Hereda del lote padre los datos no-peso y usa los de su unidad.
 * - `DISTRIBUCION_DETALLE` → fila de `distribucion_detalle` pesada en un despacho (Bloque B).
 */
export type TipoPesajeResumenBalanza =
  | "LOTE_RECEPCION"
  | "PARTICION"
  | "DISTRIBUCION_DETALLE";

/** Origen del despacho_detalle (sólo aplica al Bloque B). */
export type OrigenTipoResumenBalanza = "LOTE" | "BLENDING" | null;

/**
 * Valorización viva (Propuesta / Aprobado) que bloquea la edición del lote.
 * Si se valorizó una partición, el bloqueo alcanza a todo el lote padre.
 */
export interface RES_ValorizacionBloqueo {
  id: number;
  correlativo: string | null;
  estado: string;
  elemento_quimico: string | null;
}

export interface RES_ResumenBalanzaItem {
  /** Identificador sintético único para la fila ("L-<id_lote>" | "D-<id_dd>"). */
  id_row: string;

  /** Discriminador del tipo de fila. */
  tipo_pesaje: TipoPesajeResumenBalanza;

  /** Origen del item despachado. Siempre `LOTE` en filas LOTE_RECEPCION; `LOTE` o `BLENDING` en DISTRIBUCION_DETALLE. */
  origen_tipo: OrigenTipoResumenBalanza;

  // ── Identificación primaria ──
  id_recepcion_unidad: number;

  /** Presente sólo en filas LOTE_RECEPCION. */
  id_lote?: number | null;
  lote_correlativo?: string | null;
  lote_numero_correlativo?: number | null;

  /** Presentes sólo en filas DISTRIBUCION_DETALLE. */
  id_distribucion_detalle?: number | null;
  id_distribucion?: number | null;
  id_despacho?: number | null;
  id_despacho_detalle?: number | null;
  despacho_correlativo?: string | null;
  numero_particion?: number | null;
  /** Correlativo del lote origen (FB-...) o del blending origen (FBL-YY-NNN). */
  origen_correlativo?: string | null;
  id_lote_origen?: number | null;
  id_blending_origen?: number | null;

  // ── Datos de lote (sólo Bloque A) ──
  lote_numero_contacto?: string | null;
  lote_tipo_producto?: string;
  lote_tipo_mineral?: string;
  lote_evidencias?: EvidenciasPesajeData;
  lote_log_cambios?: RES_CambiosLog[] | null;
  lote_fecha_creacion?: string;

  // ── Pesos crudos ──
  /** Tara registrada en este pesaje (independiente del tipo de fila). */
  peso_tara?: number | null;
  /** Bruto registrado en este pesaje (independiente del tipo de fila). */
  peso_bruto?: number | null;
  /** Timestamp del pesaje TARA. Para LOTE (Recepción) = 2da pesada; para DESPACHO = 1ra pesada. */
  fecha_hora_peso_tara?: string | null;
  /** Timestamp del pesaje BRUTO. Para LOTE (Recepción) = 1ra pesada; para DESPACHO = 2da pesada. */
  fecha_hora_peso_bruto?: string | null;
  /** Neto (Bruto − Tara). Siempre presente cuando hay pesos. */
  peso_neto: number | null;

  /**
   * Aliases canónicos con el orden semántico de cada flujo.
   * - `peso_inicial`/`fecha_hora_peso_inicial` = la PRIMERA pesada del flujo (TARA en despacho, BRUTO en recepción).
   * - `peso_final`/`fecha_hora_peso_final` = la SEGUNDA pesada del flujo (BRUTO en despacho, TARA en recepción).
   * Mantener por compatibilidad con consumidores que asumen este orden.
   */
  peso_inicial: number | null;
  fecha_hora_peso_inicial: string | null;
  peso_final: number | null;
  fecha_hora_peso_final: string | null;

  /** Ticket de balanza asociado a esta fila (lote o distribucion_detalle). */
  id_ticket_balanza: number | null;
  ticket_correlativo?: string | null;

  // ── Tipo / estado ──
  tipo_ingreso: string;
  fecha_hora_ingreso: string;
  fecha_hora_inicio_pesaje?: string | null;
  fecha_hora_salida: string | null;
  id_vehiculo_carreta: number | null;
  vehiculo_carreta_placa: string | null;
  estado_pesaje: string;

  // ── Vehículo / Transporte ──
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  id_empresa_transporte: number | null;
  empresa_transporte_razon_social: string | null;
  id_tipo_vehiculo: number | null;
  tipo_vehiculo_nombre: string | null;

  // ── Proveedor / Cliente / Empresa / Punto de Origen ──
  /** Bloque A: del lote. Bloque B: del lote origen (si existe; null si viene de BLENDING). */
  id_proveedor: number | null;
  proveedor_razon_social: string | null;
  proveedor_nombre_recepcion?: string | null;
  id_cliente?: number | null;
  cliente_razon_social?: string | null;
  id_empresa?: number | null;
  empresa_razon_social?: string | null;
  id_punto_origen?: number | null;
  punto_origen_direccion?: string | null;

  // ── Conductor / Operador ──
  id_conductor: number | null;
  conductor_nombre_completo: string | null;
  conductor_dni: string | null;
  conductor_licencia: string | null;
  empleado_registro_nombre: string;

  // ── Observaciones ──
  observaciones?: string | null;

  // ── Particiones (filas tipo PARTICION) ──
  /** El lote proviene de una partición creada desde balanza. */
  particionado_desde_balanza?: boolean;
  /** El lote padre particionado ya fue finalizado (neto oficial sellado). */
  particion_finalizada?: boolean;
  /** Presentes sólo en filas PARTICION. */
  id_particion?: number | null;
  /** Letra de la partición (A, B, C...). */
  particion_letra?: string | null;
  /** Correlativo propio de la partición (`{correlativo_lote}-{letra}`). */
  particion_correlativo?: string | null;
  /** Evidencias propias de la partición. */
  particion_evidencias?: EvidenciasPesajeData;
  /** Peso neto agregado del lote padre (suma de sus particiones). */
  lote_peso_neto_total?: number | null;
  /** Cantidad de particiones activas del lote padre. */
  particiones_total?: number | null;

  // ── Bloqueo por valorización ──
  /** Valorización viva (Propuesta / Aprobado) del lote. Si existe, no es editable. */
  valorizacion?: RES_ValorizacionBloqueo | null;
}

export interface RES_ResumenBalanzaFiltrosMetadata {
  lotes: { id: number; correlativo: string }[];
  vehiculos: { id: number; placa?: string }[];
  condiciones_ingreso: string[];
}
