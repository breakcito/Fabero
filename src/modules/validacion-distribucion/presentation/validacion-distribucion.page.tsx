import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Container,
  Group,
  Menu,
  Paper,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowsSort,
  IconCircleCheckFilled,
  IconColumnInsertRight,
  IconDotsVertical,
  IconLock,
  IconPencil,
  IconPrinter,
  IconSearch,
  IconShieldCheck,
  IconX,
} from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useNotify } from "../../../hooks/useNotify";
import { usePrint } from "../../../hooks/usePrint";
import { DataTableEstandar } from "../../../presentation/utils/datatable-estandar";
import { DateRangeFilter } from "../../../presentation/utils/filtro-rango-fechas";
import { ModalValidacion } from "../../../presentation/utils/modal-validacion";
import { useLotesPendientes } from "../hooks/useLotesPendientes";
import { normalizeParticion } from "../hooks/useParticionesLote";
import { ParticionesExpandible } from "./components/ParticionesExpandible";
import { EdicionLoteModal } from "./components/EdicionLoteModal";
import { CapacidadVehiculoModal } from "./components/CapacidadVehiculoModal";
import { CrearParticionModal } from "./components/CrearParticionModal";
import { CambiarCorrelativoTicketModal } from "./components/CambiarCorrelativoTicketModal";
import { formatTn, formatDateTime } from "./utils/format-units";
import {
  etiquetaCampoFaltante,
  evaluarLote,
} from "./utils/evaluador-validacion";
import { useParticionesLoteStore } from "../../../stores/particiones-lote.store";
import type { RES_LotePendiente } from "../service/validacion-distribucion.responses";
import { ValidacionDistribucionService } from "../service/validacion-distribucion.service";
import type { DTO_CrearParticion } from "../service/validacion-distribucion.requests";
import { TicketBalanzaPdf } from "../../../presentation/utils/ticket-balanza-pdf";
import { useUIStore } from "../../../stores/ui.store";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";

type Row = RES_LotePendiente;

export const ValidacionDistribucionPage = () => {
  useTitlePage("Validación de Datos", true);

  const {
    records,
    loading,
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    resetFilters,
    updateRecord,
    validarLote,
    validarLotes,
    validatingIds,
    validatingAll,
    cargar,
  } = useLotesPendientes();
  const { notifyError, notifySuccess } = useNotify();
  const { print, prepare } = usePrint();
  const [creatingParticionId, setCreatingParticionId] = useState<number | null>(
    null,
  );
  const [printingLoteId, setPrintingLoteId] = useState<number | null>(null);
  const [loteEditando, setLoteEditando] = useState<RES_LotePendiente | null>(
    null,
  );
  const [capacidadModalLote, setCapacidadModalLote] =
    useState<RES_LotePendiente | null>(null);
  const [crearParticionLote, setCrearParticionLote] =
    useState<RES_LotePendiente | null>(null);
  const [ticketModalLote, setTicketModalLote] =
    useState<RES_LotePendiente | null>(null);

  const handleTicketsReordenados = () => {
    const store = useParticionesLoteStore.getState();
    for (const r of records) {
      store.markStale(r.id_lote_mineral);
    }
    void cargar();
  };

  // Control imperativo de la fila expandida. Permite auto-expand al crear
  // particiones y elimina la dependencia del forwardRef del sub-componente.
  const [expandedLoteId, setExpandedLoteId] = useState<number | null>(null);

  // Suscripcion al cache de particiones. Re-render cuando los lotes visibles
  // se hidratan (prefetch) o cambian. Permite que los checkboxes se habiliten
  // apenas el cache este listo y refleja autoguardados del usuario.
  const cacheKeys = useParticionesLoteStore((s) => s.byLote);

  const [placa, setPlaca] = useState("");
  const [soloExcedente, setSoloExcedente] = useState(false);

  // Selección múltiple de lotes para validación masiva.
  const [selectedLotes, setSelectedLotes] = useState<RES_LotePendiente[]>([]);

  // Flag para evitar que el handler del boton Validar lote se dispare dos
  // veces mientras se hace el fetch del evaluador.
  const [fetchingEvalLoteId, setFetchingEvalLoteId] = useState<number | null>(
    null,
  );

  // Modal de validacion: lote individual o multiple.
  const [modalValidacion, setModalValidacion] = useState<{
    open: boolean;
    modo: "confirmar" | "pendientes";
    titulo: string;
    subtitulo?: React.ReactNode;
    pendientesTextoLibre?: string;
    pendientes?: { titulo: string; campos_faltantes: string[] }[];
    context:
      | { tipo: "lote"; idLote: number }
      | { tipo: "multiple"; idLotes: number[] }
      | null;
  }>({
    open: false,
    modo: "confirmar",
    titulo: "",
    context: null,
  });

  // Determina si un lote puede seleccionarse para validación múltiple.
  // Requiere que el cache de particiones este hidratado y que el lote cumpla requisitos.
  // Se recrea cuando cambia `cacheKeys` (cache se hidrata tras prefetch o
  // cambia por autoguardado), para que la disponibilidad del checkbox se actualice.
  const puedeSeleccionarLote = useMemo(() => {
    return (r: Row): boolean => {
      if (r.lote_esta_validado === true) return false;
      const cached = useParticionesLoteStore
        .getState()
        .getCached(r.id_lote_mineral);
      // Cache no hidratado todavía: deshabilitado hasta que llegue el fetch.
      if (!cached || !cached.data) return false;
      // Delegar al evaluador: un lote con 0 particiones activas es
      // trivialmente valido (no hay requisitos que cumplir).
      return evaluarLote(cached.data, r.lote_peso_neto).cumple;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKeys]);

  // Sincroniza la seleccion cuando el cache cambia: si un lote seleccionado
  // deja de cumplir (por edicion), se quita de la seleccion.
  useEffect(() => {
    if (selectedLotes.length === 0) return;
    setSelectedLotes((prev) => {
      const siguiente = prev.filter((r) => puedeSeleccionarLote(r));
      return siguiente.length === prev.length ? prev : siguiente;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKeys]);

  const recordsFiltrados = useMemo(() => {
    return records.filter((r) => {
      if (
        placa &&
        !(r.vehiculo_placa ?? "").toUpperCase().includes(placa.toUpperCase())
      ) {
        return false;
      }
      if (soloExcedente && !(r.excedente != null && r.excedente > 0)) {
        return false;
      }
      return true;
    });
  }, [records, placa, soloExcedente]);

  // Lotes que actualmente están visibles y listos para validar
  const lotesSeleccionables = useMemo(() => {
    return recordsFiltrados.filter((r) => puedeSeleccionarLote(r));
  }, [recordsFiltrados, puedeSeleccionarLote]);

  const todosSeleccionados =
    lotesSeleccionables.length > 0 &&
    lotesSeleccionables.every((r) =>
      selectedLotes.some((s) => s.id_lote_mineral === r.id_lote_mineral),
    );

  const algunosSeleccionados =
    lotesSeleccionables.some((r) =>
      selectedLotes.some((s) => s.id_lote_mineral === r.id_lote_mineral),
    ) && !todosSeleccionados;

  const handleToggleSeleccionarTodos = (marcar: boolean) => {
    if (marcar) {
      setSelectedLotes((prev) => {
        const prevIds = new Set(prev.map((s) => s.id_lote_mineral));
        const nuevos = lotesSeleccionables.filter(
          (r) => !prevIds.has(r.id_lote_mineral),
        );
        return [...prev, ...nuevos];
      });
    } else {
      const idsSeleccionables = new Set(
        lotesSeleccionables.map((r) => r.id_lote_mineral),
      );
      setSelectedLotes((prev) =>
        prev.filter((s) => !idsSeleccionables.has(s.id_lote_mineral)),
      );
    }
  };

  const hasActiveFilters =
    !!fechaInicio || !!fechaFin || !!placa || soloExcedente;

  const handleLimpiar = () => {
    resetFilters();
    setPlaca("");
    setSoloExcedente(false);
    setSelectedLotes([]);
  };

  const closeModalValidacion = () => {
    setModalValidacion((prev) => ({ ...prev, open: false }));
  };

  // Click en boton "Validar" de un lote (nivel fila).
  // La evaluacion detallada del lote se hara via cache cuando el usuario
  // expanda el row; aqui solo pedimos la evaluacion al backend cuando
  // expandida, o derivamos de particiones en cache.
  const handleClickValidarLote = async (r: Row) => {
    if (r.lote_esta_validado) return;
    // Evita que un doble click rapido dispare dos fetches y abra dos modales.
    if (fetchingEvalLoteId !== null) return;
    setFetchingEvalLoteId(r.id_lote_mineral);
    try {
      const evalLote =
        await ValidacionDistribucionService.getEvaluacionValidacionLote(
          r.id_lote_mineral,
        );
      if (evalLote.lote_cumple) {
        setModalValidacion({
          open: true,
          modo: "confirmar",
          titulo: "Validar lote",
          subtitulo: (
            <>
              Se marcará el lote <b>{r.lote_correlativo}</b> y todas sus
              particiones activas como validados. Esta acción no se puede
              revertir desde este módulo.
            </>
          ),
          context: { tipo: "lote", idLote: r.id_lote_mineral },
        });
      } else {
        // Deriva razones desde la evaluacion para mostrar modal bloqueante.
        const items: { titulo: string; campos_faltantes: string[] }[] = [];
        if (!evalLote.cumple_suma) {
          items.push({
            titulo: "Suma de pesos netos del lote",
            campos_faltantes: [
              `Suma particiones = ${evalLote.suma_pesos_netos.toFixed(
                2,
              )} · Lote padre = ${evalLote.peso_neto_lote.toFixed(
                2,
              )} · Diferencia = ${evalLote.diferencia_suma.toFixed(2)}`,
            ],
          });
        }
        for (const [, p] of Object.entries(evalLote.particiones)) {
          if (p.cumple) continue;
          const camposLegible = p.campos_faltantes
            .map(etiquetaCampoFaltante)
            .filter((v, i, arr) => arr.indexOf(v) === i);
          items.push({
            titulo: `Partición ${p.particion}`,
            campos_faltantes: camposLegible,
          });
        }
        setModalValidacion({
          open: true,
          modo: "pendientes",
          titulo: "Requisitos pendientes",
          pendientes: items,
          context: { tipo: "lote", idLote: r.id_lote_mineral },
        });
      }
    } catch {
      notifyError("No se pudo obtener la evaluación del lote.");
    } finally {
      setFetchingEvalLoteId(null);
    }
  };

  // Click en el boton "Validar" de la barra flotante (multiples lotes).
  // El backend persiste en una sola llamada y devuelve validados/omitidos.
  // Mostramos un modal no-bloqueante con el resultado para que el usuario
  // vea que lotes fueron omitidos por requisitos pendientes.
  // Se delega al hook para que setValidatingAll (loading del boton),
  // marcarValidadosOptimista (reflejar filas sin recargar) y
  // refrescarCacheParticiones (sincronizar cache) se ejecuten.
  const handleClickValidarMultiples = async () => {
    if (selectedLotes.length === 0) return;
    const ids = selectedLotes.map((r) => r.id_lote_mineral);
    const resultado = await validarLotes(ids);
    if (!resultado.ok) {
      // El hook ya notifico el error internamente.
      setSelectedLotes([]);
      return;
    }
    const validados = resultado.validados ?? [];
    const omitidos = resultado.omitidos ?? [];

    if (validados.length === 0) {
      notifyError(
        "Ninguno de los lotes seleccionados cumple los requisitos de validación.",
      );
      setSelectedLotes([]);
      return;
    }

    const items: { titulo: string; campos_faltantes: string[] }[] = [];
    for (const o of omitidos) {
      items.push({
        titulo: `Lote ${o.lote_correlativo ?? o.id_lote_mineral} (omitido)`,
        campos_faltantes: o.razones,
      });
    }

    if (omitidos.length === 0) {
      notifySuccess(
        `${validados.length} lote${validados.length > 1 ? "s" : ""} validado${
          validados.length > 1 ? "s" : ""
        } correctamente.`,
      );
      setSelectedLotes([]);
    } else {
      setModalValidacion({
        open: true,
        modo: "confirmar",
        titulo: "Resultado de validación múltiple",
        subtitulo: (
          <>
            Se validaron <b>{validados.length}</b> de {ids.length} lotes. Los
            lotes omitidos tienen requisitos pendientes (ver detalle). No se
            incluyen en la selección múltiple según lo acordado.
          </>
        ),
        pendientes: items,
        context: null,
      });
      setSelectedLotes([]);
    }
  };

  const handleConfirmValidacion = async () => {
    const ctx = modalValidacion.context;
    if (!ctx) {
      closeModalValidacion();
      return;
    }

    if (ctx.tipo === "lote") {
      const ok = await validarLote(ctx.idLote);
      if (ok) {
        closeModalValidacion();
      }
    }
  };

  // Crear partición SIN depender de un forwardRef. Llama al service directo,
  // sincroniza el cache global y dispara auto-expand. Si el backend es la
  // primera vez (count==0), crea 2 particiones (A con copia ficticia de la
  // recepción original + B vacía con recepción ficticia nueva).
  const handleCrearParticion = async (
    idLote: number,
    payloadExtra?: DTO_CrearParticion,
  ): Promise<boolean> => {
    setCreatingParticionId(idLote);
    setExpandedLoteId(idLote);
    try {
      const idSucursal =
        useUIStore.getState().sucursal_elegida?.id_sucursal ?? null;
      const payload: DTO_CrearParticion = {
        ...payloadExtra,
        recepcion: {
          ...payloadExtra?.recepcion,
          ...(idSucursal !== null ? { id_sucursal: idSucursal } : {}),
        },
      };
      const creadas = await ValidacionDistribucionService.crearParticion(
        idLote,
        payload,
      );
      if (creadas.length === 0) {
        notifyError("No se pudo crear la partición.");
        return false;
      }
      const cacheState = useParticionesLoteStore.getState();
      const cached = cacheState.getCached(idLote);
      const existentes = cached?.data ?? [];
      const normalizadas = creadas.map(normalizeParticion);
      cacheState.setParticiones(idLote, [...existentes, ...normalizadas]);

      void cacheState.fetchParticiones(idLote, async (id) => {
        const raw = await ValidacionDistribucionService.getParticiones(id);
        return raw.map(normalizeParticion);
      });

      updateRecord(idLote, { tiene_particion: 1 });
      notifySuccess(
        creadas.length > 1
          ? `${creadas.length} particiones creadas correctamente.`
          : "Partición creada correctamente.",
      );
      return true;
    } catch {
      notifyError("No se pudo crear la partición.");
      return false;
    } finally {
      setCreatingParticionId(null);
    }
  };

  const handlePrintTicketLote = async (idLote: number) => {
    setPrintingLoteId(idLote);
    try {
      const ticketData =
        await ValidacionDistribucionService.getTicketBalanzaLote(idLote);
      const targetId = `ticket-balanza-lote-${idLote}`;
      prepare(targetId);
      print(<TicketBalanzaPdf data={ticketData} />, {
        documentTitle: `Ticket Balanza ${ticketData.correlativo || idLote}`,
        target: targetId,
      });
    } catch (e) {
      const axiosLike = e as { response?: { data?: { message?: string } } };
      notifyError(
        axiosLike.response?.data?.message ??
          (e instanceof Error && e.message
            ? e.message
            : "No se pudo obtener la información para el ticket de balanza."),
      );
    } finally {
      setPrintingLoteId(null);
    }
  };

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all h-[38px]",
    label:
      "text-zinc-400 mb-1 font-medium text-xs ml-1 flex items-center gap-1.5",
    section: "text-zinc-500 transition-colors",
  };

  const noRecordsText = hasActiveFilters
    ? "No hay lotes pendientes de partición con los filtros aplicados."
    : "No hay lotes pendientes de partición.";

  return (
    <Container fluid>
      <Stack gap="md">
        {/* Cabecera de Filtros */}
        <div className="flex flex-col xl:flex-row gap-4 items-end justify-between w-full">
          <div className="flex flex-wrap items-end gap-3 animate-fadeIn">
            <DateRangeFilter
              fechaInicio={fechaInicio || null}
              fechaFin={fechaFin || null}
              onFechaInicioChange={(v) => setFechaInicio(v || "")}
              onFechaFinChange={(v) => setFechaFin(v || "")}
            />

            <Box className="w-44">
              <TextInput
                label="Placa"
                placeholder="ABC-123"
                maxLength={8}
                radius="lg"
                leftSection={
                  <IconSearch
                    size={16}
                    className={placa ? "text-indigo-400" : "text-zinc-500"}
                  />
                }
                value={placa}
                onChange={(e) => {
                  const raw = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "");
                  const formatted =
                    raw.length <= 3
                      ? raw
                      : `${raw.slice(0, 3)}-${raw.slice(3, 7)}`;
                  setPlaca(formatted);
                }}
                rightSection={
                  placa ? (
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="gray"
                      onClick={() => setPlaca("")}
                      title="Limpiar"
                      className="text-zinc-400 hover:text-white mr-1"
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  ) : null
                }
                classNames={fieldClasses}
              />
            </Box>

            <Box className="w-40">
              <Text size="xs" fw={500} className="text-zinc-400 mb-1 ml-1">
                Solo con excedente
              </Text>
              <Switch
                checked={soloExcedente}
                onChange={(e) => setSoloExcedente(e.currentTarget.checked)}
                color="indigo"
              />
            </Box>
          </div>

          <div className="flex items-center gap-2 shrink-0 pb-0.5">
            {hasActiveFilters && (
              <LimpiarFiltrosButton onClick={handleLimpiar} />
            )}
            <RefreshButton
              onClick={() => void cargar()}
              loading={loading}
              label="Recargar lotes"
            />
          </div>
        </div>

        <DataTableEstandar
          records={recordsFiltrados}
          idAccessor="id_lote_mineral"
          loading={loading}
          noRecordsText={noRecordsText}
          expandedRecordIds={expandedLoteId !== null ? [expandedLoteId] : []}
          onExpandedChange={(ids) =>
            setExpandedLoteId(typeof ids[0] === "number" ? ids[0] : null)
          }
          renderExpandedRow={(r: Row) => (
            <ParticionesExpandible
              lote={r}
              onTicketReordenado={handleTicketsReordenados}
            />
          )}
          columns={[
            {
              accessor: "seleccion",
              title: (
                <div className="flex items-center justify-center">
                  <Tooltip
                    label={
                      lotesSeleccionables.length === 0
                        ? "No hay lotes listos para validar"
                        : todosSeleccionados
                          ? "Desmarcar todos"
                          : "Marcar todos los lotes listos para validar"
                    }
                    position="top"
                    withArrow
                  >
                    <Checkbox
                      checked={todosSeleccionados}
                      indeterminate={algunosSeleccionados}
                      disabled={lotesSeleccionables.length === 0}
                      onChange={(e) =>
                        handleToggleSeleccionarTodos(e.currentTarget.checked)
                      }
                      styles={{
                        input: {
                          cursor:
                            lotesSeleccionables.length === 0
                              ? "not-allowed"
                              : "pointer",
                        },
                      }}
                    />
                  </Tooltip>
                </div>
              ),
              width: 50,
              textAlign: "center",
              titleClassName: "!text-center",
              cellsClassName: "!text-center",
              render: (r: Row) => {
                if (r.lote_esta_validado === true) {
                  return (
                    <div className="flex items-center justify-center">
                      <Tooltip label="Lote ya validado">
                        <IconCircleCheckFilled
                          size={22}
                          className="text-emerald-400"
                        />
                      </Tooltip>
                    </div>
                  );
                }
                const puede = puedeSeleccionarLote(r);
                return (
                  <div className="flex items-center justify-center">
                    <Tooltip
                      label={
                        puede
                          ? "Seleccionar para validar"
                          : "El lote aún no cumple los requisitos para ser validado"
                      }
                      disabled={puede}
                    >
                      <Checkbox
                        checked={selectedLotes.some(
                          (s) => s.id_lote_mineral === r.id_lote_mineral,
                        )}
                        disabled={!puede}
                        onChange={(e) => {
                          const checked = e.currentTarget.checked;
                          setSelectedLotes((prev) =>
                            checked
                              ? [...prev, r]
                              : prev.filter(
                                  (s) =>
                                    s.id_lote_mineral !== r.id_lote_mineral,
                                ),
                          );
                        }}
                      />
                    </Tooltip>
                  </div>
                );
              },
            },
            {
              accessor: "vehiculo_placa",
              title: "Vehículo",
              textAlign: "center",
              width: 200,
              render: (r: Row) => (
                <Stack gap={6} align="center">
                  {r.particionado_desde_balanza ? (
                    <>-</>
                  ) : (
                    <>
                      <Badge size="sm" variant="filled">
                        {r.vehiculo_placa || "-"}
                      </Badge>
                      <Text size="11px" c={"gray"}>
                        {r.vehiculo_carreta_placa || "-"}
                      </Text>
                      {Boolean(r.tiene_particion) && (
                        <Badge
                          size="sm"
                          variant="light"
                          color="orange"
                          className="italic font-bold"
                        >
                          Partición Documentaria
                        </Badge>
                      )}
                    </>
                  )}
                </Stack>
              ),
            },

            {
              accessor: "punto_origen_direccion",
              title: "Punto de origen",
              textAlign: "left",
              width: 180,
              render: (r: Row) => (
                <Text size="xs">
                  {r.punto_origen_direccion?.toUpperCase() || "-"}
                </Text>
              ),
            },
            {
              accessor: "guia_remitente",
              title: "Guías",
              textAlign: "center",
              width: 170,
              render: (r: Row) => {
                if (
                  r.particionado_desde_balanza ||
                  Boolean(r.tiene_particion)
                ) {
                  return (
                    <Badge size="sm" variant="light" color="cyan">
                      Ver particiones
                    </Badge>
                  );
                }

                if (!r.guia_remitente && !r.guia_transportista) {
                  return (
                    <Text size="xs" c="dimmed" fs="italic">
                      Sin guías
                    </Text>
                  );
                }

                return (
                  <Stack gap={6} align="center">
                    <Group gap={4} wrap="nowrap" justify="center">
                      <Text size="xs" component="span">
                        GR:
                      </Text>
                      <Badge size="sm" variant="light" color="blue">
                        {r.guia_remitente || "—"}
                      </Badge>
                    </Group>
                    <Group gap={4} wrap="nowrap" justify="center">
                      <Text size="xs" component="span">
                        GT:
                      </Text>
                      <Badge size="sm" variant="light" color="violet">
                        {r.guia_transportista || "—"}
                      </Badge>
                    </Group>
                  </Stack>
                );
              },
            },
            {
              accessor: "vehiculo_capacidad",
              title: "Capacidad",
              width: 170,
              textAlign: "center",
              render: (r: Row) => {
                if (r.particionado_desde_balanza) {
                  return (
                    <Text size="xs" c="dimmed">
                      —
                    </Text>
                  );
                }

                const bloqueadoVal =
                  r.esta_valorizado === true ||
                  r.tiene_valorizacion_viva === true;
                const puedeEditarCap = r.id_vehiculo != null && !bloqueadoVal;
                const hasCapacity =
                  r.vehiculo_capacidad != null && r.vehiculo_capacidad > 0;
                const showExcedente =
                  hasCapacity && r.excedente != null && r.excedente > 0;

                if (!hasCapacity) {
                  return (
                    <Group gap={4} justify="center" wrap="nowrap">
                      <Text size="xs" c="dimmed" fs="italic">
                        Sin capacidad registrada
                      </Text>
                      <Tooltip
                        label={
                          puedeEditarCap
                            ? "Registrar capacidad del vehículo"
                            : "No se puede editar la capacidad"
                        }
                        withArrow
                      >
                        <ActionIcon
                          variant="subtle"
                          color="yellow"
                          size="sm"
                          disabled={!puedeEditarCap}
                          onClick={() => setCapacidadModalLote(r)}
                          aria-label="Registrar capacidad"
                        >
                          <IconPencil size={14} />
                        </ActionIcon>
                      </Tooltip>
                    </Group>
                  );
                }

                return (
                  <Stack gap={2} align="center">
                    <Group gap={4} justify="center" wrap="nowrap">
                      <Text size="sm">{formatTn(r.vehiculo_capacidad)}</Text>
                      <Tooltip
                        label={
                          puedeEditarCap
                            ? "Editar capacidad del vehículo"
                            : "No se puede editar la capacidad"
                        }
                        withArrow
                      >
                        <ActionIcon
                          variant="subtle"
                          color="indigo"
                          size="sm"
                          disabled={!puedeEditarCap}
                          onClick={() => setCapacidadModalLote(r)}
                          aria-label="Editar capacidad"
                        >
                          <IconPencil size={14} />
                        </ActionIcon>
                      </Tooltip>
                    </Group>
                    {showExcedente && (
                      <Text size="xs" c="red.4">
                        +{formatTn(r.excedente)} excedente
                      </Text>
                    )}
                  </Stack>
                );
              },
            },
            {
              accessor: "lote_correlativo",
              title: "Lote",
              width: 150,
              textAlign: "center",
              render: (r: Row) => {
                const bloqueadoVal =
                  r.esta_valorizado === true ||
                  r.tiene_valorizacion_viva === true;
                return (
                  <Stack gap={1}>
                    <Group
                      gap={4}
                      wrap="nowrap"
                      justify="center"
                      align="center"
                    >
                      <Badge
                        size="sm"
                        color={r.tiene_particion ? "cyan" : "lime"}
                        variant="outline"
                      >
                        {r.lote_correlativo}
                      </Badge>
                      {bloqueadoVal && (
                        <Tooltip
                          label={
                            r.esta_valorizado
                              ? "Lote valorizado: edición y reordenamiento bloqueados"
                              : "Lote con valorización viva (Propuesta/Aprobado): edición bloqueada"
                          }
                          withArrow
                        >
                          <IconLock size={13} className="text-yellow-400" />
                        </Tooltip>
                      )}
                    </Group>
                    <Text size="xs" fw={700} mt={5}>
                      {r.ticket_correlativo ?? "—"}
                    </Text>
                    {r.ticket_correlativo && (
                      <Group gap={8} justify="center" align="center">
                        <>
                          <Tooltip label="Imprimir ticket de balanza" withArrow>
                            <ActionIcon
                              variant="subtle"
                              color="teal"
                              size="sm"
                              loading={printingLoteId === r.id_lote_mineral}
                              onClick={() =>
                                void handlePrintTicketLote(r.id_lote_mineral)
                              }
                            >
                              <IconPrinter size={16} />
                            </ActionIcon>
                          </Tooltip>
                          <Tooltip
                            label={
                              bloqueadoVal
                                ? "Lote valorizado o con propuesta: no se puede cambiar el correlativo"
                                : "Cambiar correlativo de ticket"
                            }
                            withArrow
                          >
                            <ActionIcon
                              variant="subtle"
                              color="red"
                              size="sm"
                              disabled={bloqueadoVal}
                              onClick={() => setTicketModalLote(r)}
                              aria-label="Cambiar código de ticket"
                            >
                              <IconArrowsSort size={16} />
                            </ActionIcon>
                          </Tooltip>
                        </>
                      </Group>
                    )}
                  </Stack>
                );
              },
            },

            {
              accessor: "lote_peso_inicial",
              title: "Peso inicial",
              textAlign: "center",
              render: (r: Row) => formatTn(r.lote_peso_inicial || null),
            },
            {
              accessor: "lote_fecha_peso_inicial",
              title: "F. peso inicial",
              textAlign: "center",
              render: (r: Row) => formatDateTime(r.lote_fecha_peso_inicial),
            },
            {
              accessor: "lote_peso_final",
              title: "Peso final",
              textAlign: "center",
              render: (r: Row) => formatTn(r.lote_peso_final || null),
            },
            {
              accessor: "lote_fecha_peso_final",
              title: "F. peso final",
              textAlign: "center",
              render: (r: Row) => formatDateTime(r.lote_fecha_peso_final),
            },
            {
              accessor: "lote_peso_neto",
              title: "Peso neto",
              textAlign: "center",
              render: (r: Row) => formatTn(r.lote_peso_neto),
            },
            {
              accessor: "id_lote_mineral",
              title: "Acciones",
              textAlign: "center",
              render: (r: Row) => {
                const isValidated = r.lote_esta_validado === true;
                const bloqueadoVal =
                  r.esta_valorizado === true ||
                  r.tiene_valorizacion_viva === true;
                const isValidating = validatingIds[r.id_lote_mineral] === true;
                const isFetchingEval = fetchingEvalLoteId === r.id_lote_mineral;
                const isBusy = isValidating || isFetchingEval;
                // Evalua requisitos con el mismo criterio que las particiones:
                // lee el cache de particiones (hidratado por prefetch o autoguardado).
                const cached = useParticionesLoteStore
                  .getState()
                  .getCached(r.id_lote_mineral);
                // Cache no hidratado: false. Si esta hidratado (incluso vacio),
                // delegamos a evaluarLote: 0 particiones = trivialmente valido.
                const evalLoteOk = cached?.data
                  ? evaluarLote(cached.data, r.lote_peso_neto).cumple
                  : false;
                const cumpleRequisitos = !isValidated && evalLoteOk;
                const color: "green" | "yellow" | "gray" = isValidated
                  ? "green"
                  : cumpleRequisitos
                    ? "green"
                    : "yellow";
                const tooltip = isValidated
                  ? "Lote ya validado"
                  : cumpleRequisitos
                    ? "Click para validar lote"
                    : "Hay campos pendientes. Click para ver detalle.";
                return (
                  <Group gap={6} wrap="nowrap" justify="center">
                    <Tooltip label={tooltip} withArrow>
                      <ActionIcon
                        variant={
                          isValidated || cumpleRequisitos ? "light" : "outline"
                        }
                        color={color}
                        size="md"
                        radius="md"
                        loading={isBusy}
                        disabled={isValidated || isBusy}
                        onClick={() => handleClickValidarLote(r)}
                        aria-label="Validar lote"
                      >
                        <IconShieldCheck size={16} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip
                      label={
                        bloqueadoVal
                          ? r.esta_valorizado
                            ? "Lote valorizado: no se puede editar"
                            : "Lote con valorización viva: no se puede editar"
                          : "Editar lote"
                      }
                      withArrow
                    >
                      <ActionIcon
                        variant="subtle"
                        color="indigo"
                        size="md"
                        radius="md"
                        disabled={bloqueadoVal}
                        onClick={() => setLoteEditando(r)}
                        aria-label="Editar lote"
                      >
                        <IconPencil size={16} />
                      </ActionIcon>
                    </Tooltip>
                    <Menu
                      position="bottom-end"
                      withArrow
                      shadow="md"
                      width={200}
                    >
                      <Menu.Target>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          radius="lg"
                          size="md"
                          loading={creatingParticionId === r.id_lote_mineral}
                          disabled={
                            creatingParticionId !== null ||
                            (r.lote_esta_validado === true && bloqueadoVal)
                          }
                          aria-label="Más acciones"
                          title="Más acciones"
                        >
                          <IconDotsVertical size={16} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item
                          leftSection={<IconPencil size={14} />}
                          disabled={bloqueadoVal}
                          onClick={() => setLoteEditando(r)}
                        >
                          Editar lote
                        </Menu.Item>
                        {r.ticket_correlativo && (
                          <Menu.Item
                            leftSection={<IconArrowsSort size={14} />}
                            disabled={bloqueadoVal}
                            onClick={() => setTicketModalLote(r)}
                          >
                            Cambiar correlativo ticket
                          </Menu.Item>
                        )}
                        {r.particionado_desde_balanza !== true && (
                          <Menu.Item
                            leftSection={<IconColumnInsertRight size={14} />}
                            disabled={
                              r.lote_esta_validado === true || bloqueadoVal
                            }
                            onClick={() => setCrearParticionLote(r)}
                          >
                            Particionar
                          </Menu.Item>
                        )}
                      </Menu.Dropdown>
                    </Menu>
                  </Group>
                );
              },
            },
          ]}
        />
      </Stack>

      {selectedLotes.length > 0 && (
        <Paper
          shadow="xl"
          radius="lg"
          p="sm"
          withBorder
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50
            bg-zinc-900/95 border-indigo-500/40 backdrop-blur-md
            flex items-center gap-3 animate-fadeIn"
        >
          <Text size="sm" c="zinc.2" fw={500}>
            {selectedLotes.length} lote{selectedLotes.length > 1 ? "s" : ""}{" "}
            seleccionado
            {selectedLotes.length > 1 ? "s" : ""}
          </Text>
          <Button
            radius="lg"
            size="xs"
            color="indigo"
            loading={validatingAll}
            leftSection={<IconShieldCheck size={14} />}
            onClick={handleClickValidarMultiples}
          >
            Validar
          </Button>
          <Button
            radius="lg"
            size="xs"
            variant="subtle"
            color="gray"
            onClick={() => setSelectedLotes([])}
          >
            Limpiar selección
          </Button>
        </Paper>
      )}

      <ModalValidacion
        opened={modalValidacion.open}
        onClose={closeModalValidacion}
        modo={modalValidacion.modo}
        titulo={modalValidacion.titulo}
        subtitulo={modalValidacion.subtitulo}
        pendientesTextoLibre={modalValidacion.pendientesTextoLibre}
        pendientes={modalValidacion.pendientes}
        confirmLabel={
          modalValidacion.context?.tipo === "lote"
            ? "Validar lote"
            : "Confirmar validación"
        }
        onConfirm={handleConfirmValidacion}
      />

      {loteEditando && (
        <EdicionLoteModal
          opened={Boolean(loteEditando)}
          onClose={() => setLoteEditando(null)}
          lote={loteEditando}
          onSaved={(actualizado) => {
            updateRecord(actualizado.id_lote_mineral, actualizado);
          }}
        />
      )}

      {capacidadModalLote && capacidadModalLote.id_vehiculo != null && (
        <CapacidadVehiculoModal
          opened
          onClose={() => setCapacidadModalLote(null)}
          idVehiculo={capacidadModalLote.id_vehiculo}
          capacidadInicial={capacidadModalLote.vehiculo_capacidad ?? null}
          placa={capacidadModalLote.vehiculo_placa}
          onUpdated={(nuevaCapacidad) => {
            const idVeh = capacidadModalLote.id_vehiculo;
            const store = useParticionesLoteStore.getState();
            for (const row of records) {
              if (row.id_vehiculo === idVeh) {
                updateRecord(row.id_lote_mineral, {
                  vehiculo_capacidad: nuevaCapacidad,
                  excedente: row.lote_peso_neto - nuevaCapacidad,
                });
              }
              if (row.tiene_particion) {
                store.markStale(row.id_lote_mineral);
              }
            }
          }}
        />
      )}

      {crearParticionLote && (
        <CrearParticionModal
          opened
          onClose={() => setCrearParticionLote(null)}
          lote={crearParticionLote}
          submitting={
            creatingParticionId === crearParticionLote.id_lote_mineral
          }
          onConfirm={async (payload) => {
            const ok = await handleCrearParticion(
              crearParticionLote.id_lote_mineral,
              payload,
            );
            if (ok) {
              setCrearParticionLote(null);
            }
          }}
        />
      )}

      {ticketModalLote && ticketModalLote.ticket_correlativo && (
        <CambiarCorrelativoTicketModal
          opened={Boolean(ticketModalLote)}
          onClose={() => setTicketModalLote(null)}
          tipo="lote"
          idEntidad={ticketModalLote.id_lote_mineral}
          etiquetaEntidad={`lote ${ticketModalLote.lote_correlativo}`}
          ticketIdActual={ticketModalLote.id_ticket_balanza}
          ticketCorrelativoActual={ticketModalLote.ticket_correlativo}
          ticketNumeroActual={ticketModalLote.ticket_numero_correlativo}
          onChanged={handleTicketsReordenados}
        />
      )}
    </Container>
  );
};
