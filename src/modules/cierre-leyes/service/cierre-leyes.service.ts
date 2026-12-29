import { api } from "../../../service/_api";
import type { TipoOrigen } from "../../../shared/enums/_generic/tipo-origen";
import type {
  LoteSugeridoResponse,
  LoteCierreResponse,
  MuestraExternaResponse,
  MuestraAsociadaResponse,
  IArchivoDoc,
} from "./cierre-leyes.responses";
import type {
  AnalisisItemPayload,
  AnalisisDraftItem,
  CrearGrupoPayload,
  AgregarAnalisisGrupoPayload,
  GuardarValoresAnalisisPayload,
  GuardarLeyesCierreGrupoPayload,
  FiltrosLotesSugeridos,
  IniciarMuestraPayload,
} from "./cierre-leyes.requests";

export type {
  AnalisisItemPayload,
  AnalisisDraftItem,
  CrearGrupoPayload,
  AgregarAnalisisGrupoPayload,
  GuardarValoresAnalisisPayload,
  GuardarLeyesCierreGrupoPayload,
  FiltrosLotesSugeridos,
  IniciarMuestraPayload,
};

/**
 * POST de asociación de muestras externas a un grupo.
 *
 * El backend responde 4xx cuando la muestra y el grupo son de proveedores
 * distintos (regla de negocio). Axios lanza en ese caso, así que el mensaje
 * real hay que leerlo de `response.data.message`; si responde 200 con
 * `success: false` se lee del body.
 */
async function postAsociarMuestras(
  url: string,
  payload: unknown,
  fallback: string,
): Promise<{ lote: LoteCierreResponse | null; ids_muestras_asociadas: number[] }> {
  try {
    const { data } = await api.post(url, payload);
    if (data?.success === false) {
      throw new Error(data?.message || fallback);
    }
    return data.data;
  } catch (e) {
    const axiosLike = e as { response?: { data?: { message?: string } } };
    throw new Error(
      axiosLike.response?.data?.message ??
        (e instanceof Error && e.message ? e.message : fallback),
    );
  }
}

const appendAnalisisPayload = (
  formData: FormData,
  payload: {
    id_laboratorio?: number | null;
    asumido_por?: string;
    numero_ensayo?: number;
    tipo_origen?: TipoOrigen;
    documentos?: File[];
    analisis?: AnalisisItemPayload[];
  },
) => {
  if (payload.analisis && payload.analisis.length > 0) {
    payload.analisis.forEach((item, idx) => {
      if (item.id_laboratorio) {
        formData.append(`analisis[${idx}][id_laboratorio]`, String(item.id_laboratorio));
      }
      if (item.asumido_por) {
        formData.append(`analisis[${idx}][asumido_por]`, item.asumido_por);
      }
      if (item.numero_ensayo) {
        formData.append(`analisis[${idx}][numero_ensayo]`, String(item.numero_ensayo));
      }
      if (item.tipo_origen) {
        formData.append(`analisis[${idx}][tipo_origen]`, item.tipo_origen);
      }
      if (item.ley_oro !== null && item.ley_oro !== undefined) {
        formData.append(`analisis[${idx}][ley_oro]`, String(item.ley_oro));
      }
      if (item.ley_plata !== null && item.ley_plata !== undefined) {
        formData.append(`analisis[${idx}][ley_plata]`, String(item.ley_plata));
      }
      if (item.ley_humedad !== null && item.ley_humedad !== undefined) {
        formData.append(`analisis[${idx}][ley_humedad]`, String(item.ley_humedad));
      }
      if (item.ley_recuperacion !== null && item.ley_recuperacion !== undefined) {
        formData.append(`analisis[${idx}][ley_recuperacion]`, String(item.ley_recuperacion));
      }
      if (item.documentos && item.documentos.length > 0) {
        item.documentos.forEach((file) => {
          formData.append(`analisis[${idx}][documentos][]`, file);
        });
      }
    });
    return;
  }

  if (payload.id_laboratorio) formData.append("id_laboratorio", String(payload.id_laboratorio));
  if (payload.asumido_por) formData.append("asumido_por", payload.asumido_por);
  if (payload.numero_ensayo) formData.append("numero_ensayo", String(payload.numero_ensayo));
  if (payload.tipo_origen) formData.append("tipo_origen", payload.tipo_origen);
  if (payload.documentos && payload.documentos.length > 0) {
    payload.documentos.forEach((file) => formData.append("documentos[]", file));
  }
};

export const CierreLeyesService = {
  getLotesSugeridos: async (filtros?: FiltrosLotesSugeridos): Promise<LoteSugeridoResponse[]> => {
    const params = new URLSearchParams();
    if (filtros?.estado && filtros.estado !== "Todos") {
      params.append("estado", filtros.estado);
    }
    if (filtros?.fechaInicio) {
      params.append("fecha_inicio", filtros.fechaInicio);
    }
    if (filtros?.fechaFin) {
      params.append("fecha_fin", filtros.fechaFin);
    }
    const qs = params.toString();
    const url = qs ? `/cierre-leyes/lotes-sugeridos?${qs}` : "/cierre-leyes/lotes-sugeridos";
    const { data } = await api.get(url);
    return data.data;
  },

  getLotesCierre: async (filtros?: FiltrosLotesSugeridos): Promise<LoteCierreResponse[]> => {
    const params = new URLSearchParams();
    if (filtros?.estado && filtros.estado !== "Todos") {
      params.append("estado", filtros.estado);
    }
    if (filtros?.fechaInicio) {
      params.append("fecha_inicio", filtros.fechaInicio);
    }
    if (filtros?.fechaFin) {
      params.append("fecha_fin", filtros.fechaFin);
    }
    const qs = params.toString();
    const url = qs ? `/cierre-leyes/lotes?${qs}` : "/cierre-leyes/lotes";
    const { data } = await api.get(url);
    return data.data;
  },

  crearGrupo: async (
    payload: CrearGrupoPayload,
  ): Promise<{ id: number; lote?: LoteCierreResponse | null }> => {
    const formData = new FormData();
    if (payload.id_lote_mineral) formData.append("id_lote_mineral", String(payload.id_lote_mineral));
    if (payload.id_muestra_externa) formData.append("id_muestra_externa", String(payload.id_muestra_externa));
    formData.append("nombre", payload.nombre);
    appendAnalisisPayload(formData, payload);

    const { data } = await api.post("/cierre-leyes/grupos", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  agregarAnalisisGrupo: async (
    idGrupo: number,
    payload: AgregarAnalisisGrupoPayload,
  ): Promise<{ id: number; ids: number[]; lote: LoteCierreResponse | null }> => {
    const formData = new FormData();
    appendAnalisisPayload(formData, payload);

    const { data } = await api.post(`/cierre-leyes/grupos/${idGrupo}/analisis`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  guardarValoresAnalisis: async (
    idAnalisis: number,
    payload: GuardarValoresAnalisisPayload,
  ): Promise<{ lote: LoteCierreResponse | null; muestra: MuestraExternaResponse | null }> => {
    const { data } = await api.post(`/cierre-leyes/analisis/${idAnalisis}/guardar`, payload);
    return data.data;
  },

  guardarLeyesCierreGrupo: async (
    idGrupo: number,
    payload: GuardarLeyesCierreGrupoPayload,
  ): Promise<{ lote: LoteCierreResponse | null }> => {
    const { data } = await api.post(`/cierre-leyes/grupos/${idGrupo}/leyes-cierre`, payload);
    return data.data;
  },

  subirDocumentosAnalisis: async (
    idAnalisis: number,
    archivos: File[],
  ): Promise<{
    documentos: IArchivoDoc[];
    lote: LoteCierreResponse | null;
    muestra: MuestraExternaResponse | null;
  }> => {
    const formData = new FormData();
    for (const f of archivos) {
      formData.append("documentos[]", f);
    }
    const { data } = await api.post(`/cierre-leyes/analisis/${idAnalisis}/documentos`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  eliminarAnalisis: async (
    idAnalisis: number,
  ): Promise<{ lote: LoteCierreResponse | null; muestra: MuestraExternaResponse | null }> => {
    const { data } = await api.delete(`/cierre-leyes/analisis/${idAnalisis}`);
    return data.data;
  },

  /**
   * Eliminación FÍSICA de una muestra externa (con todos sus ensayos).
   */
  eliminarMuestraExterna: async (
    idMuestraExterna: number,
  ): Promise<{ id_muestra_externa: number; lotes: LoteCierreResponse[] }> => {
    const { data } = await api.delete(
      `/cierre-leyes/muestras-externas/${idMuestraExterna}`,
    );
    if (data?.success === false) {
      throw new Error(data.message || "No se pudo eliminar la muestra externa.");
    }
    return data.data;
  },

  confirmarLote: async (
    idLote: number,
    conValorComercial: boolean,
  ): Promise<{ lote: LoteCierreResponse | null }> => {
    const { data } = await api.post(`/cierre-leyes/lotes/${idLote}/cerrar`, {
      con_valor_comercial: conValorComercial,
    });
    return data.data;
  },

  actualizarFechaMuestreo: async (
    idLote: number,
    fechaMuestreo: string | null,
  ): Promise<{ id: number; fecha_muestreo: string | null }> => {
    const { data } = await api.put(`/cierre-leyes/lotes/${idLote}/fecha-muestreo`, {
      fecha_muestreo: fechaMuestreo || null,
    });
    if (data?.success === false) {
      throw new Error(data.message || "No se pudo actualizar la fecha de muestreo.");
    }
    return data.data;
  },

  getMuestrasExternas: async (): Promise<MuestraExternaResponse[]> => {
    const { data } = await api.get("/cierre-leyes/muestras-externas");
    return data.data;
  },

  iniciarMuestraExterna: async (
    payload: IniciarMuestraPayload,
  ): Promise<{ id: number; id_muestra_externa: number; muestra: MuestraExternaResponse | null }> => {
    const formData = new FormData();
    if (payload.codigo_cliente) formData.append("codigo_cliente", payload.codigo_cliente);
    if (payload.nombre) formData.append("nombre", payload.nombre);
    if (payload.id_proveedor) formData.append("id_proveedor", String(payload.id_proveedor));
    if (payload.proveedor_nombre) formData.append("proveedor_nombre", payload.proveedor_nombre);
    if (payload.fecha) formData.append("fecha", payload.fecha);
    appendAnalisisPayload(formData, payload);

    const { data } = await api.post("/cierre-leyes/muestras-externas/iniciar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  agregarAnalisisMuestraExterna: async (
    idMuestraExterna: number,
    payload: AgregarAnalisisGrupoPayload,
  ): Promise<{ id: number; ids: number[]; muestra: MuestraExternaResponse | null }> => {
    const formData = new FormData();
    appendAnalisisPayload(formData, payload);

    const { data } = await api.post(`/cierre-leyes/muestras-externas/${idMuestraExterna}/analisis`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  asociarMuestraAGrupo: async (
    idMuestraExterna: number,
    idGrupo: number,
  ): Promise<{ lote: LoteCierreResponse | null; ids_muestras_asociadas: number[] }> => {
    return postAsociarMuestras(
      `/cierre-leyes/muestras-externas/${idMuestraExterna}/asociar`,
      { id_grupo_analisis: idGrupo },
      "No se pudo asociar la muestra al grupo."
    );
  },

  asociarMuestrasMultiplesAGrupo: async (
    idsMuestraExterna: number[],
    idGrupo: number,
  ): Promise<{ lote: LoteCierreResponse | null; ids_muestras_asociadas: number[] }> => {
    return postAsociarMuestras(
      `/cierre-leyes/muestras-externas/asociar-multiple`,
      {
        ids_muestra_externa: idsMuestraExterna,
        id_grupo_analisis: idGrupo,
      },
      "No se pudieron asociar las muestras al grupo."
    );
  },

  getMuestrasAsociadasPorGrupo: async (idGrupo: number): Promise<MuestraAsociadaResponse[]> => {
    const { data } = await api.get(`/cierre-leyes/muestras-externas/asociadas-por-grupo`, {
      params: { id_grupo_analisis: idGrupo },
    });
    return data.data;
  },
};
