import { api } from "../../../service/_api";
import type {
  DTO_CrearGuiaPrimerTramo,
  DTO_ActualizarGuiaPrimerTramo,
  DTO_EnviarCorreoGuia,
  DTO_ValidarDuplicadoGuia,
} from "./guias-primer-tramo.requests";
import type {
  RES_ArchivosGuiasRecepcion,
  RES_ConcesionPorProveedor,
  RES_EnviarCorreoGuia,
  RES_FiltrosMetadataGuia,
  RES_GuiaPrimerTramo,
  RES_ItemMineralDisponible,
  RES_ProveedorUnidad,
  RES_UnidadGuia,
  RES_ValidarDuplicadoGuia,
} from "./guias-primer-tramo.responses";

const PATH = "/guias-primer-tramo";

const appendIfPresent = (formData: FormData, key: string, value: string | number | null | undefined): void => {
  if (value === null || value === undefined || value === "") return;
  formData.append(key, String(value));
};

const appendDocumento = (
  formData: FormData,
  key: string,
  file?: File | null,
): void => {
  if (file) {
    formData.append(key, file);
  }
};

export const GuiasPrimerTramoService = {
  /**
   * Listar guías filtradas por sucursal.
   */
  get_guias: async (filters: {
    id_sucursal: number;
    id_proveedor?: number;
    momento?: string;
    emisor?: string;
    fecha_inicio?: string;
    fecha_fin?: string;
    guia_remitente?: string;
  }): Promise<RES_GuiaPrimerTramo[]> => {
    const { data } = await api.get(PATH, { params: filters });
    return data.data;
  },

  /**
   * Obtener una guía por id.
   */
  get_guia_by_id: async (id: number): Promise<RES_GuiaPrimerTramo> => {
    const { data } = await api.get(`${PATH}/${id}`);
    return data.data;
  },

  /**
   * Obtener metadatos para los filtros.
   */
  get_filtros_metadata: async (
    idSucursal: number,
  ): Promise<RES_FiltrosMetadataGuia> => {
    const { data } = await api.get(`${PATH}/filtros-metadata`, {
      params: { id_sucursal: idSucursal },
    });
    return data.data;
  },

  /**
   * Crear una guía de primer tramo (multipart con documentos + items).
   */
  crear_guia: async (dto: DTO_CrearGuiaPrimerTramo): Promise<RES_GuiaPrimerTramo> => {
    const formData = new FormData();

    appendIfPresent(formData, "id_sucursal", dto.id_sucursal);
    const idProveedorEmisor = dto.id_proveedor_emisor ?? dto.id_proveedor;
    appendIfPresent(formData, "id_proveedor", idProveedorEmisor);
    appendIfPresent(formData, "id_proveedor_emisor", idProveedorEmisor);
    appendIfPresent(formData, "id_empresa_emisora", dto.id_empresa_emisora);
    appendIfPresent(formData, "id_cliente_emisor", dto.id_cliente_emisor);
    appendIfPresent(formData, "id_punto_origen", dto.id_punto_origen);
    appendIfPresent(formData, "id_punto_destino", dto.id_punto_destino);
    appendIfPresent(formData, "momento", dto.momento);
    appendIfPresent(formData, "emisor", dto.emisor);
    appendIfPresent(formData, "id_concesion", dto.id_concesion);
    appendIfPresent(formData, "id_conductor", dto.id_conductor);
    appendIfPresent(formData, "id_vehiculo", dto.id_vehiculo);
    appendIfPresent(formData, "id_empresa_transporte", dto.id_empresa_transporte);
    appendIfPresent(formData, "id_vehiculo_carreta", dto.id_vehiculo_carreta);
    appendIfPresent(formData, "id_empresa_transporte_carreta", dto.id_empresa_transporte_carreta);
    appendIfPresent(formData, "motivo_traslado", dto.motivo_traslado);
    appendIfPresent(formData, "fecha_inicio_traslado", dto.fecha_inicio_traslado);
    appendIfPresent(formData, "fecha_emision", dto.fecha_emision);
    appendIfPresent(formData, "fecha_en_planta", dto.fecha_en_planta);
    appendIfPresent(formData, "guia_remitente", dto.guia_remitente);
    if (dto.sin_guia_transportista) {
      formData.append("sin_guia_transportista", "1");
    } else {
      formData.append("sin_guia_transportista", "0");
      appendIfPresent(formData, "guia_transportista", dto.guia_transportista);
    }
    appendIfPresent(formData, "id_recepcion_unidad", dto.id_recepcion_unidad);
    formData.append("con_no_conformidad", dto.con_no_conformidad ? "1" : "0");
    appendIfPresent(formData, "peso_guia_remision", dto.peso_guia_remision);
    appendIfPresent(formData, "peso_vehicular_total", dto.peso_vehicular_total);

    formData.append("lotes", JSON.stringify(dto.lotes));

    if (dto.pesos_oficiales_lotes && dto.pesos_oficiales_lotes.length > 0) {
      formData.append("pesos_oficiales_lotes", JSON.stringify(dto.pesos_oficiales_lotes));
    }

    appendDocumento(formData, "documento_guia_remitente", dto.documento_guia_remitente);
    if (!dto.sin_guia_transportista) {
      appendDocumento(formData, "documento_guia_transportista", dto.documento_guia_transportista);
    }
    appendDocumento(formData, "documento_nota_no_conformidad", dto.documento_nota_no_conformidad);

    const { data } = await api.post(PATH, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  /**
   * Actualizar una guía de primer tramo (multipart con documentos + items).
   */
  actualizar_guia: async (
    id: number,
    dto: DTO_ActualizarGuiaPrimerTramo,
  ): Promise<RES_GuiaPrimerTramo> => {
    const formData = new FormData();

    appendIfPresent(formData, "id_sucursal", dto.id_sucursal);
    const idProveedorEmisor = dto.id_proveedor_emisor ?? dto.id_proveedor;
    appendIfPresent(formData, "id_proveedor", idProveedorEmisor);
    appendIfPresent(formData, "id_proveedor_emisor", idProveedorEmisor);
    appendIfPresent(formData, "id_empresa_emisora", dto.id_empresa_emisora);
    appendIfPresent(formData, "id_cliente_emisor", dto.id_cliente_emisor);
    appendIfPresent(formData, "id_punto_origen", dto.id_punto_origen);
    appendIfPresent(formData, "id_punto_destino", dto.id_punto_destino);
    appendIfPresent(formData, "momento", dto.momento);
    appendIfPresent(formData, "emisor", dto.emisor);
    appendIfPresent(formData, "id_concesion", dto.id_concesion);
    appendIfPresent(formData, "id_conductor", dto.id_conductor);
    appendIfPresent(formData, "id_vehiculo", dto.id_vehiculo);
    appendIfPresent(formData, "id_empresa_transporte", dto.id_empresa_transporte);
    appendIfPresent(formData, "id_vehiculo_carreta", dto.id_vehiculo_carreta);
    appendIfPresent(formData, "id_empresa_transporte_carreta", dto.id_empresa_transporte_carreta);
    appendIfPresent(formData, "motivo_traslado", dto.motivo_traslado);
    appendIfPresent(formData, "fecha_inicio_traslado", dto.fecha_inicio_traslado);
    appendIfPresent(formData, "fecha_emision", dto.fecha_emision);
    appendIfPresent(formData, "fecha_en_planta", dto.fecha_en_planta);
    appendIfPresent(formData, "guia_remitente", dto.guia_remitente);
    if (dto.sin_guia_transportista) {
      formData.append("sin_guia_transportista", "1");
    } else {
      formData.append("sin_guia_transportista", "0");
      appendIfPresent(formData, "guia_transportista", dto.guia_transportista);
    }
    appendIfPresent(formData, "id_recepcion_unidad", dto.id_recepcion_unidad);
    formData.append("con_no_conformidad", dto.con_no_conformidad ? "1" : "0");
    appendIfPresent(formData, "peso_guia_remision", dto.peso_guia_remision);
    appendIfPresent(formData, "peso_vehicular_total", dto.peso_vehicular_total);
    appendIfPresent(formData, "motivo", dto.motivo);

    formData.append("lotes", JSON.stringify(dto.lotes));

    if (dto.pesos_oficiales_lotes && dto.pesos_oficiales_lotes.length > 0) {
      formData.append("pesos_oficiales_lotes", JSON.stringify(dto.pesos_oficiales_lotes));
    }

    appendDocumento(formData, "documento_guia_remitente", dto.documento_guia_remitente);
    if (!dto.sin_guia_transportista) {
      appendDocumento(formData, "documento_guia_transportista", dto.documento_guia_transportista);
    }
    appendDocumento(formData, "documento_nota_no_conformidad", dto.documento_nota_no_conformidad);

    const { data } = await api.post(`${PATH}/${id}/update`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },

  /**
   * Anular una guía de primer tramo.
   */
  anular_guia: async (id: number): Promise<void> => {
    await api.patch(`${PATH}/${id}/anular`);
  },

  /**
   * Chequeo previo al submit: devuelve si ya existe una guía activa con la
   * misma combinación (guia_remitente, guia_transportista / sin_guia_transportista).
   * En edición pasar `id_excluir` con el id de la guía actual.
   */
  validar_duplicado: async (
    dto: DTO_ValidarDuplicadoGuia,
  ): Promise<RES_ValidarDuplicadoGuia> => {
    const { data } = await api.post(`${PATH}/validar-duplicado`, dto);
    return data.data;
  },

  /**
   * Unidades (recepciones de unidad) con items de mineral pendientes de guía.
   */
  get_unidades_disponibles: async (
    idSucursal?: number | null,
  ): Promise<RES_UnidadGuia[]> => {
    const { data } = await api.get(`${PATH}/unidades`, {
      params: { id_sucursal: idSucursal ?? undefined },
    });
    return data.data;
  },

  /**
   * Proveedores de la carga de una unidad. Alimenta el filtro del selector de
   * proveedor cuando ya se eligió la unidad en el modal de guía.
   */
  get_proveedores_unidad: async (
    idUnidad: number,
  ): Promise<RES_ProveedorUnidad[]> => {
    const { data } = await api.get(`${PATH}/unidades/${idUnidad}/proveedores`);
    return data.data;
  },

  /**
   * Enviar la guía firmada y sus documentos adjuntos por correo electrónico.
   */
  enviarCorreo: async (
    id: number,
    dto: DTO_EnviarCorreoGuia,
  ): Promise<RES_EnviarCorreoGuia> => {
    const formData = new FormData();
    formData.append("correo", dto.correo);
    appendIfPresent(formData, "mensaje", dto.mensaje);
    appendDocumento(
      formData,
      "documento_guia_remitente",
      dto.documento_guia_remitente,
    );
    appendDocumento(
      formData,
      "documento_guia_transportista",
      dto.documento_guia_transportista,
    );
    (dto.tickets_pdf ?? []).forEach((file) => {
      formData.append("tickets_pdf[]", file);
    });

    const { data } = await api.post(`${PATH}/${id}/enviar-correo`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },
};

/**
 * Servicio para items de mineral disponibles (lotes sin particiones y particiones).
 */
export const ItemsMineralService = {
  get_items_disponibles: async (
    idSucursal: number,
    idProveedor?: number | null,
    fechaInicio?: string | null,
    fechaFin?: string | null,
  ): Promise<RES_ItemMineralDisponible[]> => {
    const { data } = await api.get(`/aux/lotes-mineral-disponibles`, {
      params: {
        id_sucursal: idSucursal,
        id_proveedor: idProveedor ?? undefined,
        fecha_inicio: fechaInicio ?? undefined,
        fecha_fin: fechaFin ?? undefined,
      },
    });
    return data.data;
  },

  /**
   * Obtener archivos de guias (documentos_programacion normalizado) de una
   * recepcion. Usado para autocompletar los inputs de archivo al registrar
   * una guia de primer tramo cuando los items seleccionados pertenecen a una
   * sola recepcion.
   */
  get_archivos_guias_by_recepcion: async (
    idRecepcion: number,
  ): Promise<RES_ArchivosGuiasRecepcion> => {
    const { data } = await api.get(
      `/aux/recepcion-unidad/${idRecepcion}/archivos-guias`,
    );
    return data.data;
  },
};

/**
 * Servicio para concesiones por proveedor.
 */
export const ConcesionesPorProveedorService = {
  get_concesiones_by_proveedor: async (
    idProveedor: number,
  ): Promise<RES_ConcesionPorProveedor[]> => {
    const { data } = await api.get(`/concesiones/por-proveedor`, {
      params: { id_proveedor: idProveedor },
    });
    return data.data;
  },
};
