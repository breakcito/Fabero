import type { IArchivo } from "../../../shared/interfaces/archivo";
import type { IGuiaRecepcion } from "../../../shared/interfaces/guia-recepcion";
import type { EstadoSalida } from "../../../shared/enums/_generic/estado-salida";

export type EmisorGuia = "Empresa" | "Proveedor" | "Cliente";
export type MomentoGuia = "Entrada" | "Salida";

/**
 * Guía unificada (tabla `guia`) compatible con el contrato `IGuiaRecepcion`.
 */
export interface IGuiaUnificada extends IGuiaRecepcion {
  id?: number | null;
  momento?: MomentoGuia;
  emisor?: EmisorGuia;
  id_empresa_emisora?: number | null;
  id_cliente_emisor?: number | null;
  id_proveedor_emisor?: number | null;
}

/**
 * Registro de salida de una unidad.
 * Las guías de salida se persisten en la tabla unificada `guia` (`momento = 'Salida'`).
 */
export interface DTO_RegistrarSalida {
  estado_salida: EstadoSalida | string;
  observacion_salida?: string;
  guias_salida?: IGuiaUnificada[];
  guias_archivos?: Record<
    number,
    { guia_remitente?: File; guia_transportista?: File }
  >;
  evidencias?: File[];
}

export interface DTO_EditarObservacionEvidencias {
  observacion?: string | null;
  observacion_salida?: string | null;
  motivo?: string | null;
  evidencias_existentes?: IArchivo[];
  evidencias?: File[];
}

/**
 * Edición de campos puntuales de una recepción de unidad.
 * Permitido mientras `estado_pesaje === 'Sin Pesar'` y no existan lotes ni
 * distribuciones pesados. `tipo_ingreso` nunca se modifica desde vigilancia.
 */
export interface DTO_ActualizarCampos {
  campos: {
    id_vehiculo?: number | null;
    id_tipo_vehiculo?: number | null;
    id_vehiculo_carreta?: number | null;
    id_empresa_transporte?: number | null;
    id_conductor?: number | null;
    observacion?: string | null;
    observacion_salida?: string | null;
    estado_ingreso?: EstadoSalida | string | null;
    estado_salida?: EstadoSalida | string | null;
    fecha_hora_ingreso?: string | null;
    fecha_hora_salida?: string | null;
    proveedores?: number[];
    clientes?: number[];
  };
  motivo?: string | null;
}

export interface CrearRecepcionRequest {
  id_vehiculo?: number;
  placa?: string;
  id_empresa_transporte: number;
  id_tipo_vehiculo?: number;
  id_conductor: number;
  tipo_ingreso?: string | null;
  proveedores?: number[];
  clientes?: number[];
  guias?: IGuiaUnificada[];
  guias_archivos?: Record<
    number,
    { guia_remitente?: File; guia_transportista?: File }
  >;
  guias_salida?: IGuiaUnificada[];
  guias_salida_archivos?: Record<
    number,
    { guia_remitente?: File; guia_transportista?: File }
  >;
  guia_remitente_file?: File;
  guia_transportista_file?: File;
  /**
   * Estado de la unidad al ingresar a planta: "Con Carga" o "Vacío".
   */
  estado_ingreso?: EstadoSalida | string;
  /** Fecha y hora de ingreso (YYYY-MM-DD HH:MM:SS o YYYY-MM-DDTHH:MM). */
  fecha_hora_ingreso?: string;
  /** Indica si la unidad ya salió al momento del registro. */
  ya_salio?: boolean;
  /** Fecha y hora de salida cuando `ya_salio === true`. */
  fecha_hora_salida?: string;
  /** Estado de la unidad al salir cuando `ya_salio === true`. */
  estado_salida?: EstadoSalida | string;
  /** Observación de salida cuando `ya_salio === true`. */
  observacion_salida?: string;
  id_vehiculo_carreta?: number | null;
  observacion?: string;
  evidencias?: File[];
  id_sucursal?: number;
  id_motivo_ingreso?: number;
  vehiculos?: {
    id?: number;
    placa: string;
    cantidad_personas: number;
    archivos?: File[];
  }[];
  visitantes?: {
    nombre: string;
    apellido?: string;
    dni?: string;
    telefono?: string;
    es_conductor?: boolean;
    id_visita_vehiculo?: number;
    foto_documento?: File[];
  }[];
}

export interface RecepcionFilters {
  fecha_inicio?: string;
  fecha_fin?: string;
  placa?: string;
  id_empresa_transporte?: number;
}

export interface CrearVisitaVehiculoRequest {
  id_recepcion_visita: number;
  placa: string;
  cantidad_personas: number;
  archivos?: File[];
}

export interface ConfirmarVisitaPayload {
  id_recepcion_unidad: number;
  id_motivo_ingreso: number;
  observacion?: string;
  evidencias?: File[];
  vehiculos?: {
    id?: number;
    placa: string;
    cantidad_personas: number;
    archivos?: File[];
  }[];
  visitantes: {
    nombre: string;
    apellido?: string;
    dni?: string;
    telefono?: string;
    es_conductor?: boolean;
    id_visita_vehiculo?: number;
    foto_documento?: File[];
  }[];
}
