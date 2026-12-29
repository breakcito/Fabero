import { api } from "../../../service/_api";
import type {
  CrearProgramacionRequest,
  ProgramacionFilters,
} from "./programar-recepcion.requests";
import type {
  ClienteCatalogItem,
  ConcesionProveedorItem,
  DespachoActivoItem,
  ProgramacionDetail,
  ProgramacionListItem,
  PuntoGuiaItem,
} from "./programar-recepcion.responses";

export interface ConfirmarProgramacionPayload {
  id_vehiculo?: number;
  id_tipo_vehiculo?: number;
  id_sucursal?: number;
  id_conductor?: number;
  id_empresa_transporte?: number;
  id_vehiculo_carreta?: number | null;
  observacion?: string;
  estado_ingreso?: string;
  tipo_ingreso?: string | null;
  proveedores?: number[];
  clientes?: number[];
  motivo?: string;
  evidencias?: File[];
  guias?: unknown[];
  guias_archivos?: Record<
    number,
    { guia_remitente?: File; guia_transportista?: File }
  >;
  guias_salida?: unknown[];
  guias_salida_archivos?: Record<
    number,
    { guia_remitente?: File; guia_transportista?: File }
  >;
}

const assertBusinessSuccess = (data: {
  success?: boolean;
  message?: string | null;
}): void => {
  if (data.success === false) {
    throw new Error(data.message || "Operación rechazada por el servidor.");
  }
};

const buildFormData = (payload: CrearProgramacionRequest): FormData => {
  const fd = new FormData();
  const appendIfDefined = (key: string, value: unknown): void => {
    if (value === null || value === undefined || value === "") return;
    fd.append(
      key,
      typeof value === "boolean" ? (value ? "1" : "0") : String(value),
    );
  };

  appendIfDefined("id_empresa_transporte", payload.id_empresa_transporte);
  appendIfDefined("id_vehiculo", payload.id_vehiculo);
  appendIfDefined("id_tipo_vehiculo", payload.id_tipo_vehiculo);
  appendIfDefined("id_conductor", payload.id_conductor);
  appendIfDefined("id_sucursal", payload.id_sucursal);
  appendIfDefined("id_vehiculo_carreta", payload.id_vehiculo_carreta);
  appendIfDefined("fecha_estimada_llegada", payload.fecha_estimada_llegada);
  appendIfDefined("observacion", payload.observacion);
  appendIfDefined("tipo_ingreso", payload.tipo_ingreso);
  appendIfDefined("id_despacho", payload.id_despacho);

  fd.append("proveedores", JSON.stringify(payload.proveedores ?? []));
  fd.append("clientes", JSON.stringify(payload.clientes ?? []));
  fd.append("guias", JSON.stringify(payload.guias ?? []));

  Object.entries(payload.guias_archivos ?? {}).forEach(([indice, archivos]) => {
    if (!archivos) return;
    if (archivos.guia_remitente instanceof File) {
      fd.append(
        `guias_archivos[${indice}][guia_remitente]`,
        archivos.guia_remitente,
      );
    }
    if (archivos.guia_transportista instanceof File) {
      fd.append(
        `guias_archivos[${indice}][guia_transportista]`,
        archivos.guia_transportista,
      );
    }
  });

  return fd;
};

export const ProgramarRecepcionService = {
  getProgramaciones: async (
    filtros: ProgramacionFilters = {},
  ): Promise<ProgramacionListItem[]> => {
    const { data } = await api.get("/programar-recepcion", {
      params: {
        estado_confirmacion: filtros.estado_confirmacion ?? undefined,
        solo_pendientes:
          filtros.solo_pendientes !== undefined
            ? filtros.solo_pendientes
              ? 1
              : 0
            : undefined,
        fecha_inicio: filtros.fecha_inicio ?? undefined,
        fecha_fin: filtros.fecha_fin ?? undefined,
      },
    });
    assertBusinessSuccess(data);
    return data.data;
  },

  getProgramacion: async (id: number): Promise<ProgramacionDetail> => {
    const { data } = await api.get(`/programar-recepcion/${id}`);
    assertBusinessSuccess(data);
    return data.data;
  },

  getDespachosActivos: async (): Promise<DespachoActivoItem[]> => {
    const { data } = await api.get("/programar-recepcion/despachos-activos");
    assertBusinessSuccess(data);
    return Array.isArray(data.data) ? data.data : [];
  },

  getClientes: async (): Promise<ClienteCatalogItem[]> => {
    const { data } = await api.get("/programar-recepcion/clientes");
    assertBusinessSuccess(data);
    return Array.isArray(data.data) ? data.data : [];
  },

  getPuntosOrigenProveedor: async (
    idProveedor: number,
  ): Promise<PuntoGuiaItem[]> => {
    const { data } = await api.get(
      `/programar-recepcion/proveedores/${idProveedor}/puntos-origen`,
    );
    assertBusinessSuccess(data);
    return Array.isArray(data.data) ? data.data : [];
  },

  getPuntosDestinoCliente: async (
    idCliente: number,
  ): Promise<PuntoGuiaItem[]> => {
    const { data } = await api.get(
      `/programar-recepcion/clientes/${idCliente}/puntos-destino`,
    );
    assertBusinessSuccess(data);
    return Array.isArray(data.data) ? data.data : [];
  },

  getConcesionesProveedor: async (
    idProveedor: number,
  ): Promise<ConcesionProveedorItem[]> => {
    const { data } = await api.get(
      `/programar-recepcion/proveedores/${idProveedor}/concesiones`,
    );
    assertBusinessSuccess(data);
    return Array.isArray(data.data) ? data.data : [];
  },

  crearProgramacion: async (
    payload: CrearProgramacionRequest,
  ): Promise<ProgramacionDetail> => {
    const fd = buildFormData(payload);

    const { data } = await api.post("/programar-recepcion", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    assertBusinessSuccess(data);
    return data.data;
  },

  actualizarProgramacion: async (
    id: number,
    payload: CrearProgramacionRequest,
  ): Promise<ProgramacionDetail> => {
    const fd = buildFormData(payload);
    fd.append("_method", "PUT");

    const { data } = await api.post(`/programar-recepcion/${id}`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    assertBusinessSuccess(data);
    return data.data;
  },

  confirmarProgramacion: async (
    id: number,
    payload: ConfirmarProgramacionPayload,
  ): Promise<ProgramacionDetail> => {
    const hayArchivosEvidencias = (payload.evidencias?.length ?? 0) > 0;
    const hayArchivosGuias = Object.values(payload.guias_archivos ?? {}).some(
      (arch) => Boolean(arch?.guia_remitente || arch?.guia_transportista),
    );
    const hayArchivosGuiasSalida = Object.values(
      payload.guias_salida_archivos ?? {},
    ).some((arch) => Boolean(arch?.guia_remitente || arch?.guia_transportista));
    const hayGuias = payload.guias !== undefined;
    const hayGuiasSalida = payload.guias_salida !== undefined;

    if (
      !hayArchivosEvidencias &&
      !hayArchivosGuias &&
      !hayArchivosGuiasSalida &&
      !hayGuias &&
      !hayGuiasSalida
    ) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { evidencias: _evidencias, motivo: _motivo, guias: _guias, guias_archivos: _guiasArchivos, guias_salida: _guiasSalida, guias_salida_archivos: _guiasSalidaArchivos, ...json } = payload;
      const { data } = await api.post(
        `/programar-recepcion/${id}/confirmar`,
        json,
      );
      assertBusinessSuccess(data);
      return data.data;
    }

    const formData = new FormData();
    const appendIfDefined = (key: string, value: unknown): void => {
      if (value === null || value === undefined || value === "") return;
      formData.append(key, String(value));
    };
    appendIfDefined("id_vehiculo", payload.id_vehiculo);
    appendIfDefined("id_tipo_vehiculo", payload.id_tipo_vehiculo);
    appendIfDefined("id_sucursal", payload.id_sucursal);
    appendIfDefined("id_conductor", payload.id_conductor);
    appendIfDefined("id_empresa_transporte", payload.id_empresa_transporte);
    appendIfDefined("id_vehiculo_carreta", payload.id_vehiculo_carreta);
    appendIfDefined("observacion", payload.observacion);
    appendIfDefined("estado_ingreso", payload.estado_ingreso);
    appendIfDefined("tipo_ingreso", payload.tipo_ingreso);
    if (payload.proveedores !== undefined) {
      formData.append("proveedores", JSON.stringify(payload.proveedores));
    }
    if (payload.clientes !== undefined) {
      formData.append("clientes", JSON.stringify(payload.clientes));
    }
    appendIfDefined("motivo", payload.motivo);
    payload.evidencias?.forEach((file) =>
      formData.append("evidencias[]", file),
    );
    if (payload.guias !== undefined) {
      formData.append("guias", JSON.stringify(payload.guias));
    }
    if (payload.guias_archivos) {
      Object.entries(payload.guias_archivos).forEach(([idx, archivos]) => {
        if (archivos?.guia_remitente) {
          formData.append(
            `guias_archivos[${idx}][guia_remitente]`,
            archivos.guia_remitente,
          );
        }
        if (archivos?.guia_transportista) {
          formData.append(
            `guias_archivos[${idx}][guia_transportista]`,
            archivos.guia_transportista,
          );
        }
      });
    }
    if (payload.guias_salida !== undefined) {
      formData.append("guias_salida", JSON.stringify(payload.guias_salida));
    }
    if (payload.guias_salida_archivos) {
      Object.entries(payload.guias_salida_archivos).forEach(
        ([idx, archivos]) => {
          if (archivos?.guia_remitente) {
            formData.append(
              `guias_salida_archivos[${idx}][guia_remitente]`,
              archivos.guia_remitente,
            );
          }
          if (archivos?.guia_transportista) {
            formData.append(
              `guias_salida_archivos[${idx}][guia_transportista]`,
              archivos.guia_transportista,
            );
          }
        },
      );
    }

    const { data } = await api.post(
      `/programar-recepcion/${id}/confirmar`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    assertBusinessSuccess(data);
    return data.data;
  },
};
