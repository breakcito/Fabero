export interface RES_LotePendiente {
  id_lote_mineral: number;
  lote_correlativo: string;
  lote_peso_neto: number;
  lote_peso_final: number;
  lote_peso_inicial: number | null;
  lote_fecha_peso_inicial: string | null;
  lote_fecha_peso_final: string | null;
  tiene_particion: number | boolean;
  particionado_desde_balanza?: boolean;
  es_recepcion_ficticia?: boolean;
  tipo_ingreso?: string | null;
  id_recepcion_unidad: number | null;
  id_vehiculo: number | null;
  vehiculo_placa: string | null;
  vehiculo_capacidad: number | null;
  excedente: number | null;
  id_ticket_balanza?: number | null;
  ticket_correlativo: string | null;
  ticket_numero_correlativo?: number | null;
  lote_fecha_creacion: string;
  // Estado de validación del lote.
  lote_esta_validado?: boolean;
  lote_id_empleado_valida?: number | null;
  lote_fecha_hora_validacion?: string | null;
  // Estado de valorización del lote.
  esta_valorizado: boolean;
  tiene_valorizacion_viva?: boolean;
  // Datos editables pre-valorización.
  id_proveedor_minero?: number | null;
  proveedor_razon_social?: string | null;
  id_cliente?: number | null;
  cliente_razon_social?: string | null;
  id_punto_origen?: number | null;
  punto_origen_direccion?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  numero_contacto?: string | null;
  observaciones?: string | null;
  fecha_muestreo?: string | null;
  id_empresa_transporte?: number | null;
  empresa_transporte_nombre?: string | null;
  id_conductor?: number | null;
  conductor_nombre?: string | null;
  id_vehiculo_carreta?: number | null;
  vehiculo_carreta_placa?: string | null;
  fecha_hora_ingreso?: string | null;
}

export interface RES_PuntoOrigen {
  id: number;
  id_proveedor: number | null;
  id_cliente: number | null;
  tipo: string | null;
  direccion: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  estado: string | null;
}

export interface RES_UsoTicket {
  id_ticket_balanza: number;
  tipo: string;
  codigo: string;
}

export interface RES_DisponibilidadTicket {
  correlativo: string;
  en_uso: boolean;
  usos: RES_UsoTicket[];
  siguiente_disponible: number;
}

export interface RES_CambioCorrelativoTicket {
  id_ticket_anterior: number;
  id_ticket_nuevo: number;
  correlativo_anterior: string;
  correlativo_nuevo: string;
  numero_anterior: number | null;
  numero_nuevo: number;
  fecha_nueva: string;
  sin_cambios: boolean;
  duplicados: RES_UsoTicket[];
}

export interface RES_ValidarLote {
  id_lote_mineral: number;
  lote_correlativo: string;
  lote_peso_neto: number;
  vehiculo_placa: string;
  vehiculo_capacidad: number;
  excedente: number;
  cantidad_particiones: number;
  suma_peso_neto_particiones: number;
  diferencia: number;
  puede_cerrar: boolean;
}

export interface RES_Particion {
  id: number;
  id_lote_mineral: number;
  id_ticket_balanza: number | null;
  id_recepcion_unidad: number | null;
  correlativo: string;
  particion: string;
  peso_inicial: number | null;
  fecha_hora_peso_inicial: string | null;
  peso_final: number | null;
  fecha_hora_peso_final: string | null;
  peso_neto: number | null;
  estado: string;
  es_bloqueado: boolean;
  ticket_correlativo?: string | null;
  ticket_numero_correlativo?: number | null;
  lote_esta_valorizado?: boolean;
  lote_particionado_desde_balanza?: boolean;
  lote_tiene_valorizacion_viva?: boolean;
  es_recepcion_ficticia?: boolean;
  tipo_ingreso?: string | null;
  id_cliente?: number | null;
  cliente_razon_social?: string | null;
  id_punto_origen?: number | null;
  punto_origen_direccion?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  numero_contacto?: string | null;
  fecha_muestreo?: string | null;
  id_vehiculo?: number | null;
  id_conductor?: number | null;
  id_sucursal?: number | null;
  id_empresa_transporte?: number | null;
  id_tipo_vehiculo?: number | null;
  id_proveedor_minero?: number | null;
  fecha_hora_ingreso?: string | null;
  fecha_hora_salida?: string | null;
  vehiculo_placa?: string | null;
  vehiculo_tara?: number | null;
  vehiculo_capacidad?: number | null;
  id_vehiculo_carreta?: number | null;
  vehiculo_carreta_placa?: string | null;
  proveedor_razon_social?: string | null;
  proveedor_ruc?: string | null;
  observaciones?: string | null;
  // Estado de validación de la partición.
  esta_validado?: boolean;
  id_empleado_valida?: number | null;
  fecha_hora_validacion?: string | null;
}

export interface RES_CerrarParticion {
  id_lote_mineral: number;
  cantidad_particiones: number;
  suma_peso_neto: number;
  peso_lote: number;
}

// --- Validación ---

export interface RES_EvaluacionParticion {
  id: number;
  particion: string;
  estado: string;
  cumple_pesos: boolean;
  cumple_fechas: boolean;
  cumple_recepcion: boolean;
  cumple: boolean;
  campos_faltantes: string[];
}

export interface RES_EvaluacionLote {
  lote_correlativo: string | null;
  peso_neto_lote: number;
  suma_pesos_netos: number;
  diferencia_suma: number;
  cumple_suma: boolean;
  particiones: Record<string, RES_EvaluacionParticion>;
  lote_cumple: boolean;
}

export interface RES_ResultadoValidarParticion {
  id: number;
  esta_validado: boolean;
  id_empleado_valida: number;
  fecha_hora_validacion: string;
  id_ticket_balanza?: number | null;
  ticket_correlativo?: string | null;
  es_bloqueado?: boolean;
}

export interface RES_ResultadoValidarLote {
  id_lote_mineral: number;
  evaluacion: RES_EvaluacionLote;
  particiones?: RES_Particion[];
}

export interface RES_LoteOmitido {
  id_lote_mineral: number;
  lote_correlativo: string | null;
  razones: string[];
}

export interface RES_ResultadoValidarLotes {
  validados: number[];
  omitidos: RES_LoteOmitido[];
  tickets_asignados?: Record<string, string | null>;
}
