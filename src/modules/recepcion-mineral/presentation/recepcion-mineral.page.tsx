import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Grid,
  Paper,
  Text,
  Group,
  Center,
  Loader,
  Stack,
  Badge,
  Divider,
} from "@mantine/core";
import { IconScale } from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { mostrarConfirmacion } from "../../../presentation/utils/modal-confirmacion";
import { useRecepcionMineral } from "../hooks/useRecepcionMineral";
import { AuxService } from "../../../service/auxiliar.service";
import { RecepcionMineralService } from "../service/recepcion-mineral.service";
import {
  ModalLoteBalanza,
  type TabModalLoteBalanza,
} from "./components/modal-lote-balanza";
import { CardProcesoBalanza } from "./components/card-proceso-balanza";
import { CardDistribucionBalanza } from "./components/card-distribucion-balanza";
import { CardLotePadreParticionado } from "./components/card-lote-padre-particionado";
import { buildLotePadreVirtual } from "./utils/lote-padre-virtual";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import {
  DateRangeFilter,
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import type { RES_EmpresaTransporte } from "../../../service/responses/empresa-transporte";
import type { RES_TipoVehiculo } from "../../../service/responses/tipo-vehiculo";
import type { RES_Conductor } from "../../../service/responses/conductor";
import type { RES_Vehiculo } from "../../../service/responses/vehiculo";
import type {
  RES_LoteMineral,
  RES_ParticionBalanza,
  RES_LotePadreParticionado,
} from "../service/recepcion-mineral.responses";
import type {
  DTO_PesoInicialParticion,
  DTO_PesoFinalParticion,
} from "../service/recepcion-mineral.requests";
import { useTicketBalanza } from "../hooks/useTicketBalanza";
import { useNotify } from "../../../hooks/useNotify";
import { onSocketEvent } from "../../../service/_socket.ts";
import { SOCKET_UNIDADES_PESAR } from "../../../shared/variables/socket-eventos";
import type { EVT_UnidadesParaPesar } from "../../../shared/interfaces/unidades-para-pesar";

export const RecepcionMineralPage = () => {
  useTitlePage("Pesaje", true);

  const {
    printTicketBalanza,
    printTicketBalanzaParticion,
    generarPdfTicketLote,
    generarPdfTicketParticion,
  } = useTicketBalanza();
  const { notifyError, notifySuccess } = useNotify();

  // Filtro de rango de fechas para las unidades que inician pesaje.
  // Por defecto: la última semana. Filtra por la fecha de ingreso de la unidad en backend.
  const [fechaInicio, setFechaInicio] = useState<string | null>(
    defaultFechaInicio(),
  );
  const [fechaFin, setFechaFin] = useState<string | null>(defaultFechaFin());

  const {
    sinPesarList,
    enProcesoList,
    loading,
    setSelectedRecepcion,
    validarCampo,
    actualizarTipoIngreso,
    deletingLoteId,
    iniciandoProcesoId,
    closingProcesoId,
    iniciarProceso,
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
    loadRecepciones,
    lotesPadreParticionados,
    loadingLotesPadre,
    particionesByLote,
    loadingParticionesByLote,
    deletingParticionId,
    finalizandoLoteId,
    crearParticion,
    eliminarParticion,
    finalizarParticionLote,
    eliminarLotePadreParticionado,
    refreshParticionesLote,
    getLotesYParticionesDeUnidad,
    canCloseProcesoRecepcion,
    canFinalizarParticionLote,
    getProveedorDePadre,
  } = useRecepcionMineral(fechaInicio, fechaFin);

  const getFullPlaca = (placa: string | null) => {
    return placa || "SIN PLACA";
  };

  // Catálogos para el panel de la unidad (izquierda) y modal de lote
  const [empresas, setEmpresas] = useState<RES_EmpresaTransporte[]>([]);
  const [tiposVehiculo, setTiposVehiculo] = useState<RES_TipoVehiculo[]>([]);
  const [vehiculos, setVehiculos] = useState<RES_Vehiculo[]>([]);
  const [conductores, setConductores] = useState<RES_Conductor[]>([]);

  // Modal unificado de lote/partición (Tab 1: Información | Tab 2: Balanza)
  const [modalLoteState, setModalLoteState] = useState<{
    opened: boolean;
    recepcionId: number | null;
    lote: RES_LoteMineral | null;
    particion: RES_ParticionBalanza | null;
    tabInicial: TabModalLoteBalanza;
  }>({
    opened: false,
    recepcionId: null,
    lote: null,
    particion: null,
    tabInicial: "informacion",
  });

  const abrirModalNuevoLote = (recepcionId: number) => {
    setModalLoteState({
      opened: true,
      recepcionId,
      lote: null,
      particion: null,
      tabInicial: "informacion",
    });
  };

  const abrirModalLote = (
    recepcionId: number,
    lote: RES_LoteMineral,
    tabInicial: TabModalLoteBalanza,
  ) => {
    setModalLoteState({
      opened: true,
      recepcionId,
      lote,
      particion: null,
      tabInicial,
    });
  };

  const abrirModalParticion = (
    recepcionId: number,
    particion: RES_ParticionBalanza,
    lotePadre: RES_LoteMineral,
    tabInicial: TabModalLoteBalanza,
  ) => {
    setModalLoteState({
      opened: true,
      recepcionId,
      lote: lotePadre,
      particion,
      tabInicial,
    });
  };

  const cerrarModalLote = () => {
    setModalLoteState((prev) => ({ ...prev, opened: false }));
  };

  // Drop state: id de la unidad sobre la que se está arrastrando un card del lote padre.
  const [dragOverRecepcionId, setDragOverRecepcionId] = useState<number | null>(
    null,
  );
  const [draggingLotePadreId, setDraggingLotePadreId] = useState<number | null>(
    null,
  );
  const [eliminandoLotePadreId, setEliminandoLotePadreId] = useState<
    number | null
  >(null);

  /**
   * Referencia al cargador de recepciones vigente.
   *
   * El hook recrea `loadRecepciones` en cada render, así que la suscripción
   * de WebSocket (que se monta una sola vez) no puede depender de su
   * identidad: guarda la última versión en un ref y la usa al disparar.
   */
  const loadRecepcionesRef = useRef(loadRecepciones);
  useEffect(() => {
    loadRecepcionesRef.current = loadRecepciones;
  });

  /**
   * WebSocket: el backend avisa cuando hay una unidad nueva disponible para
   * pesar (ingreso directo de una recepción o confirmación de una
   * programación de recepción o de despacho). La lista se refresca sola,
   * sin que el operador tenga que recargar la página.
   */
  useEffect(() => {
    let temporizador: ReturnType<typeof setTimeout> | null = null;

    const channel = onSocketEvent(
      SOCKET_UNIDADES_PESAR.canal,
      SOCKET_UNIDADES_PESAR.evento,
      (data: EVT_UnidadesParaPesar) => {
        console.log("[Recepción Mineral] Unidad para pesar actualizada:", data);

        // Varias acciones pueden llegar juntas (p.ej. confirmar una
        // programación de despacho habilita la unidad y su distribución):
        // se agrupan en un solo refresco.
        if (temporizador) clearTimeout(temporizador);
        temporizador = setTimeout(() => {
          void loadRecepcionesRef.current({ showLoading: false });
        }, 300);
      },
    );

    return () => {
      if (temporizador) clearTimeout(temporizador);
      channel.stopListening(`.${SOCKET_UNIDADES_PESAR.evento}`);
    };
  }, []);

  // Carga perezosa de particiones para cada lote padre que aparece en el header.
  // Incluye también los padres ya finalizados: sus particiones hijas deben
  // seguir visibles hasta cerrar el proceso de cada unidad. El card del padre
  // en el header global se oculta vía `lotesPadreActivos` (línea ~315).
  useEffect(() => {
    lotesPadreParticionados.forEach((padre) => {
      const cached = particionesByLote[padre.id];
      const loading = loadingParticionesByLote[padre.id];
      if (!cached && !loading) {
        void refreshParticionesLote(padre.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lotesPadreParticionados.length]);

  const getTipoIngresoDePadre = useCallback(
    (idLote: number): string | null => {
      const padre = lotesPadreParticionados.find((l) => l.id === idLote);
      if (padre?.tipo_ingreso) return padre.tipo_ingreso;

      const particiones = particionesByLote[idLote] ?? [];
      for (const p of particiones) {
        const ru = enProcesoList.find((r) => r.id === p.id_recepcion_unidad);
        if (ru?.tipo_ingreso) return ru.tipo_ingreso;
      }
      return null;
    },
    [lotesPadreParticionados, particionesByLote, enProcesoList],
  );

  // Handler del drop: se dispara a nivel window porque el onDragOver/onDrop del
  // card-proceso-balanza no tiene acceso directo al id del lote padre que se arrastra.
  // Usamos window.addEventListener porque el drop ocurre sobre el card de la unidad,
  // pero el evento se propaga al window.
  useEffect(() => {
    const onWindowDragOver = (e: DragEvent) => {
      const hasLoteType = e.dataTransfer?.types.includes(
        "application/lote-particionar",
      );
      console.log("[DRAG-DIAG] window.dragover", {
        hasLoteType,
        targetTag: (e.target as HTMLElement | null)?.tagName,
        types: e.dataTransfer ? Array.from(e.dataTransfer.types) : null,
      });
      if (hasLoteType) {
        e.preventDefault();
      }
    };
    const onWindowDrop = (e: DragEvent) => {
      const idLoteStr = e.dataTransfer?.getData("application/lote-particionar");
      const target = e.target as HTMLElement | null;
      const hasLoteType = e.dataTransfer?.types.includes(
        "application/lote-particionar",
      );
      console.log("[DRAG-DIAG] window.drop", {
        idLoteStr,
        hasLoteType,
        targetTag: target?.tagName,
        targetClasses: target?.className,
        unidadCardFound: !!target?.closest("[data-unidad-id]"),
        unidadCardId: target
          ?.closest("[data-unidad-id]")
          ?.getAttribute("data-unidad-id"),
      });
      // Buscamos el card de unidad ancestor del target.
      const unidadCard = target?.closest("[data-unidad-id]");
      if (idLoteStr && unidadCard) {
        e.preventDefault();
        const idRecepcion = Number(unidadCard.getAttribute("data-unidad-id"));
        const idLote = Number(idLoteStr);
        if (idRecepcion && idLote) {
          const yaExisteEnUnidad = (particionesByLote[idLote] ?? []).some(
            (p) => p.id_recepcion_unidad === idRecepcion,
          );
          if (yaExisteEnUnidad) {
            notifyError("Ya existe una partición de este lote en esa unidad.");
            setDragOverRecepcionId(null);
            return;
          }

          // Datos para el modal de confirmación.
          const lotePadre = lotesPadreParticionados.find(
            (l) => l.id === idLote,
          );
          const unidadDestino = enProcesoList.find((r) => r.id === idRecepcion);
          if (unidadDestino && !unidadDestino.tipo_ingreso) {
            notifyError(
              "Debe definir el tipo de ingreso del vehículo antes de agregar una partición.",
            );
            setDragOverRecepcionId(null);
            setDraggingLotePadreId(null);
            return;
          }
          const tipoIngresoPadre = getTipoIngresoDePadre(idLote);
          if (
            unidadDestino &&
            tipoIngresoPadre &&
            unidadDestino.tipo_ingreso !== tipoIngresoPadre
          ) {
            notifyError(
              `No se puede soltar este lote en una unidad de "${unidadDestino.tipo_ingreso}": pertenece a "${tipoIngresoPadre}".`,
            );
            setDragOverRecepcionId(null);
            setDraggingLotePadreId(null);
            return;
          }
          const placaDestino =
            unidadDestino && typeof unidadDestino.vehiculo_placa === "string"
              ? unidadDestino.vehiculo_placa
              : null;
          console.log(
            "[DRAG-DIAG] window.drop -> llamando a mostrarConfirmacion",
            {
              idLote,
              idRecepcion,
              lotePadreCorrelativo: lotePadre?.correlativo,
              placaDestino,
            },
          );
          const modalId = mostrarConfirmacion({
            title: "Crear Partición",
            message: (
              <>
                ¿Crear una nueva partición del lote{" "}
                <strong className="text-indigo-400">
                  {lotePadre?.correlativo ?? `#${idLote}`}
                </strong>{" "}
                en la unidad{" "}
                <strong className="text-indigo-400">
                  {placaDestino ?? `#${idRecepcion}`}
                </strong>
                ?
              </>
            ),
            confirmLabel: "Crear Partición",
            cancelLabel: "Cancelar",
            onConfirm: async () => {
              const particiones = await crearParticion(idLote, idRecepcion);
              if (!particiones || particiones.length === 0) return;

              // La partición recién creada es la que quedó en la unidad
              // destino; se abre su modal de peso inicial.
              const nueva =
                [...particiones]
                  .reverse()
                  .find((p) => p.id_recepcion_unidad === idRecepcion) ??
                particiones[particiones.length - 1];

              abrirModalParticion(
                idRecepcion,
                nueva,
                buildLotePadreVirtual(
                  idLote,
                  nueva,
                  unidadDestino?.id_proveedor_minero ?? null,
                  unidadDestino ?? null,
                ),
                "balanza",
              );
            },
          });
          console.log("[DRAG-DIAG] mostrarConfirmacion devolvió modalId", {
            modalId,
          });
        }
      }
      setDragOverRecepcionId(null);
      setDraggingLotePadreId(null);
    };
    console.log("[DRAG-DIAG] useEffect -> registrando listeners window");
    window.addEventListener("dragover", onWindowDragOver);
    window.addEventListener("drop", onWindowDrop);
    return () => {
      console.log("[DRAG-DIAG] useEffect cleanup -> removiendo listeners");
      window.removeEventListener("dragover", onWindowDragOver);
      window.removeEventListener("drop", onWindowDrop);
    };
  }, [
    crearParticion,
    enProcesoList,
    getTipoIngresoDePadre,
    lotesPadreParticionados,
    particionesByLote,
    notifyError,
  ]);

  const handleParticionPesoInicial = useCallback(
    async (
      idParticion: number,
      _idLotePadre: number,
      dto: DTO_PesoInicialParticion,
    ): Promise<RES_ParticionBalanza | null> => {
      try {
        const updated =
          await RecepcionMineralService.registrar_peso_inicial_particion(
            idParticion,
            dto,
          );
        notifySuccess("Peso inicial registrado correctamente");
        actualizarParticionLocal(updated, dto);
        return updated;
      } catch (e) {
        console.error(e);
        notifyError("No se pudo registrar el peso inicial de la partición");
        return null;
      }
    },
    [actualizarParticionLocal, notifyError, notifySuccess],
  );

  /**
   * Handler para registrar el PESO FINAL de una partición. Análogo al handler
   * de peso inicial.
   */
  const handleParticionPesoFinal = useCallback(
    async (
      idParticion: number,
      _idLotePadre: number,
      dto: DTO_PesoFinalParticion,
    ): Promise<RES_ParticionBalanza | null> => {
      try {
        const updated =
          await RecepcionMineralService.registrar_peso_final_particion(
            idParticion,
            dto,
          );
        notifySuccess("Peso final registrado correctamente");
        actualizarParticionLocal(updated, dto);
        return updated;
      } catch (e) {
        console.error(e);
        notifyError("No se pudo registrar el peso final de la partición");
        return null;
      }
    },
    [actualizarParticionLocal, notifyError, notifySuccess],
  );

  const handleEliminarLotePadre = useCallback(
    (lotePadreId: number, correlativo: string) => {
      mostrarConfirmacion({
        title: "Eliminar Lote Padre",
        message: (
          <div className="space-y-1.5">
            <p className="text-zinc-300">
              ¿Está seguro de que desea eliminar el lote{" "}
              <span className="font-mono font-bold text-red-400">
                {correlativo}
              </span>
              ?
            </p>
            <p className="text-xs text-zinc-400">
              Esta acción eliminará de forma lógica el lote padre y todas sus
              particiones asociadas.
            </p>
          </div>
        ),
        confirmLabel: "Eliminar",
        cancelLabel: "Cancelar",
        tipo: "peligro",
        onConfirm: async () => {
          setEliminandoLotePadreId(lotePadreId);
          try {
            await eliminarLotePadreParticionado(lotePadreId);
            notifySuccess(
              `Lote ${correlativo} y sus particiones eliminados correctamente.`,
            );
          } catch (e: unknown) {
            console.error(e);
            notifyError("No se pudo eliminar el lote padre.");
          } finally {
            setEliminandoLotePadreId(null);
          }
        },
      });
    },
    [eliminarLotePadreParticionado, notifyError, notifySuccess],
  );

  const catalogosUnidadLoadedRef = useRef(false);

  // Carga diferida de catálogos de edición solo cuando hay unidades en proceso.
  useEffect(() => {
    if (enProcesoList.length === 0 || catalogosUnidadLoadedRef.current) return;
    catalogosUnidadLoadedRef.current = true;
    let isMounted = true;
    const load = async () => {
      try {
        const [resEmp, resTipos, resVeh, resCond] = await Promise.all([
          AuxService.get_empresas_transporte(),
          AuxService.get_tipos_vehiculo(),
          AuxService.get_vehiculos(),
          AuxService.get_conductores(),
        ]);
        if (isMounted) {
          setEmpresas(resEmp);
          setTiposVehiculo(resTipos);
          setVehiculos(resVeh);
          setConductores(resCond);
        }
      } catch (e) {
        catalogosUnidadLoadedRef.current = false;
        console.error("Error al cargar catálogos para edición", e);
      }
    };
    void load();
    return () => {
      isMounted = false;
    };
  }, [enProcesoList.length]);

  const unidadesAOperar = enProcesoList;

  const loadingParticiones =
    loadingLotesPadre ||
    lotesPadreParticionados.some(
      (padre) =>
        Boolean(loadingParticionesByLote[padre.id]) ||
        particionesByLote[padre.id] === undefined,
    );

  // Solo se renderizan los lotes padre que aún no fueron finalizados. Si el
  // backend sigue trayendo al padre finalizado en `get_lotes_padre_particionados`,
  // este filtro evita que su card vuelva a aparecer en el header global.
  const lotesPadreActivos = lotesPadreParticionados.filter(
    (p) => !p.particion_finalizada,
  );

  /**
   * Agrupa los lotes padre activos por etiqueta de proveedor.
   *  - `conProveedorPorGrupo`: Map<etiqueta, lotes[]> para los que ya tienen
   *    proveedor definido (vía cascada al pesar la primera partición).
   *  - `sinProveedor`: padres cuyo proveedor aún no está definido → se
   *    renderizan sin agrupar (mismo comportamiento que antes del agrupamiento).
   */
  const { conProveedorPorGrupo, sinProveedor } = useMemo(() => {
    const grupos = new Map<string, RES_LotePadreParticionado[]>();
    const sinProv: RES_LotePadreParticionado[] = [];
    for (const padre of lotesPadreActivos) {
      const label = getProveedorDePadre(padre);
      if (label === null) {
        sinProv.push(padre);
        continue;
      }
      const arr = grupos.get(label) ?? [];
      arr.push(padre);
      grupos.set(label, arr);
    }
    return { conProveedorPorGrupo: grupos, sinProveedor: sinProv };
  }, [lotesPadreActivos, getProveedorDePadre]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {loading && (
        <Center className="py-12">
          <Loader color="indigo" size="md" />
        </Center>
      )}

      {!loading && (
        <Grid gutter="xs">
          {/* Lateral Izquierdo: Unidades en Planta (Sin Pesar) */}
          <Grid.Col span={{ base: 12, sm: 2.3 }}>
            <Paper
              radius="lg"
              p="md"
              className="bg-zinc-950/40 border border-zinc-900/80 min-h-125 h-full flex flex-col gap-4"
            >
              <div className="pb-3 flex items-center gap-2 w-full">
                <div className="flex-1 min-w-0">
                  <DateRangeFilter
                    fechaInicio={fechaInicio}
                    fechaFin={fechaFin}
                    onFechaInicioChange={setFechaInicio}
                    onFechaFinChange={setFechaFin}
                    defaultDaysBack={7}
                  />
                </div>
                <RefreshButton
                  onClick={loadRecepciones}
                  loading={loading}
                  label="Recargar unidades"
                  className="mt-6"
                />
              </div>

              <Stack gap="sm" className="flex-1 overflow-y-auto pr-1">
                {sinPesarList.length === 0 ? (
                  <Center className="h-40 flex-col gap-2">
                    <Text
                      size="xs"
                      c="dimmed"
                      ta="center"
                      className="italic"
                      fw={500}
                    >
                      No hay unidades pendientes de pesaje en esta sucursal.
                    </Text>
                  </Center>
                ) : (
                  sinPesarList.map((ru) => {
                    const formatFechaHora = (
                      s: string | null | undefined,
                    ): { fecha: string; hora: string } => {
                      if (!s) return { fecha: "---", hora: "---" };
                      const d = new Date(s);
                      if (isNaN(d.getTime()))
                        return { fecha: "---", hora: "---" };
                      const pad = (n: number) => n.toString().padStart(2, "0");
                      return {
                        fecha: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
                        hora: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
                      };
                    };
                    const { fecha: formattedDate, hora: formattedTime } =
                      formatFechaHora(ru.fecha_hora_ingreso);
                    const estaIniciando = iniciandoProcesoId === ru.id;

                    return (
                      <Paper
                        key={ru.id}
                        data-unidad-id={ru.id}
                        radius="lg"
                        p={0}
                        onClick={() => {
                          if (estaIniciando || iniciandoProcesoId !== null) {
                            return;
                          }
                          if (ru.estado_pesaje === "Sin Pesar") {
                            mostrarConfirmacion({
                              title: "Confirmar Inicio de Pesaje",
                              confirmLabel: "Iniciar",
                              cancelLabel: "Cancelar",
                              message: (
                                <>
                                  ¿Desea iniciar el proceso de pesaje para el
                                  vehiculo{" "}
                                  <strong className="text-indigo-400">
                                    "{getFullPlaca(ru.vehiculo_placa)}"
                                  </strong>
                                  ?
                                </>
                              ),
                              onConfirm: () => {
                                iniciarProceso(ru.id);
                              },
                            });
                          } else {
                            setSelectedRecepcion(ru);
                          }
                        }}
                        className={`border transition-all duration-200 select-none overflow-hidden flex flex-col relative bg-zinc-950/30 border-zinc-900/80 ${
                          estaIniciando
                            ? "cursor-wait opacity-80"
                            : iniciandoProcesoId !== null
                              ? "cursor-not-allowed opacity-60"
                              : "cursor-pointer"
                        }`}
                      >
                        {estaIniciando && (
                          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-zinc-950/80 backdrop-blur-[1px]">
                            <Loader size="xs" color="indigo" />
                            <Text size="xs" fw={600} c="indigo.3">
                              Iniciando pesaje...
                            </Text>
                          </div>
                        )}
                        {/* Header: Placa + Badge tipo ingreso */}
                        <div className={`py-2.5 px-3  bg-zinc-900 `}>
                          <Group justify="space-between" align="center">
                            <Text size="xs" fw={800} c={"lime"}>
                              {getFullPlaca(ru.vehiculo_placa)}
                            </Text>
                            <Badge
                              size="sm"
                              variant="filled"
                              radius="sm"
                              color={
                                ru.tipo_ingreso === "Despacho de Mineral"
                                  ? "yellow"
                                  : ru.tipo_ingreso === "Otros Servicios"
                                    ? "blue"
                                    : ru.tipo_ingreso === "Recepción de Mineral"
                                      ? "teal"
                                      : "gray"
                              }
                              className="text-white"
                            >
                              {ru.tipo_ingreso === "Despacho de Mineral"
                                ? "Despacho"
                                : ru.tipo_ingreso === "Otros Servicios"
                                  ? "Otros Serv."
                                  : ru.tipo_ingreso === "Recepción de Mineral"
                                    ? "Recepción"
                                    : "Sin asignar"}
                            </Badge>
                          </Group>
                        </div>

                        {/* Body: Fechas */}
                        <div className="p-3 space-y-2 bg-gray-900">
                          <div className="flex justify-between items-center gap-2">
                            <Text size="11px" className="uppercase" fw={700}>
                              Fecha Ingreso
                            </Text>
                            <Text
                              size="xs"
                              className="teal"
                              fw={700}
                              c={"teal"}
                            >
                              {formattedDate}
                            </Text>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <Text size="11px" className="uppercase" fw={700}>
                              Hora Ingreso
                            </Text>
                            <Text
                              size="xs"
                              className="uppercase"
                              fw={700}
                              c={"blue"}
                            >
                              {formattedTime}
                            </Text>
                          </div>
                        </div>
                      </Paper>
                    );
                  })
                )}
              </Stack>
            </Paper>
          </Grid.Col>

          {/* Área Central: Proceso de Pesaje y Lotes */}
          <Grid.Col span={{ base: 12, sm: 9.7 }}>
            <Paper
              radius="lg"
              p="md"
              className="bg-zinc-950/40 border border-zinc-900/80 min-h-125 h-full flex flex-col gap-2 "
            >
              {/* Header GLOBAL: agrupa el título y los cards de lotes padre particionados */}
              <div className="flex items-center gap-2 flex-wrap">
                <Text size="sm" fw={700} className="text-zinc-200">
                  Proceso de Pesaje
                </Text>
                {lotesPadreActivos.length > 0 && (
                  <Group gap={6} wrap="wrap" align="center">
                    {/* Padres agrupados por proveedor (uno por Paper, label arriba) */}
                    {[...conProveedorPorGrupo.entries()].map(
                      ([label, padres], index, arr) => (
                        <div
                          key={`grupo-${label}`}
                          className="flex items-stretch gap-2"
                        >
                          <div className="flex flex-col">
                            <Text
                              size="10px"
                              fw={700}
                              tt="uppercase"
                              className="pb-1"
                            >
                              {label}
                            </Text>

                            <Group gap={4}>
                              {padres.map((padre) => (
                                <CardLotePadreParticionado
                                  key={padre.id}
                                  padre={padre}
                                  isFinalizando={finalizandoLoteId === padre.id}
                                  isEliminando={
                                    eliminandoLotePadreId === padre.id
                                  }
                                  validacionFinalizar={canFinalizarParticionLote(
                                    padre,
                                  )}
                                  onFinalizar={finalizarParticionLote}
                                  onEliminar={handleEliminarLotePadre}
                                  onDragStart={(id) =>
                                    setDraggingLotePadreId(id)
                                  }
                                  onDragEnd={() => {
                                    setDragOverRecepcionId(null);
                                    setDraggingLotePadreId(null);
                                  }}
                                />
                              ))}
                            </Group>
                          </div>

                          {/* Solo muestra el divider si hay otro grupo después o si existen lotes sin proveedor */}
                          {(index < arr.length - 1 ||
                            sinProveedor.length > 0) && (
                            <Divider orientation="vertical" mx={4} />
                          )}
                        </div>
                      ),
                    )}
                    {/* Padres sin proveedor asignado: se renderizan sueltos (sin agrupar) */}
                    {sinProveedor.map((padre) => (
                      <CardLotePadreParticionado
                        key={padre.id}
                        padre={padre}
                        isFinalizando={finalizandoLoteId === padre.id}
                        isEliminando={eliminandoLotePadreId === padre.id}
                        validacionFinalizar={canFinalizarParticionLote(padre)}
                        onFinalizar={finalizarParticionLote}
                        onEliminar={handleEliminarLotePadre}
                        onDragStart={(id) => setDraggingLotePadreId(id)}
                        onDragEnd={() => {
                          setDragOverRecepcionId(null);
                          setDraggingLotePadreId(null);
                        }}
                      />
                    ))}
                  </Group>
                )}
              </div>

              {/* Contenido Dinámico */}
              {unidadesAOperar.length === 0 ? (
                <div className="flex-1 flex flex-col justify-center items-center py-12 gap-3">
                  <IconScale size={48} className="text-zinc-600 stroke-[1.5]" />
                  <Text size="sm" c="dimmed" ta="center">
                    Ningún proceso de pesaje activo. Seleccione una unidad del
                    listado izquierdo para iniciar su pesaje.
                  </Text>
                </div>
              ) : (
                <div className="flex-1 flex flex-col gap-8 overflow-y-auto min-h-0 pr-2">
                  {unidadesAOperar.map((ru) => {
                    const esDespacho =
                      ru.tipo_ingreso === "Despacho de Mineral";
                    if (esDespacho) {
                      return (
                        <div
                          key={ru.id}
                          className={`transition-opacity ${
                            draggingLotePadreId !== null ? "opacity-35" : ""
                          }`}
                        >
                          <CardDistribucionBalanza
                            ru={ru}
                            empresas={empresas}
                            tiposVehiculo={tiposVehiculo}
                            vehiculos={vehiculos}
                            conductores={conductores}
                            validarCampo={validarCampo}
                            onDetalleUpdated={(actualizado) => {
                              actualizarDetalleDistribucion(ru.id, actualizado);
                            }}
                            actualizarTipoIngreso={actualizarTipoIngreso}
                            cerrarProceso={cerrarProceso}
                            closingProcesoId={closingProcesoId}
                          />
                        </div>
                      );
                    }
                    const tipoIngresoPadreDragging =
                      draggingLotePadreId !== null
                        ? getTipoIngresoDePadre(draggingLotePadreId)
                        : null;
                    const dragTargetEstado: "disponible" | "ocupada" | null =
                      draggingLotePadreId === null
                        ? null
                        : !ru.tipo_ingreso ||
                            (tipoIngresoPadreDragging !== null &&
                              ru.tipo_ingreso !== tipoIngresoPadreDragging) ||
                            (
                              particionesByLote[draggingLotePadreId] ?? []
                            ).some((p) => p.id_recepcion_unidad === ru.id)
                          ? "ocupada"
                          : "disponible";
                    return (
                      <CardProcesoBalanza
                        key={ru.id}
                        ru={ru}
                        empresas={empresas}
                        tiposVehiculo={tiposVehiculo}
                        vehiculos={vehiculos}
                        conductores={conductores}
                        setSelectedRecepcionIdForLote={(id) =>
                          abrirModalNuevoLote(id)
                        }
                        setCondicionModalOpen={(val) => {
                          if (!val) cerrarModalLote();
                        }}
                        deletingLoteId={deletingLoteId}
                        closingProcesoId={closingProcesoId}
                        validarCampo={validarCampo}
                        actualizarTipoIngreso={actualizarTipoIngreso}
                        eliminarLote={eliminarLote}
                        printTicketBalanza={printTicketBalanza}
                        printTicketBalanzaParticion={
                          printTicketBalanzaParticion
                        }
                        onEditarInfoLote={(lote) =>
                          abrirModalLote(ru.id, lote, "informacion")
                        }
                        setActiveLotePesoInicial={(lote) =>
                          abrirModalLote(ru.id, lote, "balanza")
                        }
                        setActiveLotePesoFinal={(lote) =>
                          abrirModalLote(ru.id, lote, "balanza")
                        }
                        onEditarInfoParticion={(p, lote) =>
                          abrirModalParticion(ru.id, p, lote, "informacion")
                        }
                        setActiveParticionPesoInicial={(p, lote) =>
                          abrirModalParticion(ru.id, p, lote, "balanza")
                        }
                        setActiveParticionPesoFinal={(p, lote) =>
                          abrirModalParticion(ru.id, p, lote, "balanza")
                        }
                        cerrarProceso={cerrarProceso}
                        deletingParticionId={deletingParticionId}
                        eliminarParticion={eliminarParticion}
                        isDragOver={dragOverRecepcionId === ru.id}
                        dragTargetEstado={dragTargetEstado}
                        loadingItems={loadingParticiones}
                        onRecepcionUpdated={actualizarRecepcionLocal}
                        onDragOverRecepcion={(id: number) =>
                          setDragOverRecepcionId(id)
                        }
                        onDragLeaveRecepcion={() =>
                          setDragOverRecepcionId(null)
                        }
                        getLotesYParticionesDeUnidad={
                          getLotesYParticionesDeUnidad
                        }
                        canCloseProcesoRecepcion={canCloseProcesoRecepcion}
                      />
                    );
                  })}
                </div>
              )}
            </Paper>
          </Grid.Col>
        </Grid>
      )}

      {/* Modal unificado de lote/partición: Tab Información + Tab Balanza */}
      <ModalLoteBalanza
        opened={modalLoteState.opened}
        onClose={cerrarModalLote}
        recepcion={
          modalLoteState.recepcionId !== null
            ? (enProcesoList.find((r) => r.id === modalLoteState.recepcionId) ??
              null)
            : null
        }
        lote={modalLoteState.lote}
        particion={modalLoteState.particion}
        tabInicial={modalLoteState.tabInicial}
        onCrearLote={crearLote}
        onGuardarInformacionLote={actualizarInformacionLote}
        onGuardarInformacionParticion={actualizarInformacionParticion}
        onRegistrarPesoInicialLote={registrarPesoInicial}
        onRegistrarPesoFinalLote={registrarPesoFinal}
        onRegistrarPesoInicialParticion={handleParticionPesoInicial}
        onRegistrarPesoFinalParticion={handleParticionPesoFinal}
        onPrintTicketLote={printTicketBalanza}
        onPrintTicketParticion={printTicketBalanzaParticion}
        onGenerarPdfTicketLote={generarPdfTicketLote}
        onGenerarPdfTicketParticion={generarPdfTicketParticion}
        onEvidenciaLoteGuardada={actualizarLoteLocal}
        onEvidenciaParticionGuardada={(part) => actualizarParticionLocal(part)}
      />
    </div>
  );
};
