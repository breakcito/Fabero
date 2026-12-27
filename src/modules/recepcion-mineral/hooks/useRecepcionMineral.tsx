import { useState, useEffect, useCallback } from "react";
import { RecepcionMineralService } from "../service/recepcion-mineral.service";
import type {
  RecepcionMineralResponse,
  RES_LoteMineral,
  RES_ParticionBalanza,
  RES_LotePadreParticionado,
  LoteOParticionEnUnidad,
  RES_DistribucionDetalleBalanza,
} from "../service/recepcion-mineral.responses";
import type {
  DTO_PesoInicial,
  DTO_PesoFinal,
  DTO_PesoInicialParticion,
  DTO_PesoFinalParticion,
  DTO_UpdateCamposNoPeso,
  DTO_ActualizarTipoIngreso,
  DTO_AsignacionLoteCambioTipo,
  DTO_ActualizarInformacionLote,
  DTO_CrearLote,
} from "../service/recepcion-mineral.requests";
import { useUIStore } from "../../../stores/ui.store";
import { useNotify } from "../../../hooks/useNotify";
import { mostrarConfirmacion } from "../../../presentation/utils/modal-confirmacion";

/**
 * Extrae el mensaje legible del backend a partir de cualquier `Error` capturado.
 *
 * Cubre ambos casos:
 *  1. Error HTTP 4xx/5xx de axios → `e.response.data.message`.
 *  2. Error HTTP 200 con `success: false` → `unwrapApiResponse` lo transforma
 *     en `throw new Error(message)`, accesible vía `e.message`.
 *
 * Si ninguno está presente, devuelve el `fallback` provisto.
 */
function extractApiErrorMessage(e: unknown, fallback: string): string {
  const axiosLike = e as { response?: { data?: { message?: string } } };
  if (axiosLike.response?.data?.message) {
    return axiosLike.response.data.message;
  }
  if (e instanceof Error && e.message) {
    return e.message;
  }
  return fallback;
}

export const useRecepcionMineral = (
  fechaInicio?: string | null,
  fechaFin?: string | null,
) => {
  const sucursal = useUIStore((state) => state.sucursal_elegida);
  const idSucursal = sucursal?.id_sucursal || null;

  const [sinPesarList, setSinPesarList] = useState<RecepcionMineralResponse[]>(
    [],
  );
  const [enProcesoList, setEnProcesoList] = useState<
    RecepcionMineralResponse[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [selectedRecepcion, setSelectedRecepcion] =
    useState<RecepcionMineralResponse | null>(null);

  // Header global: lotes padre particionados desde Balanza con particiones activas.
  const [lotesPadreParticionados, setLotesPadreParticionados] = useState<
    RES_LotePadreParticionado[]
  >([]);
  const [loadingLotesPadre, setLoadingLotesPadre] = useState(false);

  // Cache de particiones por lote padre: Record<idLote, RES_ParticionBalanza[]>.
  const [particionesByLote, setParticionesByLote] = useState<
    Record<number, RES_ParticionBalanza[]>
  >({});
  const [loadingParticionesByLote, setLoadingParticionesByLote] = useState<
    Record<number, boolean>
  >({});
  const [finalizandoLoteId, setFinalizandoLoteId] = useState<number | null>(
    null,
  );

  // Loading states granulares por fila / campo / accion
  const [validatingField, setValidatingField] = useState<{
    id: number;
    field: string;
  } | null>(null);
  const [deletingLoteId, setDeletingLoteId] = useState<number | null>(null);
  const [creatingLote, setCreatingLote] = useState(false);
  const [iniciandoProcesoId, setIniciandoProcesoId] = useState<number | null>(
    null,
  );
  const [closingProcesoId, setClosingProcesoId] = useState<number | null>(null);
  const [deletingParticionId, setDeletingParticionId] = useState<number | null>(
    null,
  );
  const [creatingParticionForLote, setCreatingParticionForLote] = useState<
    number | null
  >(null);

  const { notifySuccess, notifyError } = useNotify();

  const loadRecepciones = async (options: { showLoading?: boolean } = {}) => {
    if (!idSucursal) {
      setSinPesarList([]);
      setEnProcesoList([]);
      setLotesPadreParticionados([]);
      return;
    }

    if (options.showLoading !== false) {
      setLoading(true);
    }
    try {
      // Obtenemos las recepciones activas en planta de esta sucursal filtradas por fecha
      const data = await RecepcionMineralService.get_recepciones_mineral(
        idSucursal,
        undefined,
        fechaInicio,
        fechaFin,
      );

      const sinPesar = data.filter((r) => r.estado_pesaje === "Sin Pesar");
      const enProceso = data.filter((r) => r.estado_pesaje === "En Proceso");

      setSinPesarList(sinPesar);
      setEnProcesoList(enProceso);

      // Mantener seleccionada la unidad si sigue estando en la lista de datos actualizados
      if (selectedRecepcion) {
        const found = data.find((r) => r.id === selectedRecepcion.id);
        if (found) {
          setSelectedRecepcion(found);
        } else {
          setSelectedRecepcion(null);
        }
      }

      // Header global: lotes padre particionados con particiones activas.
      try {
        setLoadingLotesPadre(true);
        const padres =
          await RecepcionMineralService.get_lotes_padre_particionados(
            idSucursal,
          );
        setLotesPadreParticionados(padres);
        // Limpiar del cache de particiones cualquier lote padre que ya no esté activo/existente
        const activeIds = new Set(padres.map((p) => p.id));
        setParticionesByLote((prev) => {
          let changed = false;
          const next: Record<number, RES_ParticionBalanza[]> = {};
          for (const [idStr, parts] of Object.entries(prev)) {
            const numId = Number(idStr);
            if (activeIds.has(numId)) {
              next[numId] = parts;
            } else {
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      } catch (e) {
        console.error("Error al cargar lotes padre particionados", e);
        setLotesPadreParticionados([]);
      } finally {
        setLoadingLotesPadre(false);
      }
    } catch (e: unknown) {
      console.error(e);
      notifyError("Ocurrió un error al cargar las recepciones de unidades");
    } finally {
      if (options.showLoading !== false) {
        setLoading(false);
      }
    }
  };

  /**
   * Refresca el header global de lotes padre particionados. Usado tras cualquier
   * mutación que pueda cambiar `particiones_sin_peso_final` o `total_particiones`
   * (crear lote, crear/eliminar/pesar partición, cerrar proceso, finalizar).
   */
  const refreshLotesPadreParticionados =
    useCallback(async (): Promise<void> => {
      if (!idSucursal) {
        setLotesPadreParticionados([]);
        return;
      }
      setLoadingLotesPadre(true);
      try {
        const padres =
          await RecepcionMineralService.get_lotes_padre_particionados(
            idSucursal,
          );
        setLotesPadreParticionados(padres);
        // Limpiar del cache de particiones cualquier lote padre que ya no esté activo/existente
        const activeIds = new Set(padres.map((p) => p.id));
        setParticionesByLote((prev) => {
          let changed = false;
          const next: Record<number, RES_ParticionBalanza[]> = {};
          for (const [idStr, parts] of Object.entries(prev)) {
            const numId = Number(idStr);
            if (activeIds.has(numId)) {
              next[numId] = parts;
            } else {
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      } catch (e) {
        console.error("Error al refrescar header de lotes padre", e);
      } finally {
        setLoadingLotesPadre(false);
      }
    }, [idSucursal]);

  /**
   * Refresca el cache de particiones de un lote padre. Usado tras crear/eliminar/
   * pesar/finalizar cualquier partición.
   */
  const refreshParticionesLote = useCallback(
    async (idLote: number): Promise<RES_ParticionBalanza[]> => {
      setLoadingParticionesByLote((prev) => ({ ...prev, [idLote]: true }));
      try {
        const data = await RecepcionMineralService.listar_particiones(idLote);
        setParticionesByLote((prev) => ({ ...prev, [idLote]: data }));
        return data;
      } catch (e) {
        console.error("Error al listar particiones del lote", idLote, e);
        notifyError("No se pudieron cargar las particiones del lote.");
        return [];
      } finally {
        setLoadingParticionesByLote((prev) => ({ ...prev, [idLote]: false }));
      }
    },
    [notifyError],
  );

  useEffect(() => {
    loadRecepciones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idSucursal, fechaInicio, fechaFin]);

  const iniciarProceso = async (id: number) => {
    if (iniciandoProcesoId !== null) return;
    const original = sinPesarList.find((r) => r.id === id);
    if (!original) return;

    setIniciandoProcesoId(id);
    try {
      const res = await RecepcionMineralService.iniciar_pesaje(id);
      setSinPesarList((prev) => prev.filter((r) => r.id !== id));
      setEnProcesoList((prev) =>
        prev.some((r) => r.id === id)
          ? prev.map((r) => (r.id === id ? res : r))
          : [res, ...prev],
      );
      setSelectedRecepcion(res);
      notifySuccess("Proceso de pesaje iniciado correctamente");
    } catch (e: unknown) {
      console.error(e);
      notifyError(
        extractApiErrorMessage(e, "No se pudo iniciar el proceso de pesaje"),
      );
    } finally {
      setIniciandoProcesoId(null);
    }
  };

  const validarCampo = async (id: number, field: string, value: unknown) => {
    setValidatingField({ id, field });
    try {
      const res = await RecepcionMineralService.validar_campo(id, field, value);
      notifySuccess("Dato validado correctamente");

      setEnProcesoList((prev) => prev.map((r) => (r.id === id ? res : r)));
      if (selectedRecepcion?.id === id) {
        setSelectedRecepcion(res);
      }
    } catch (e: unknown) {
      console.error(e);
      notifyError("Error al validar el dato");
    } finally {
      setValidatingField(null);
    }
  };

  const actualizarTipoIngreso = async (
    id: number,
    tipoIngreso: DTO_ActualizarTipoIngreso["tipo_ingreso"],
    idDespacho: number | null = null,
    asignacionesLotes?: DTO_AsignacionLoteCambioTipo[],
  ): Promise<boolean> => {
    setValidatingField({ id, field: "tipo_ingreso" });
    try {
      const res = await RecepcionMineralService.actualizar_tipo_ingreso(id, {
        tipo_ingreso: tipoIngreso,
        id_despacho: idDespacho,
        ...(asignacionesLotes && asignacionesLotes.length > 0
          ? { asignaciones_lotes: asignacionesLotes }
          : {}),
      });
      notifySuccess("Tipo de ingreso actualizado correctamente");
      setEnProcesoList((prev) => prev.map((r) => (r.id === id ? res : r)));
      if (selectedRecepcion?.id === id) {
        setSelectedRecepcion(res);
      }
      return true;
    } catch (e: unknown) {
      console.error(e);
      notifyError(
        extractApiErrorMessage(e, "No se pudo actualizar el tipo de ingreso"),
      );
      return false;
    } finally {
      setValidatingField(null);
    }
  };

  const crearLote = async (
    id: number,
    idEmpresa: number,
    flags?: Omit<DTO_CrearLote, "id_empresa">,
  ): Promise<RES_LoteMineral | null> => {
    setCreatingLote(true);
    try {
      const nuevoLote = await RecepcionMineralService.crear_lote(id, {
        id_empresa: idEmpresa,
        ...flags,
        particionar: flags?.particionar ?? false,
      });

      if (nuevoLote.particionado_desde_balanza) {
        if (nuevoLote.primera_particion) {
          const p = nuevoLote.primera_particion;
          setParticionesByLote((prev) => ({
            ...prev,
            [nuevoLote.id]: [p],
          }));
        }
        await Promise.all([
          refreshLotesPadreParticionados(),
          refreshParticionesLote(nuevoLote.id),
        ]);
      } else {
        const agregarLote = (ru: RecepcionMineralResponse) => {
          if (ru.id !== id) return ru;
          const lotesActuales = ru.lotes ?? [];
          const existe = lotesActuales.some((l) => l.id === nuevoLote.id);
          return {
            ...ru,
            lotes: existe
              ? lotesActuales.map((l) =>
                  l.id === nuevoLote.id ? nuevoLote : l,
                )
              : [...lotesActuales, nuevoLote],
          };
        };

        setEnProcesoList((prev) => prev.map(agregarLote));
        setSelectedRecepcion((prev) => (prev ? agregarLote(prev) : null));
      }

      return nuevoLote;
    } catch (e: unknown) {
      console.error(e);
      notifyError(extractApiErrorMessage(e, "No se pudo generar el lote"));
      return null;
    } finally {
      setCreatingLote(false);
    }
  };

  const actualizarInformacionLote = async (
    recepcionId: number,
    loteId: number,
    dto: DTO_ActualizarInformacionLote,
  ): Promise<RES_LoteMineral | null> => {
    try {
      const actualizado =
        await RecepcionMineralService.actualizar_informacion_lote(loteId, dto);
      const reemplazar = (ru: RecepcionMineralResponse) => {
        if (ru.id !== recepcionId) return ru;
        return {
          ...ru,
          lotes: (ru.lotes ?? []).map((l) =>
            l.id === loteId ? actualizado : l,
          ),
        };
      };
      setEnProcesoList((prev) => prev.map(reemplazar));
      setSelectedRecepcion((prev) => (prev ? reemplazar(prev) : null));
      notifySuccess("Información del lote guardada.");
      return actualizado;
    } catch (e: unknown) {
      console.error(e);
      notifyError(
        extractApiErrorMessage(e, "No se pudo guardar la información del lote"),
      );
      return null;
    }
  };

  const actualizarInformacionParticion = async (
    idParticion: number,
    idLotePadre: number,
    dto: DTO_UpdateCamposNoPeso,
  ): Promise<RES_ParticionBalanza | null> => {
    try {
      const res = await RecepcionMineralService.actualizar_campos_no_peso(
        idParticion,
        dto,
      );
      setParticionesByLote((prev) => ({
        ...prev,
        [idLotePadre]: res.particiones,
      }));
      notifySuccess("Información de la partición guardada.");
      return res.particiones.find((p) => p.id === idParticion) ?? null;
    } catch (e: unknown) {
      console.error(e);
      notifyError(
        extractApiErrorMessage(e, "No se pudo guardar la información"),
      );
      return null;
    }
  };

  const eliminarLote = (recepcionId: number, loteId: number) => {
    mostrarConfirmacion({
      title: "Eliminar Lote",
      message:
        "¿Está seguro de que desea eliminar este lote de mineral? Se perderán todos los datos y pesajes asociados.",
      confirmLabel: "Eliminar",
      cancelLabel: "Cancelar",
      tipo: "peligro",
      onConfirm: async () => {
        setDeletingLoteId(loteId);
        try {
          await RecepcionMineralService.eliminar_lote(loteId);
          notifySuccess("Lote eliminado correctamente");

          setEnProcesoList((prev) =>
            prev.map((r) => {
              if (r.id === recepcionId) {
                const lotes = (r.lotes || []).filter((l) => l.id !== loteId);
                return { ...r, lotes };
              }
              return r;
            }),
          );

          setParticionesByLote((prev) => {
            const next = { ...prev };
            delete next[loteId];
            return next;
          });

          if (selectedRecepcion?.id === recepcionId) {
            setSelectedRecepcion((prev) => {
              if (!prev) return null;
              return {
                ...prev,
                lotes: (prev.lotes || []).filter((l) => l.id !== loteId),
              };
            });
          }
        } catch (e: unknown) {
          console.error(e);
          notifyError("No se pudo eliminar el lote");
        } finally {
          setDeletingLoteId(null);
        }
      },
    });
  };

  const actualizarRecepcionLocal = useCallback(
    (actualizada: RecepcionMineralResponse) => {
      setEnProcesoList((prev) =>
        prev.map((r) => (r.id === actualizada.id ? actualizada : r)),
      );
      setSelectedRecepcion((prev) =>
        prev?.id === actualizada.id ? actualizada : prev,
      );
    },
    [],
  );

  const actualizarLoteLocal = useCallback(
    (recepcionId: number, loteActualizado: RES_LoteMineral) => {
      const reemplazar = (ru: RecepcionMineralResponse) => {
        if (ru.id !== recepcionId) return ru;
        return {
          ...ru,
          lotes: (ru.lotes ?? []).map((l) =>
            l.id === loteActualizado.id ? loteActualizado : l,
          ),
        };
      };
      setEnProcesoList((prev) => prev.map(reemplazar));
      setSelectedRecepcion((prev) => (prev ? reemplazar(prev) : null));
    },
    [],
  );

  const actualizarDetalleDistribucion = (
    recepcionId: number,
    detalleActualizado: RES_DistribucionDetalleBalanza,
  ) => {
    const upsertDetalle = (
      detalles: RES_DistribucionDetalleBalanza[] | undefined,
    ) => {
      const arr = detalles ?? [];
      const idx = arr.findIndex((d) => d.id === detalleActualizado.id);
      if (idx >= 0) {
        // Existe → reemplazar in-place (caso re-pesar / editar detalle existente).
        return arr.map((d, i) => (i === idx ? detalleActualizado : d));
      }
      // No existe → agregar al final (caso "Asignar Carga" que crea un nuevo
      // `distribucion_detalle` y debe aparecer de inmediato en el card sin
      // recargar la página).
      return [...arr, detalleActualizado];
    };

    setEnProcesoList((prev) =>
      prev.map((r) =>
        r.id === recepcionId
          ? {
              ...r,
              distribucion_detalles: upsertDetalle(r.distribucion_detalles),
            }
          : r,
      ),
    );

    if (selectedRecepcion?.id === recepcionId) {
      setSelectedRecepcion((prev) =>
        prev
          ? {
              ...prev,
              distribucion_detalles: upsertDetalle(prev.distribucion_detalles),
            }
          : prev,
      );
    }
  };

  const actualizarGuiaEnRecepcion = (
    ru: RecepcionMineralResponse,
    idProv: number | null,
    idPunto: number | null,
    numContacto: string | null,
    guiaRemitente: string | null | undefined,
    guiaTransportista: string | null | undefined,
  ): RecepcionMineralResponse["guias"] => {
    const guiasActuales = ru.guias ?? [];
    if (
      idPunto === null &&
      numContacto === null &&
      !(guiaRemitente && guiaRemitente.trim() !== "") &&
      !(guiaTransportista && guiaTransportista.trim() !== "")
    ) {
      return guiasActuales;
    }

    let actualizada = false;
    return guiasActuales.map((g) => {
      const coincideProv =
        idProv !== null &&
        (g.id_proveedor_emisor === idProv || g.id_proveedor === idProv);
      if (!actualizada && coincideProv) {
        actualizada = true;
        return {
          ...g,
          id_punto_origen: idPunto ?? g.id_punto_origen ?? null,
          numero_contacto: numContacto ?? g.numero_contacto ?? null,
          guia_remitente: guiaRemitente?.trim() || g.guia_remitente,
          guia_transportista: guiaTransportista?.trim() || g.guia_transportista,
        };
      }
      return g;
    });
  };

  const aplicarLoteYGuaEnUnidad = (
    ru: RecepcionMineralResponse,
    loteId: number,
    loteActualizado: RES_LoteMineral,
    dto: DTO_PesoInicial | DTO_PesoFinal,
  ): RecepcionMineralResponse => {
    const lotes = (ru.lotes || []).map((l) =>
      l.id === loteId ? loteActualizado : l,
    );
    const idProv =
      loteActualizado.id_proveedor_minero ?? dto.id_proveedor_minero ?? null;
    const idPunto =
      loteActualizado.id_punto_origen ?? dto.id_punto_origen ?? null;
    const numContacto =
      dto.numero_contacto?.trim() ||
      loteActualizado.numero_contacto?.trim() ||
      null;

    return {
      ...ru,
      lotes,
      guias: actualizarGuiaEnRecepcion(
        ru,
        idProv,
        idPunto,
        numContacto,
        dto.guia_remitente,
        dto.guia_transportista,
      ),
    };
  };

  const actualizarParticionLocal = useCallback(
    (
      updated: RES_ParticionBalanza,
      dto?: DTO_PesoInicialParticion | DTO_PesoFinalParticion,
    ) => {
      const idLotePadre = updated.id_lote_mineral;

      let siguienteLista: RES_ParticionBalanza[] = [];
      setParticionesByLote((prev) => {
        const actuales = prev[idLotePadre] ?? [];
        const existe = actuales.some((p) => p.id === updated.id);
        siguienteLista = existe
          ? actuales.map((p) => {
              if (p.id === updated.id) {
                return {
                  ...p,
                  ...updated,
                  recepcion_estado_pesaje:
                    updated.recepcion_estado_pesaje ??
                    p.recepcion_estado_pesaje,
                  vehiculo_placa: updated.vehiculo_placa ?? p.vehiculo_placa,
                };
              }
              // Propagar campos heredados del lote padre si se actualizaron.
              return {
                ...p,
                id_proveedor_minero:
                  updated.id_proveedor_minero ?? p.id_proveedor_minero,
                proveedor_nombre:
                  updated.proveedor_nombre ?? p.proveedor_nombre,
                observaciones: updated.observaciones ?? p.observaciones,
              };
            })
          : [...actuales, updated];
        return { ...prev, [idLotePadre]: siguienteLista };
      });

      setLotesPadreParticionados((prev) =>
        prev.map((padre) => {
          if (padre.id !== idLotePadre) return padre;
          const sinPesoFinal = siguienteLista.filter(
            (p) => p.peso_final === null || p.peso_final <= 0,
          ).length;
          return {
            ...padre,
            total_particiones:
              siguienteLista.length > 0
                ? siguienteLista.length
                : padre.total_particiones,
            particiones_sin_peso_final: sinPesoFinal,
          };
        }),
      );

      if (updated.id_recepcion_unidad !== null && dto) {
        const idProv =
          updated.id_proveedor_minero ?? dto.id_proveedor_minero ?? null;
        const idPunto = updated.id_punto_origen ?? dto.id_punto_origen ?? null;
        const numContacto =
          dto.numero_contacto?.trim() ||
          updated.numero_contacto?.trim() ||
          null;
        const idRu = updated.id_recepcion_unidad;

        setEnProcesoList((prev) =>
          prev.map((r) =>
            r.id === idRu
              ? {
                  ...r,
                  guias: actualizarGuiaEnRecepcion(
                    r,
                    idProv,
                    idPunto,
                    numContacto,
                    dto.guia_remitente,
                    dto.guia_transportista,
                  ),
                }
              : r,
          ),
        );
        setSelectedRecepcion((prev) =>
          prev?.id === idRu
            ? {
                ...prev,
                guias: actualizarGuiaEnRecepcion(
                  prev,
                  idProv,
                  idPunto,
                  numContacto,
                  dto.guia_remitente,
                  dto.guia_transportista,
                ),
              }
            : prev,
        );
      }
    },
    [],
  );

  const registrarPesoInicial = async (
    recepcionId: number,
    loteId: number,
    dto: DTO_PesoInicial,
  ) => {
    try {
      const loteActualizado =
        await RecepcionMineralService.registrar_peso_inicial(loteId, dto);
      notifySuccess("Peso inicial registrado correctamente");

      setEnProcesoList((prev) =>
        prev.map((r) =>
          r.id === recepcionId
            ? aplicarLoteYGuaEnUnidad(r, loteId, loteActualizado, dto)
            : r,
        ),
      );

      if (selectedRecepcion?.id === recepcionId) {
        setSelectedRecepcion((prev) =>
          prev
            ? aplicarLoteYGuaEnUnidad(prev, loteId, loteActualizado, dto)
            : null,
        );
      }
      return loteActualizado;
    } catch (e: unknown) {
      console.error(e);
      notifyError("Error al registrar el peso inicial");
      return null;
    }
  };

  const registrarPesoFinal = async (
    recepcionId: number,
    loteId: number,
    dto: DTO_PesoFinal,
  ) => {
    try {
      const loteActualizado =
        await RecepcionMineralService.registrar_peso_final(loteId, dto);
      notifySuccess("Peso final y neto registrado correctamente");

      setEnProcesoList((prev) =>
        prev.map((r) =>
          r.id === recepcionId
            ? aplicarLoteYGuaEnUnidad(r, loteId, loteActualizado, dto)
            : r,
        ),
      );

      if (selectedRecepcion?.id === recepcionId) {
        setSelectedRecepcion((prev) =>
          prev
            ? aplicarLoteYGuaEnUnidad(prev, loteId, loteActualizado, dto)
            : null,
        );
      }
      return loteActualizado;
    } catch (e: unknown) {
      console.error(e);
      notifyError("Error al registrar el peso final");
      return null;
    }
  };

  const cerrarProceso = async (id: number) => {
    if (closingProcesoId !== null) return;
    const original = enProcesoList.find((r) => r.id === id);
    if (!original) return;

    setClosingProcesoId(id);
    try {
      await RecepcionMineralService.cerrar_proceso(id);
      setEnProcesoList((prev) => prev.filter((r) => r.id !== id));
      if (selectedRecepcion?.id === id) setSelectedRecepcion(null);
      notifySuccess("El pesaje se completó exitosamente.");

      // Refrescar cache de particiones: el `recepcion_estado_pesaje` cambia a
      // 'Pesado' en backend y `canFinalizarParticionLote` lo lee desde ahí.
      const padresAfectados = new Set<number>();
      for (const arr of Object.values(particionesByLote)) {
        for (const p of arr) {
          if (p.id_recepcion_unidad === id)
            padresAfectados.add(p.id_lote_mineral);
        }
      }
      if (padresAfectados.size > 0) {
        await Promise.all([
          refreshLotesPadreParticionados(),
          ...Array.from(padresAfectados).map((idLote) =>
            refreshParticionesLote(idLote),
          ),
        ]);
      }
    } catch (e: unknown) {
      console.error(e);
      const msg = extractApiErrorMessage(
        e,
        "No se pudo cerrar el proceso de balanza",
      );
      notifyError(msg);
    } finally {
      setClosingProcesoId(null);
    }
  };

  // ─── Acciones de particiones desde Balanza ────────────────────────────────

  const crearParticion = async (idLote: number, idRecepcionUnidad: number) => {
    const unidadDestino = enProcesoList.find((r) => r.id === idRecepcionUnidad);
    if (unidadDestino && !unidadDestino.tipo_ingreso) {
      notifyError(
        "Debe definir el tipo de ingreso del vehículo antes de agregar una partición.",
      );
      return null;
    }

    const yaExiste = (particionesByLote[idLote] ?? []).some(
      (p) => p.id_recepcion_unidad === idRecepcionUnidad,
    );
    if (yaExiste) {
      notifyError("Ya existe una partición de este lote en esa unidad.");
      return null;
    }

    setCreatingParticionForLote(idLote);
    try {
      const data = await RecepcionMineralService.crear_particion(idLote, {
        id_recepcion_unidad: idRecepcionUnidad,
      });
      setParticionesByLote((prev) => ({ ...prev, [idLote]: data }));
      notifySuccess("Partición creada correctamente");
      await refreshLotesPadreParticionados();
      return data;
    } catch (e: unknown) {
      console.error(e);
      const msg = extractApiErrorMessage(e, "No se pudo crear la partición");
      notifyError(msg);
      return null;
    } finally {
      setCreatingParticionForLote(null);
    }
  };

  const eliminarParticion = (idParticion: number, idLotePadre: number) => {
    mostrarConfirmacion({
      title: "Eliminar Partición",
      message:
        "¿Está seguro de que desea eliminar esta partición? Se cambiará su estado a Eliminado (baja lógica): la fila se conserva para trazabilidad y los archivos adjuntos y el ticket asociado NO se borran del disco. El cambio quedará registrado en el log de cambios del lote padre.",
      confirmLabel: "Eliminar",
      cancelLabel: "Cancelar",
      tipo: "peligro",
      onConfirm: async () => {
        setDeletingParticionId(idParticion);
        try {
          await RecepcionMineralService.eliminar_particion(idParticion);
          notifySuccess("Partición eliminada correctamente");
          await refreshParticionesLote(idLotePadre);
          await refreshLotesPadreParticionados();
        } catch (e: unknown) {
          console.error(e);
          const msg = extractApiErrorMessage(
            e,
            "No se pudo eliminar la partición",
          );
          notifyError(msg);
        } finally {
          setDeletingParticionId(null);
        }
      },
    });
  };

  const actualizarCamposNoPeso = async (
    idParticion: number,
    idLotePadre: number,
    dto: DTO_UpdateCamposNoPeso,
  ): Promise<boolean> => {
    try {
      const result = await RecepcionMineralService.actualizar_campos_no_peso(
        idParticion,
        dto,
      );
      setParticionesByLote((prev) => ({
        ...prev,
        [idLotePadre]: result.particiones,
      }));
      // Reflejar el cambio en enProcesoList: la unidad que contiene a esta partición
      // necesita refrescar los campos del lote padre (proveedor, zona, etc.).
      await loadRecepciones();
      return true;
    } catch (e: unknown) {
      console.error(e);
      const msg = extractApiErrorMessage(
        e,
        "No se pudieron actualizar los campos del lote",
      );
      notifyError(msg);
      return false;
    }
  };

  const finalizarParticionLote = (
    idLotePadre: number,
    totalParticiones: number,
  ) => {
    console.log("[finalizarParticionLote] CLICK", {
      idLotePadre,
      totalParticiones,
    });
    mostrarConfirmacion({
      title: "Finalizar Lote Particionado",
      message: (
        <>
          ¿Deseas finalizar el proceso de pesaje? Se sumarán los pesos netos de
          sus{" "}
          <strong className="text-indigo-400">{totalParticiones} partes</strong>{" "}
            . Esta acción no se puede deshacer.
        </>
      ),
      confirmLabel: "Finalizar",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        console.log("[finalizarParticionLote] onConfirm START", {
          idLotePadre,
        });
        setFinalizandoLoteId(idLotePadre);
        try {
          console.log("[finalizarParticionLote] llamando endpoint...");
          const result =
            await RecepcionMineralService.finalizar_particion_lote(idLotePadre);
          console.log("[finalizarParticionLote] endpoint OK", { result });
          notifySuccess("Lote particionado finalizado correctamente");
          // Refrescar header (oculta el card del padre finalizado) y la cache
          // de particiones del padre (las hijas siguen visibles hasta cerrar
          // el proceso de cada unidad; el backend ya rechaza crear nuevas
          // particiones a un padre finalizado en `crear_particion`).
          // NO llamamos `loadRecepciones` aquí: finalizar un lote padre no
          // cambia las recepciones activas (sus particiones hijas siguen
          // pendientes de cerrar proceso). Cargar todo de nuevo sería un
          // refetch innecesario que se siente como recarga completa.
          await Promise.all([
            refreshLotesPadreParticionados(),
            refreshParticionesLote(idLotePadre),
          ]);
          console.log("[finalizarParticionLote] OK completo");
        } catch (e: unknown) {
          console.error("[finalizarParticionLote] ERROR", e);
          const msg = extractApiErrorMessage(
            e,
            "No se pudo finalizar el lote particionado",
          );
          notifyError(msg);
        } finally {
          setFinalizandoLoteId(null);
        }
      },
    });
  };

  /**
   * Elimina de forma lógica un lote padre particionado y todas sus particiones.
   * Realiza una limpieza optimista e inmediata de `lotesPadreParticionados` y
   * `particionesByLote`, haciendo que tanto el card del lote padre como los cards
   * de sus particiones hijas desaparezcan instantáneamente de la vista sin parpadeos.
   */
  const eliminarLotePadreParticionado = async (
    idLotePadre: number,
  ): Promise<void> => {
    // 1. Limpieza optimista inmediata del estado local:
    setLotesPadreParticionados((prev) =>
      prev.filter((p) => p.id !== idLotePadre),
    );
    setParticionesByLote((prev) => {
      const next = { ...prev };
      delete next[idLotePadre];
      return next;
    });

    // 2. Ejecutar baja lógica en el backend
    await RecepcionMineralService.eliminar_lote(idLotePadre);

    // 3. Sincronizar en segundo plano
    await Promise.all([
      refreshLotesPadreParticionados(),
      loadRecepciones({ showLoading: false }),
    ]);
  };

  /**
   * Construye el grid unificado de Lotes para una unidad: mezcla lotes regulares
   * (de `lote_mineral`) con particiones (de `particion_lote_mineral`) que tengan
   * `id_recepcion_unidad = ru.id`. Las particiones reemplazan visualmente el slot
   * que ocuparía el lote padre (que está huérfano por diseño).
   *
   * Orden: primero lotes regulares por correlativo ASC, después particiones por letra ASC.
   */
  const getLotesYParticionesDeUnidad = useCallback(
    (ru: RecepcionMineralResponse): LoteOParticionEnUnidad[] => {
      const regulares: LoteOParticionEnUnidad[] = (ru.lotes ?? [])
        .filter((l) => !l.particionado_desde_balanza)
        .map((l) => ({ tipo: "LOTE" as const, lote: l }));

      const particiones: LoteOParticionEnUnidad[] = [];
      Object.values(particionesByLote).forEach((arr) => {
        arr.forEach((p) => {
          if (p.id_recepcion_unidad === ru.id) {
            particiones.push({ tipo: "PARTICION", particion: p });
          }
        });
      });

      particiones.sort((a, b) => {
        const aLetra = a.tipo === "PARTICION" ? a.particion.particion : "";
        const bLetra = b.tipo === "PARTICION" ? b.particion.particion : "";
        return aLetra.localeCompare(bLetra);
      });

      return [...regulares, ...particiones];
    },
    [particionesByLote],
  );

  /**
   * Determina si la unidad está lista para cerrar el proceso de balanza.
   *
   * Reglas:
   *  - Cada lote REGULAR debe tener peso_final registrado.
   *  - Cada PARTICIÓN activa de la unidad debe tener peso_final.
   *  - (El backend valida adicionalmente que el lote padre esté finalizado.)
   *
   * NOTA: el lote PADRE con `particionado_desde_balanza=true` tiene
   * `id_recepcion_unidad = NULL` y por tanto NUNCA aparece en `ru.lotes`
   * (el backend hace INNER JOIN por `id_recepcion_unidad`, ver
   * `Data::get_lotes_by_recepcion`). Se lo representa en pantalla a través
   * de las particiones cacheadas en `particionesByLote`.
   */
  const canCloseProcesoRecepcion = useCallback(
    (ru: RecepcionMineralResponse): boolean => {
      if (!ru.tipo_ingreso) return false;

      const lotesRegulares = ru.lotes ?? [];
      const tieneLotesRegulares = lotesRegulares.length > 0;
      const particionesDeUnidad = Object.values(particionesByLote)
        .flat()
        .filter((p) => p.id_recepcion_unidad === ru.id);

      const tieneContenido =
        tieneLotesRegulares || particionesDeUnidad.length > 0;
      if (!tieneContenido) return false;

      if (
        lotesRegulares.some((l) => l.peso_final === null || l.peso_final <= 0)
      )
        return false;
      if (
        particionesDeUnidad.some(
          (p) => p.peso_final === null || p.peso_final <= 0,
        )
      )
        return false;

      return true;
    },
    [particionesByLote],
  );

  /**
   * Determina si un lote PADRE particionado está listo para FINALIZAR.
   *
   * Reglas:
   *  - Debe tener al menos 2 particiones activas.
   *  - Todas las particiones deben tener peso_final registrado.
   *  - Todas las particiones deben vivir en una unidad con `estado_pesaje === 'Pesado'`
   *    (lo cual se logra cerrando el proceso de cada unidad huésped).
   *
   * Devuelve:
   *  - `ok`: true sólo si todos los requisitos están cumplidos.
   *  - `motivo`: descripción legible del bloqueo (si lo hay) para mostrar
   *    debajo de la lista de requisitos en el tooltip.
   *  - `requisitos`: lista de los 3 requisitos con su estado individual,
   *    para renderizar el tooltip como checklist `(✓)` / `( )`.
   */
  type RequisitoFinalizar = { nombre: string; cumplido: boolean };
  type CanFinalizarResultado = {
    ok: boolean;
    motivo: string | null;
    requisitos: RequisitoFinalizar[];
  };

  const canFinalizarParticionLote = useCallback(
    (padre: RES_LotePadreParticionado): CanFinalizarResultado => {
      if (padre.particion_finalizada) {
        return {
          ok: false,
          motivo: "El lote ya fue finalizado.",
          requisitos: [
            { nombre: "Al menos 2 particiones activas", cumplido: true },
            { nombre: "Todas las particiones pesadas", cumplido: true },
            {
              nombre: "Las unidades anfitrionas pesadas por completo",
              cumplido: true,
            },
          ],
        };
      }

      const total = padre.total_particiones;
      const cumplio2 = total >= 2;

      const particiones = particionesByLote[padre.id] ?? [];
      const cargando = particiones.length !== total;
      const cumplioPeso =
        !cargando &&
        particiones.every((p) => p.peso_final !== null && p.peso_final > 0);
      const cumplioPesado =
        !cargando &&
        particiones.length > 0 &&
        particiones.every((p) => p.recepcion_estado_pesaje === "Pesado");

      const requisitos: RequisitoFinalizar[] = [
        { nombre: "Al menos 2 particiones activas", cumplido: cumplio2 },
        { nombre: "Todas las particiones pesadas", cumplido: cumplioPeso },
        {
          nombre: "Las unidades anfitrionas pesadas por completo",
          cumplido: cumplioPesado,
        },
      ];

      const ok = cumplioPeso && cumplio2 && cumplioPesado;

      let motivo: string | null = null;
      if (cargando) {
        motivo = "Cargando particiones del lote padre…";
      } else if (!cumplio2) {
        motivo = `Se requieren al menos 2 particiones (hay ${total}).`;
      } else if (!cumplioPeso) {
        const sinPesoFinal = particiones.filter(
          (p) => p.peso_final === null || p.peso_final <= 0,
        ).length;
        motivo = `Faltan ${sinPesoFinal} partición(es) por pesar.`;
      } else if (!cumplioPesado) {
        const sinCerrar = particiones.filter(
          (p) => p.recepcion_estado_pesaje !== "Pesado",
        ).length;
        motivo = `Debe cerrar el proceso de ${sinCerrar} unidad(es) anfitriona(s).`;
      }

      return { ok, motivo, requisitos };
    },
    [particionesByLote],
  );

  /**
   * Devuelve la etiqueta de proveedor del lote PADRE para agrupar en el header.
   * El proveedor se setea en cascada cuando se pesa la primera partición (vía
   * `persistir_campos_no_peso_en_padre` en backend) y el backend lo hidrata
   * en cada `RES_ParticionBalanza`. Mientras no haya particiones pesadas, el
   * proveedor es desconocido y el hook devuelve `null` — el page renderiza
   * esos padres sin agrupar (mismo comportamiento que antes).
   *
   * Preferencia: nombre del proveedor > id como fallback.
   */
  const getProveedorDePadre = useCallback(
    (padre: RES_LotePadreParticionado): string | null => {
      const particiones = particionesByLote[padre.id] ?? [];
      for (const p of particiones) {
        if (p.proveedor_nombre) return p.proveedor_nombre;
        if (p.id_proveedor_minero != null) {
          return `id-${p.id_proveedor_minero}`;
        }
      }

      return null;
    },
    [particionesByLote],
  );

  return {
    sinPesarList,
    enProcesoList,
    loading,
    selectedRecepcion,
    setSelectedRecepcion,
    validatingField,
    deletingLoteId,
    creatingLote,
    iniciandoProcesoId,
    closingProcesoId,
    lotesPadreParticionados,
    loadingLotesPadre,
    particionesByLote,
    loadingParticionesByLote,
    deletingParticionId,
    creatingParticionForLote,
    finalizandoLoteId,
    loadRecepciones,
    iniciarProceso,
    validarCampo,
    actualizarTipoIngreso,
    crearLote,
    actualizarInformacionLote,
    actualizarInformacionParticion,
    eliminarLote,
    registrarPesoInicial,
    registrarPesoFinal,
    actualizarLoteLocal,
    actualizarRecepcionLocal,
    actualizarParticionLocal,
    actualizarDetalleDistribucion,
    cerrarProceso,
    crearParticion,
    eliminarParticion,
    actualizarCamposNoPeso,
    finalizarParticionLote,
    eliminarLotePadreParticionado,
    refreshParticionesLote,
    refreshLotesPadreParticionados,
    getLotesYParticionesDeUnidad,
    canCloseProcesoRecepcion,
    canFinalizarParticionLote,
    getProveedorDePadre,
  };
};
