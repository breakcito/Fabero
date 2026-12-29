import { api } from "../../../service/_api";
import type {
  ConfirmarVisitaPayload,
  CrearRecepcionRequest,
  CrearVisitaVehiculoRequest,
  DTO_ActualizarCampos,
  DTO_EditarObservacionEvidencias,
  DTO_RegistrarSalida,
  IGuiaUnificada,
  MomentoGuia,
  RecepcionFilters,
} from "./recepcion-unidades.requests";
import type {
  IClienteRecepcion,
  ProgramacionVisitaPayload,
  RecepcionUnidadResponse,
  VisitaVehiculoResponse,
} from "./recepcion-unidades.responses";
import type { IRespuesta } from "../../../shared/interfaces/_response";
import type { IProveedorRecepcion } from "../../../shared/interfaces/guia-recepcion";

const assertBusinessSuccess = (data: {
  success?: boolean;
  message?: string | null;
}): void => {
  if (data.success === false) {
    throw new Error(data.message || "Operación rechazada por el servidor.");
  }
};

const appendIfDefined = (fd: FormData, key: string, value: unknown): void => {
  if (value === null || value === undefined || value === "") return;
  fd.append(key, String(value));
};

const appendGuiasArchivos = (
  fd: FormData,
  guiasArchivos?: Record<
    number,
    { guia_remitente?: File; guia_transportista?: File }
  >,
  fieldPrefix = "guias_archivos",
): void => {
  Object.entries(guiasArchivos ?? {}).forEach(([indice, archivos]) => {
    if (archivos.guia_remitente) {
      fd.append(
        `${fieldPrefix}[${indice}][guia_remitente]`,
        archivos.guia_remitente,
      );
    }
    if (archivos.guia_transportista) {
      fd.append(
        `${fieldPrefix}[${indice}][guia_transportista]`,
        archivos.guia_transportista,
      );
    }
  });
};

export const RecepcionUnidadesService = {
  getRecepciones: async (
    filters?: RecepcionFilters,
  ): Promise<RecepcionUnidadResponse[]> => {
    const { data } = await api.get("/recepcion-unidades", { params: filters });
    return data.data;
  },

  /**
   * Registrar un nuevo ingreso directo desde vigilancia.
   * Envía `tipo_ingreso` opcional cuando el operador elige Proveedor, Cliente o Empresa.
   */
  crearRecepcion: async (
    payload: CrearRecepcionRequest,
  ): Promise<RecepcionUnidadResponse> => {
    const formData = new FormData();
    appendIfDefined(formData, "id_vehiculo", payload.id_vehiculo);
    appendIfDefined(formData, "placa", payload.placa);
    appendIfDefined(
      formData,
      "id_empresa_transporte",
      payload.id_empresa_transporte,
    );
    appendIfDefined(formData, "id_tipo_vehiculo", payload.id_tipo_vehiculo);
    appendIfDefined(formData, "id_conductor", payload.id_conductor);
    appendIfDefined(formData, "tipo_ingreso", payload.tipo_ingreso);

    if (payload.proveedores && payload.proveedores.length > 0) {
      formData.append("proveedores", JSON.stringify(payload.proveedores));
    }
    if (payload.clientes && payload.clientes.length > 0) {
      formData.append("clientes", JSON.stringify(payload.clientes));
    }
    if (payload.guias && payload.guias.length > 0) {
      formData.append("guias", JSON.stringify(payload.guias));
    }
    appendGuiasArchivos(formData, payload.guias_archivos);
    if (payload.guias_salida && payload.guias_salida.length > 0) {
      formData.append("guias_salida", JSON.stringify(payload.guias_salida));
    }
    appendGuiasArchivos(
      formData,
      payload.guias_salida_archivos,
      "guias_salida_archivos",
    );

    if (payload.guia_remitente_file) {
      formData.append("guia_remitente_file", payload.guia_remitente_file);
    }
    if (payload.guia_transportista_file) {
      formData.append(
        "guia_transportista_file",
        payload.guia_transportista_file,
      );
    }

    appendIfDefined(formData, "estado_ingreso", payload.estado_ingreso);
    appendIfDefined(formData, "fecha_hora_ingreso", payload.fecha_hora_ingreso);

    if (payload.ya_salio) {
      formData.append("ya_salio", "1");
      appendIfDefined(formData, "fecha_hora_salida", payload.fecha_hora_salida);
      appendIfDefined(formData, "estado_salida", payload.estado_salida);
      appendIfDefined(
        formData,
        "observacion_salida",
        payload.observacion_salida,
      );
    }

    appendIfDefined(formData, "id_sucursal", payload.id_sucursal);
    appendIfDefined(
      formData,
      "id_vehiculo_carreta",
      payload.id_vehiculo_carreta,
    );
    appendIfDefined(formData, "observacion", payload.observacion);
    appendIfDefined(formData, "id_motivo_ingreso", payload.id_motivo_ingreso);

    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) =>
        formData.append("evidencias[]", file),
      );
    }

    if (payload.vehiculos && payload.vehiculos.length > 0) {
      payload.vehiculos.forEach((veh, index) => {
        if (veh.id) appendIfDefined(formData, `vehiculos[${index}][id]`, veh.id);
        appendIfDefined(formData, `vehiculos[${index}][placa]`, veh.placa);
        appendIfDefined(
          formData,
          `vehiculos[${index}][cantidad_personas]`,
          veh.cantidad_personas,
        );
        if (veh.archivos && veh.archivos.length > 0) {
          veh.archivos.forEach((file) => {
            formData.append(`vehiculos[${index}][archivos][]`, file);
          });
        }
      });
    }

    if (payload.visitantes && payload.visitantes.length > 0) {
      payload.visitantes.forEach((v, index) => {
        formData.append(`visitantes[${index}][nombre]`, v.nombre);
        appendIfDefined(formData, `visitantes[${index}][apellido]`, v.apellido);
        appendIfDefined(formData, `visitantes[${index}][dni]`, v.dni);
        appendIfDefined(formData, `visitantes[${index}][telefono]`, v.telefono);
        appendIfDefined(
          formData,
          `visitantes[${index}][es_conductor]`,
          v.es_conductor ? 1 : 0,
        );
        appendIfDefined(
          formData,
          `visitantes[${index}][id_visita_vehiculo]`,
          v.id_visita_vehiculo,
        );
        if (v.foto_documento && v.foto_documento.length > 0) {
          v.foto_documento.forEach((file) => {
            formData.append(`visitantes[${index}][foto_documento][]`, file);
          });
        }
      });
    }

    const { data } = await api.post("/recepcion-unidades", formData);
    assertBusinessSuccess(data);
    return data.data;
  },

  getRecepcion: async (id: number): Promise<RecepcionUnidadResponse> => {
    const { data } = await api.get(`/recepcion-unidades/${id}`);
    return data.data;
  },

  registrarSalida: async (
    id: number,
    payload: DTO_RegistrarSalida,
  ): Promise<RecepcionUnidadResponse> => {
    const guiasSalida = (payload.guias_salida ?? []).filter(
      (g) =>
        (g.guia_remitente ?? "").trim() !== "" ||
        (g.guia_transportista ?? "").trim() !== "",
    );

    const guiasArchivos = payload.guias_archivos ?? {};
    const hayArchivosDeGuia = Object.values(guiasArchivos).some(
      (a) => a.guia_remitente || a.guia_transportista,
    );

    const tieneEvidencias =
      payload.evidencias && payload.evidencias.length > 0;

    if (tieneEvidencias || guiasSalida.length > 0 || hayArchivosDeGuia) {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("estado_salida", payload.estado_salida);
      formData.append("observacion_salida", payload.observacion_salida ?? "");
      if (guiasSalida.length > 0) {
        formData.append("guias_salida", JSON.stringify(guiasSalida));
      }
      appendGuiasArchivos(formData, guiasArchivos);
      payload.evidencias?.forEach((f) => {
        formData.append("evidencias[]", f);
      });

      const { data } = await api.post(
        `/recepcion-unidades/${id}/salida`,
        formData,
      );
      assertBusinessSuccess(data);
      return data.data;
    }

    const { data } = await api.put(`/recepcion-unidades/${id}/salida`, {
      estado_salida: payload.estado_salida,
      observacion_salida: payload.observacion_salida,
    });
    assertBusinessSuccess(data);
    return data.data;
  },

  crearVisitaParaProgramacion: async (
    payload: ConfirmarVisitaPayload,
  ): Promise<ProgramacionVisitaPayload> => {
    const formData = new FormData();
    appendIfDefined(
      formData,
      "id_recepcion_unidad",
      payload.id_recepcion_unidad,
    );
    appendIfDefined(formData, "id_motivo_ingreso", payload.id_motivo_ingreso);
    appendIfDefined(formData, "observacion", payload.observacion);

    if (payload.evidencias && payload.evidencias.length > 0) {
      payload.evidencias.forEach((file) => {
        formData.append("evidencias[]", file);
      });
    }

    if (payload.vehiculos && payload.vehiculos.length > 0) {
      payload.vehiculos.forEach((veh, index) => {
        if (veh.id) appendIfDefined(formData, `vehiculos[${index}][id]`, veh.id);
        appendIfDefined(formData, `vehiculos[${index}][placa]`, veh.placa);
        appendIfDefined(
          formData,
          `vehiculos[${index}][cantidad_personas]`,
          veh.cantidad_personas,
        );
        if (veh.archivos && veh.archivos.length > 0) {
          veh.archivos.forEach((file) => {
            formData.append(`vehiculos[${index}][archivos][]`, file);
          });
        }
      });
    }

    payload.visitantes.forEach((v, index) => {
      formData.append(`visitantes[${index}][nombre]`, v.nombre);
      appendIfDefined(formData, `visitantes[${index}][apellido]`, v.apellido);
      appendIfDefined(formData, `visitantes[${index}][dni]`, v.dni);
      appendIfDefined(formData, `visitantes[${index}][telefono]`, v.telefono);
      appendIfDefined(
        formData,
        `visitantes[${index}][es_conductor]`,
        v.es_conductor ? 1 : 0,
      );
      appendIfDefined(
        formData,
        `visitantes[${index}][id_visita_vehiculo]`,
        v.id_visita_vehiculo,
      );
      if (v.foto_documento && v.foto_documento.length > 0) {
        v.foto_documento.forEach((file) => {
          formData.append(`visitantes[${index}][foto_documento][]`, file);
        });
      }
    });

    const { data } = await api.post(
      "/recepcion-visitas/por-programacion",
      formData,
    );
    return data.data;
  },

  agregarVehiculoVisitado: async (
    payload: CrearVisitaVehiculoRequest,
  ): Promise<VisitaVehiculoResponse> => {
    const formData = new FormData();
    appendIfDefined(
      formData,
      "id_recepcion_visita",
      payload.id_recepcion_visita,
    );
    appendIfDefined(formData, "placa", payload.placa);
    appendIfDefined(formData, "cantidad_personas", payload.cantidad_personas);

    if (payload.archivos && payload.archivos.length > 0) {
      payload.archivos.forEach((file) => formData.append("archivos[]", file));
    }

    const { data } = await api.post("/visitas-vehiculo", formData);
    return data.data;
  },

  eliminarVehiculoVisitado: async (id: number): Promise<IRespuesta<null>> => {
    const { data } = await api.delete(`/visitas-vehiculo/${id}`);
    return data;
  },

  actualizarCampos: async (
    id: number,
    dto: DTO_ActualizarCampos,
  ): Promise<RecepcionUnidadResponse> => {
    const { data } = await api.put(`/recepcion-unidades/${id}/campos`, dto);
    assertBusinessSuccess(data);
    return data.data;
  },

  actualizarObservacionEvidencias: async (
    id: number,
    dto: DTO_EditarObservacionEvidencias,
  ): Promise<RecepcionUnidadResponse> => {
    const formData = new FormData();
    formData.append("_method", "PUT");
    appendIfDefined(formData, "observacion", dto.observacion ?? null);
    appendIfDefined(
      formData,
      "observacion_salida",
      dto.observacion_salida ?? null,
    );
    appendIfDefined(formData, "motivo", dto.motivo ?? null);
    if (dto.evidencias_existentes && dto.evidencias_existentes.length > 0) {
      formData.append(
        "evidencias_existentes",
        JSON.stringify(dto.evidencias_existentes),
      );
    }
    if (dto.evidencias && dto.evidencias.length > 0) {
      dto.evidencias.forEach((file) => formData.append("evidencias[]", file));
    }

    const { data } = await api.post(
      `/programar-recepcion/${id}/observacion-evidencias`,
      formData,
    );
    return data.data;
  },

  getProveedores: async (id: number): Promise<IProveedorRecepcion[]> => {
    const { data } = await api.get<IRespuesta<IProveedorRecepcion[]>>(
      `/recepcion-unidades/${id}/proveedores`,
    );
    assertBusinessSuccess(data);
    return data.data;
  },

  setProveedores: async (
    id: number,
    proveedores: number[],
  ): Promise<IProveedorRecepcion[]> => {
    const { data } = await api.put<IRespuesta<IProveedorRecepcion[]>>(
      `/recepcion-unidades/${id}/proveedores`,
      { proveedores },
    );
    assertBusinessSuccess(data);
    return data.data;
  },

  getClientes: async (id: number): Promise<IClienteRecepcion[]> => {
    const { data } = await api.get<IRespuesta<IClienteRecepcion[]>>(
      `/recepcion-unidades/${id}/clientes`,
    );
    assertBusinessSuccess(data);
    return data.data;
  },

  setClientes: async (
    id: number,
    clientes: number[],
  ): Promise<IClienteRecepcion[]> => {
    const { data } = await api.put<IRespuesta<IClienteRecepcion[]>>(
      `/recepcion-unidades/${id}/clientes`,
      { clientes },
    );
    assertBusinessSuccess(data);
    return data.data;
  },

  getGuias: async (
    id: number,
    momento: MomentoGuia | "todos" = "Entrada",
  ): Promise<IGuiaUnificada[]> => {
    const { data } = await api.get<IRespuesta<IGuiaUnificada[]>>(
      `/recepcion-unidades/${id}/guias-recepcion`,
      { params: { momento } },
    );
    assertBusinessSuccess(data);
    return data.data;
  },

  setGuias: async (
    id: number,
    guias: IGuiaUnificada[],
    guiasArchivos?: Record<
      number,
      { guia_remitente?: File; guia_transportista?: File }
    >,
  ): Promise<IGuiaUnificada[]> => {
    const hayArchivos = Object.values(guiasArchivos ?? {}).some(
      (a) => a.guia_remitente || a.guia_transportista,
    );

    if (!hayArchivos) {
      const { data } = await api.put<IRespuesta<IGuiaUnificada[]>>(
        `/recepcion-unidades/${id}/guias-recepcion`,
        { guias },
      );
      assertBusinessSuccess(data);
      return data.data;
    }

    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("guias", JSON.stringify(guias));
    appendGuiasArchivos(formData, guiasArchivos);

    const { data } = await api.post(
      `/recepcion-unidades/${id}/guias-recepcion`,
      formData,
    );
    assertBusinessSuccess(data);
    return data.data;
  },

  setGuiasSalida: async (
    id: number,
    guias: IGuiaUnificada[],
    guiasArchivos?: Record<
      number,
      { guia_remitente?: File; guia_transportista?: File }
    >,
  ): Promise<IGuiaUnificada[]> => {
    const hayArchivos = Object.values(guiasArchivos ?? {}).some(
      (a) => a.guia_remitente || a.guia_transportista,
    );

    if (!hayArchivos) {
      const { data } = await api.put<IRespuesta<IGuiaUnificada[]>>(
        `/recepcion-unidades/${id}/guias-salida`,
        { guias },
      );
      assertBusinessSuccess(data);
      return data.data;
    }

    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("guias", JSON.stringify(guias));
    appendGuiasArchivos(formData, guiasArchivos);

    const { data } = await api.post(
      `/recepcion-unidades/${id}/guias-salida`,
      formData,
    );
    assertBusinessSuccess(data);
    return data.data;
  },
};
