export interface DTO_RecepcionFicticia {
  id_vehiculo?: number | null;
  id_empresa_transporte?: number | null;
  id_tipo_vehiculo?: number | null;
  id_conductor?: number | null;
  id_sucursal?: number | null;
  id_empleado_registro?: number | null;
  id_empleado_autoriza?: number | null;
  fecha_hora_ingreso?: string | null;
  fecha_hora_salida?: string | null;
  id_vehiculo_carreta?: number | null;
}

export interface DTO_CrearParticion {
  recepcion?: DTO_RecepcionFicticia;
  peso_inicial?: number | null;
  fecha_hora_peso_inicial?: string | null;
  peso_final?: number | null;
  fecha_hora_peso_final?: string | null;
  peso_neto?: number | null;
  id_punto_origen?: number | null;
  numero_contacto?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
}

export interface DTO_PesoInicialParticion {
  peso_inicial: number;
  fecha_hora_peso_inicial: string;
}

export interface DTO_PesoFinalParticion {
  peso_final: number;
  fecha_hora_peso_final: string;
}

export interface DTO_UpdateParticion {
  peso_inicial?: number | null;
  peso_final?: number | null;
  peso_neto?: number | null;
  fecha_hora_peso_inicial?: string | null;
  fecha_hora_peso_final?: string | null;
  es_bloqueado?: boolean;
  estado?: string;
  con_codigo_temporal?: boolean;
  muestreo_confirmado?: boolean;
  id_punto_origen?: number | null;
  numero_contacto?: string | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  recepcion?: {
    id_vehiculo?: number | null;
    id_vehiculo_carreta?: number | null;
    id_conductor?: number | null;
    id_sucursal?: number | null;
    id_empresa_transporte?: number | null;
    id_tipo_vehiculo?: number | null;
    fecha_hora_ingreso?: string | null;
    fecha_hora_salida?: string | null;
  };
}

export interface DTO_UpdateLote {
  id_proveedor_minero?: number | null;
  id_cliente?: number | null;
  id_punto_origen?: number | null;
  guia_remitente?: string | null;
  guia_transportista?: string | null;
  tipo_producto?: string | null;
  tipo_mineral?: string | null;
  numero_contacto?: string | null;
  observaciones?: string | null;
  fecha_muestreo?: string | null;
  fecha_hora_peso_inicial?: string | null;
  fecha_hora_peso_final?: string | null;
  motivo?: string | null;
  recepcion?: {
    id_empresa_transporte?: number | null;
    id_vehiculo?: number | null;
    id_vehiculo_carreta?: number | null;
    id_conductor?: number | null;
    fecha_hora_ingreso?: string | null;
  };
}

export interface DTO_CambiarCorrelativoTicket {
  fecha: string;
  nuevo_numero_correlativo: number;
  motivo?: string | null;
}

export interface DTO_UpdateCapacidadVehiculo {
  capacidad: number;
}
