import { api } from "../../../service/_api";
import type { IRespuesta } from "../../../shared/interfaces/_response";
import type {
  REQ_AnularComprobante,
  REQ_AnularNotaComprobante,
  REQ_AnularPago,
  REQ_AprobarComprobante,
  REQ_CrearComprobante,
  REQ_EditarComprobanteCompra,
  REQ_FiltroComprobantes,
  REQ_GestionarEvidenciasComprobante,
  REQ_RegistrarNotaComprobante,
  REQ_RegistrarPago,
} from "./contabilidad-compra.requests";
import type {
  RES_ComprobanteCompra,
  RES_ComprobanteNota,
  RES_PagoComprobante,
} from "./contabilidad-compra.responses";

const basePath = "/contabilidad-compra";

export const ContabilidadCompraService = {
  listarComprobantes: async (
    filters?: REQ_FiltroComprobantes,
  ): Promise<IRespuesta<RES_ComprobanteCompra[]>> => {
    const { data } = await api.get<IRespuesta<RES_ComprobanteCompra[]>>(
      `${basePath}/comprobantes`,
      { params: filters },
    );
    return data;
  },

  obtenerComprobante: async (
    id: number,
  ): Promise<IRespuesta<RES_ComprobanteCompra>> => {
    const { data } = await api.get<IRespuesta<RES_ComprobanteCompra>>(
      `${basePath}/comprobantes/${id}`,
    );
    return data;
  },

  crearComprobante: async (
    payload: REQ_CrearComprobante,
  ): Promise<IRespuesta<RES_ComprobanteCompra>> => {
    const formData = new FormData();
    formData.append("id_valorizacion_compra", String(payload.id_valorizacion_compra));
    formData.append("serie", payload.serie);
    formData.append("numero", payload.numero);
    formData.append("fecha_emision", payload.fecha_emision);
    if (payload.porcentaje_igv != null) {
      formData.append("porcentaje_igv", String(payload.porcentaje_igv));
    }
    if (payload.porcentaje_detraccion != null) {
      formData.append("porcentaje_detraccion", String(payload.porcentaje_detraccion));
    }
    if (payload.tipo_cambio_venta != null) {
      formData.append("tipo_cambio_venta", String(payload.tipo_cambio_venta));
    }
    if (payload.es_al_contado != null) {
      formData.append("es_al_contado", payload.es_al_contado ? "1" : "0");
    }
    if (payload.es_al_credito != null) {
      formData.append("es_al_credito", payload.es_al_credito ? "1" : "0");
    }
    if (payload.plazo_credito != null) {
      formData.append("plazo_credito", String(payload.plazo_credito));
    }
    if (payload.plazo_credito_periodo) {
      formData.append("plazo_credito_periodo", payload.plazo_credito_periodo);
    }
    if (payload.total_cuotas != null) {
      formData.append("total_cuotas", String(payload.total_cuotas));
    }
    if (payload.metodo_pago) {
      formData.append("metodo_pago", payload.metodo_pago);
    }
    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) => {
        formData.append("evidencias[]", file);
      });
    }
    const { data } = await api.post<IRespuesta<RES_ComprobanteCompra>>(
      `${basePath}/comprobantes`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  /**
   * Gestionar las evidencias de un comprobante: agrega archivos nuevos y/o
   * elimina los existentes (por su `path_relativo`).
   *
   * Se envía por POST con `_method=PUT` porque el cuerpo es multipart y el
   * navegador no puede emitir PUT con FormData de forma nativa.
   */
  gestionarEvidencias: async (
    id: number,
    payload: REQ_GestionarEvidenciasComprobante,
  ): Promise<IRespuesta<RES_ComprobanteCompra>> => {
    const formData = new FormData();
    formData.append("_method", "PUT");
    (payload.eliminar ?? []).forEach((path) => {
      formData.append("eliminar[]", path);
    });
    (payload.evidencias ?? []).forEach((file) => {
      formData.append("evidencias[]", file);
    });

    const { data } = await api.post<IRespuesta<RES_ComprobanteCompra>>(
      `${basePath}/comprobantes/${id}/evidencias`,
      formData,
    );
    return data;
  },

  editarComprobante: async (
    id: number,
    payload: REQ_EditarComprobanteCompra,
  ): Promise<IRespuesta<RES_ComprobanteCompra>> => {
    const { data } = await api.put<IRespuesta<RES_ComprobanteCompra>>(
      `${basePath}/comprobantes/${id}`,
      payload,
    );
    return data;
  },

  aprobarComprobante: async (
    id: number,
    payload: REQ_AprobarComprobante,
  ): Promise<IRespuesta<RES_ComprobanteCompra>> => {
    const { data } = await api.post<IRespuesta<RES_ComprobanteCompra>>(
      `${basePath}/comprobantes/${id}/aprobar`,
      payload,
    );
    return data;
  },

  anularComprobante: async (
    id: number,
    payload: REQ_AnularComprobante,
  ): Promise<IRespuesta<RES_ComprobanteCompra>> => {
    const formData = new FormData();
    formData.append("motivo", payload.motivo);
    if (payload.codigo_nota) {
      formData.append("codigo_nota", payload.codigo_nota);
    }
    if (payload.fecha_emision_nota) {
      formData.append("fecha_emision_nota", payload.fecha_emision_nota);
    }
    if (payload.documentos_nota && payload.documentos_nota.length > 0) {
      payload.documentos_nota.forEach((file) => {
        formData.append("documentos_nota[]", file);
      });
    }
    const { data } = await api.post<IRespuesta<RES_ComprobanteCompra>>(
      `${basePath}/comprobantes/${id}/anular`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  listarPagos: async (
    idComprobante: number,
  ): Promise<IRespuesta<RES_PagoComprobante[]>> => {
    const { data } = await api.get<IRespuesta<RES_PagoComprobante[]>>(
      `${basePath}/comprobantes/${idComprobante}/pagos`,
    );
    return data;
  },

  registrarPago: async (
    idComprobante: number,
    payload: REQ_RegistrarPago,
  ): Promise<IRespuesta<RES_PagoComprobante>> => {
    const formData = new FormData();
    if (payload.id_cuenta_bancaria_empresa != null) {
      formData.append("id_cuenta_bancaria_empresa", String(payload.id_cuenta_bancaria_empresa));
    }
    if (payload.id_cuenta_bancaria_proveedor != null) {
      formData.append("id_cuenta_bancaria_proveedor", String(payload.id_cuenta_bancaria_proveedor));
    }
    formData.append("es_para_detraccion", payload.es_para_detraccion ? "1" : "0");
    formData.append("medio_pago", payload.medio_pago);
    formData.append("monto_pagado", String(payload.monto_pagado));
    if (payload.fecha_hora_pago) {
      formData.append("fecha_hora_pago", payload.fecha_hora_pago);
    }
    if (payload.numero_operacion) {
      formData.append("numero_operacion", payload.numero_operacion);
    }
    if (payload.observacion) {
      formData.append("observacion", payload.observacion);
    }
    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) => {
        formData.append("evidencias[]", file);
      });
    }
    const { data } = await api.post<IRespuesta<RES_PagoComprobante>>(
      `${basePath}/comprobantes/${idComprobante}/pagos`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  anularPago: async (
    idPago: number,
    payload: REQ_AnularPago,
  ): Promise<IRespuesta<RES_PagoComprobante>> => {
    const formData = new FormData();
    formData.append("motivo", payload.motivo);
    if (payload.evidencias_anulacion && payload.evidencias_anulacion.length > 0) {
      payload.evidencias_anulacion.forEach((file) => {
        formData.append("evidencias_anulacion[]", file);
      });
    }
    const { data } = await api.post<IRespuesta<RES_PagoComprobante>>(
      `${basePath}/pagos/${idPago}/anular`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  listarNotas: async (
    idComprobante: number,
  ): Promise<IRespuesta<RES_ComprobanteNota[]>> => {
    const { data } = await api.get<IRespuesta<RES_ComprobanteNota[]>>(
      `${basePath}/comprobantes/${idComprobante}/notas`,
    );
    return data;
  },

  registrarNota: async (
    idComprobante: number,
    payload: REQ_RegistrarNotaComprobante,
  ): Promise<IRespuesta<{ nota: RES_ComprobanteNota; comprobante: RES_ComprobanteCompra }>> => {
    const formData = new FormData();
    formData.append("tipo", payload.tipo);
    formData.append("monto", String(payload.monto ?? 0));
    formData.append("motivo", payload.motivo);
    formData.append("fecha_emision", payload.fecha_emision);
    if (payload.sentido) {
      formData.append("sentido", payload.sentido);
    }
    if (payload.codigo_nota) {
      formData.append("codigo_nota", payload.codigo_nota);
    }
    if (payload.serie) {
      formData.append("serie", payload.serie);
    }
    if (payload.numero) {
      formData.append("numero", payload.numero);
    }
    if (payload.fecha_emision_comprobante) {
      formData.append("fecha_emision_comprobante", payload.fecha_emision_comprobante);
    }
    if (payload.tipo_cambio_venta != null) {
      formData.append("tipo_cambio_venta", String(payload.tipo_cambio_venta));
    }
    if (payload.motivo_refacturacion) {
      formData.append("motivo_refacturacion", payload.motivo_refacturacion);
    }
    if (payload.documentos && payload.documentos.length > 0) {
      payload.documentos.forEach((file) => {
        formData.append("documentos[]", file);
      });
    }
    const { data } = await api.post<
      IRespuesta<{ nota: RES_ComprobanteNota; comprobante: RES_ComprobanteCompra }>
    >(`${basePath}/comprobantes/${idComprobante}/notas`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  anularNota: async (
    idNota: number,
    payload: REQ_AnularNotaComprobante,
  ): Promise<IRespuesta<{ nota: RES_ComprobanteNota; comprobante: RES_ComprobanteCompra }>> => {
    const { data } = await api.post<
      IRespuesta<{ nota: RES_ComprobanteNota; comprobante: RES_ComprobanteCompra }>
    >(`${basePath}/notas/${idNota}/anular`, payload);
    return data;
  },
};