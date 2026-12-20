import { api } from "../../../service/_api";
import type { IRespuesta } from "../../../shared/interfaces/_response";
import type {
  RES_LoteDisponibleValorizacion,
  RES_ValorizacionCompra,
} from "./valorizacion-compra.responses";
import type {
  REQ_FiltroValorizaciones,
  REQ_CrearValorizacion,
  REQ_EditarValorizacion,
  REQ_AnularValorizacion,
  REQ_AprobarValorizacion,
} from "./valorizacion-compra.requests";

const basePath = "/valorizacion-compra";

export const ValorizacionCompraService = {
  listarValorizaciones: async (
    filters?: REQ_FiltroValorizaciones,
  ): Promise<IRespuesta<RES_ValorizacionCompra[]>> => {
    const { data } = await api.get<IRespuesta<RES_ValorizacionCompra[]>>(
      basePath,
      { params: filters },
    );
    return data;
  },

  listarLotesDisponibles: async (
    idProveedor: number,
    idValorizacion?: number,
  ): Promise<RES_LoteDisponibleValorizacion[]> => {
    const params: Record<string, number> = { id_proveedor: idProveedor };
    if (idValorizacion) {
      params.id_valorizacion = idValorizacion;
    }
    const { data } = await api.get<RES_LoteDisponibleValorizacion[]>(
      "/aux/lotes-disponibles-valorizacion",
      { params },
    );
    return Array.isArray(data) ? data : [];
  },

  obtenerValorizacion: async (
    id: number,
  ): Promise<IRespuesta<RES_ValorizacionCompra>> => {
    const { data } = await api.get<IRespuesta<RES_ValorizacionCompra>>(
      `${basePath}/${id}`,
    );
    return data;
  },

  crearValorizacion: async (
    payload: REQ_CrearValorizacion,
  ): Promise<IRespuesta<RES_ValorizacionCompra>> => {
    const formData = new FormData();
    formData.append("id_proveedor_minero", String(payload.id_proveedor_minero));
    if (payload.id_contacto_proveedor != null) {
      formData.append("id_contacto_proveedor", String(payload.id_contacto_proveedor));
    }
    formData.append("id_concesion", String(payload.id_concesion));
    if (payload.id_cuenta_bancaria != null) {
      formData.append("id_cuenta_bancaria", String(payload.id_cuenta_bancaria));
    }
    if (payload.id_cuenta_detraccion != null) {
      formData.append("id_cuenta_detraccion", String(payload.id_cuenta_detraccion));
    }
    if (payload.tipo_pago) {
      formData.append("tipo_pago", payload.tipo_pago);
    }
    if (payload.porcentaje_igv != null) {
      formData.append("porcentaje_igv", String(payload.porcentaje_igv));
    }
    if (payload.porcentaje_detraccion != null) {
      formData.append("porcentaje_detraccion", String(payload.porcentaje_detraccion));
    }
    formData.append("detalles", JSON.stringify(payload.detalles));
    formData.append("anticipos", JSON.stringify(payload.anticipos ?? []));
    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) => {
        formData.append("evidencias[]", file);
      });
    }
    if (payload.fecha_hora_valorizacion) {
      formData.append("fecha_hora_valorizacion", payload.fecha_hora_valorizacion);
    }
    const { data } = await api.post<IRespuesta<RES_ValorizacionCompra>>(
      `${basePath}`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return data;
  },

  clonarValorizacion: async (
    id: number,
  ): Promise<IRespuesta<RES_ValorizacionCompra>> => {
    const { data } = await api.post<IRespuesta<RES_ValorizacionCompra>>(
      `${basePath}/${id}/clonar`,
    );
    return data;
  },

  editarValorizacion: async (
    id: number,
    payload: REQ_EditarValorizacion,
  ): Promise<IRespuesta<RES_ValorizacionCompra>> => {
    const formData = new FormData();
    formData.append("_method", "PUT");
    if (payload.id_contacto_proveedor != null) {
      formData.append("id_contacto_proveedor", String(payload.id_contacto_proveedor));
    }
    formData.append("id_concesion", String(payload.id_concesion));
    if (payload.id_cuenta_bancaria != null) {
      formData.append("id_cuenta_bancaria", String(payload.id_cuenta_bancaria));
    }
    if (payload.id_cuenta_detraccion != null) {
      formData.append("id_cuenta_detraccion", String(payload.id_cuenta_detraccion));
    }
    if (payload.tipo_pago) {
      formData.append("tipo_pago", payload.tipo_pago);
    }
    if (payload.porcentaje_igv != null) {
      formData.append("porcentaje_igv", String(payload.porcentaje_igv));
    }
    if (payload.porcentaje_detraccion != null) {
      formData.append("porcentaje_detraccion", String(payload.porcentaje_detraccion));
    }
    formData.append("detalles", JSON.stringify(payload.detalles));
    formData.append("anticipos", JSON.stringify(payload.anticipos ?? []));
    formData.append(
      "evidencias_existentes",
      JSON.stringify(payload.evidencias_existentes ?? []),
    );
    if (payload.motivo_edicion) {
      formData.append("motivo_edicion", payload.motivo_edicion);
    }
    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) => {
        formData.append("evidencias[]", file);
      });
    }
    if (payload.fecha_hora_valorizacion) {
      formData.append("fecha_hora_valorizacion", payload.fecha_hora_valorizacion);
    }
    const { data } = await api.post<IRespuesta<RES_ValorizacionCompra>>(
      `${basePath}/${id}`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return data;
  },

  aprobarValorizacion: async (
    id: number,
    payload: REQ_AprobarValorizacion,
  ): Promise<IRespuesta<RES_ValorizacionCompra>> => {
    const formData = new FormData();
    formData.append("id_cuenta_bancaria", String(payload.id_cuenta_bancaria));
    formData.append("id_cuenta_detraccion", String(payload.id_cuenta_detraccion));
    formData.append("tipo_pago", payload.tipo_pago);
    formData.append("anticipos", JSON.stringify(payload.anticipos ?? []));
    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) => {
        formData.append("evidencias[]", file);
      });
    }
    const { data } = await api.post<IRespuesta<RES_ValorizacionCompra>>(
      `${basePath}/${id}/aprobar`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return data;
  },

  solicitarOc: async (id: number): Promise<IRespuesta<RES_ValorizacionCompra>> => {
    const { data } = await api.post<IRespuesta<RES_ValorizacionCompra>>(
      `${basePath}/${id}/solicitar-oc`,
    );
    return data;
  },

  anularValorizacion: async (
    id: number,
    payload: REQ_AnularValorizacion,
  ): Promise<IRespuesta<RES_ValorizacionCompra | null>> => {
    const formData = new FormData();
    formData.append("motivo_anulacion", payload.motivo_anulacion);
    formData.append("tipo_eliminacion", payload.tipo_eliminacion);
    if (payload.evidencias_anulacion && payload.evidencias_anulacion.length > 0) {
      payload.evidencias_anulacion.forEach((file) => {
        formData.append("evidencias_anulacion[]", file);
      });
    }
    const { data } = await api.post<IRespuesta<RES_ValorizacionCompra | null>>(
      `${basePath}/${id}/anular`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return data;
  },
};
