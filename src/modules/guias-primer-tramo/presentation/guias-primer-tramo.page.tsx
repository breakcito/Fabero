import { useEffect, useState } from "react";
import {
  Text,
  Button,
  Select,
  Stack,
  Badge,
  Tooltip,
  ActionIcon,
  Group,
  Divider,
  Paper,
  Table,
  ThemeIcon,
} from "@mantine/core";
import {
  IconFileText,
  IconMail,
  IconMailCheck,
  IconPlus,
  IconPencil,
  IconPrinter,
  IconTicket,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useTicketIngresoVehiculo } from "../../../hooks/useTicketIngresoVehiculo";
import { useUIStore } from "../../../stores/ui.store";
import { useTicketBalanza } from "../../recepcion-mineral/hooks/useTicketBalanza";
import { useGuiasPrimerTramo } from "../hooks/useGuiasPrimerTramo";
import { ModalGuiaPrimerTramo } from "./components/modal-guia-primer-tramo";
import { HistorialModal } from "./components/historial-modal";
import { ModalEnviarCorreoGuia } from "./components/modal-enviar-correo-guia";
import { DataTableEstandar } from "../../../presentation/utils/datatable-estandar";
import {
  DateRangeFilter,
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";
import type {
  DTO_CrearGuiaPrimerTramo,
  DTO_ActualizarGuiaPrimerTramo,
} from "../service/guias-primer-tramo.requests";
import type { RES_GuiaPrimerTramo } from "../service/guias-primer-tramo.responses";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";

export const GuiasPrimerTramoPage = () => {
  useTitlePage("Guías", true);

  const sucursal = useUIStore((state) => state.sucursal_elegida);
  const idSucursal = sucursal?.id_sucursal ?? null;
  const { printTicketBalanza, printTicketBalanzaParticion } =
    useTicketBalanza();
  const { printTicketIngreso } = useTicketIngresoVehiculo();
  const [imprimiendoIngresoId, setImprimiendoIngresoId] = useState<
    number | null
  >(null);

  const {
    guias,
    loading,
    crearGuia,
    actualizarGuia,
    actualizarGuiaLocal,
    fetchGuias,
    fetchFiltrosMetadata,
  } = useGuiasPrimerTramo();

  const [fechaInicio, setFechaInicio] = useState<string>(defaultFechaInicio());
  const [fechaFin, setFechaFin] = useState<string>(defaultFechaFin());
  const [momentoFiltro, setMomentoFiltro] = useState<string | null>(null);
  const [emisorFiltro, setEmisorFiltro] = useState<string | null>(null);

  const [openModal, setOpenModal] = useState(false);
  const [editingGuia, setEditingGuia] = useState<RES_GuiaPrimerTramo | null>(
    null,
  );

  const [historialModalOpen, setHistorialModalOpen] = useState(false);
  const [guiaHistorial, setGuiaHistorial] =
    useState<RES_GuiaPrimerTramo | null>(null);

  const [correoModalOpen, setCorreoModalOpen] = useState(false);
  const [guiaCorreo, setGuiaCorreo] = useState<RES_GuiaPrimerTramo | null>(
    null,
  );
  const [expandedRecordIds, setExpandedRecordIds] = useState<
    (string | number)[]
  >([]);

  useEffect(() => {
    if (idSucursal) {
      fetchGuias({
        id_sucursal: idSucursal,
        momento: momentoFiltro,
        emisor: emisorFiltro,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
      });
      fetchFiltrosMetadata(idSucursal);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idSucursal, fechaInicio, fechaFin, momentoFiltro, emisorFiltro]);

  const handleLimpiar = () => {
    const inicio = defaultFechaInicio();
    const fin = defaultFechaFin();
    setFechaInicio(inicio);
    setFechaFin(fin);
    setMomentoFiltro(null);
    setEmisorFiltro(null);
    if (idSucursal) {
      fetchGuias({
        id_sucursal: idSucursal,
        fecha_inicio: inicio,
        fecha_fin: fin,
      });
    }
  };

  const handleSubmit = async (dto: DTO_CrearGuiaPrimerTramo) => {
    await crearGuia(dto);
    setOpenModal(false);
    if (idSucursal) {
      fetchGuias({
        id_sucursal: idSucursal,
        momento: momentoFiltro,
        emisor: emisorFiltro,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
      });
      fetchFiltrosMetadata(idSucursal);
    }
  };

  const handleEditSubmit = async (
    id: number,
    dto: DTO_ActualizarGuiaPrimerTramo,
  ) => {
    await actualizarGuia(id, dto);
    setOpenModal(false);
    setEditingGuia(null);
    if (idSucursal) {
      fetchGuias({
        id_sucursal: idSucursal,
        momento: momentoFiltro,
        emisor: emisorFiltro,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
      });
      fetchFiltrosMetadata(idSucursal);
    }
  };

  // const handleAnular = (id: number) => {
  //   mostrarConfirmacion({
  //     title: "Anular Guía",
  //     confirmLabel: "Anular",
  //     cancelLabel: "Cancelar",
  //     message: (
  //       <>
  //         ¿Está seguro de que desea{" "}
  //         <strong className="text-red-400">ANULAR</strong> esta guía? Esta
  //         acción no se puede deshacer y liberará los items asociados.
  //       </>
  //     ),
  //     onConfirm: async () => {
  //       try {
  //         await anularGuia(id);
  //         if (idSucursal) {
  //           fetchGuias({
  //             id_sucursal: idSucursal,
  //             momento: momentoFiltro,
  //             emisor: emisorFiltro,
  //             fecha_inicio: fechaInicio,
  //             fecha_fin: fechaFin,
  //           });
  //           fetchFiltrosMetadata(idSucursal);
  //         }
  //       } catch (e) {
  //         console.error(e);
  //       }
  //     },
  //   });
  // };

  const emisorColor = (emisor: string | undefined): string => {
    switch (emisor) {
      case "Cliente":
        return "cyan";
      case "Empresa":
        return "teal";
      default:
        return "yellow";
    }
  };

  const resolverNombreEmisor = (g: RES_GuiaPrimerTramo): string => {
    if (g.emisor === "Empresa") {
      return g.empresa_emisora_razon_social || "—";
    }
    if (g.emisor === "Cliente") {
      return g.cliente_razon_social || "—";
    }
    return g.proveedor_razon_social || "—";
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-wrap items-end gap-3 justify-between">
        <div className="flex flex-wrap gap-3 items-end">
          <DateRangeFilter
            fechaInicio={fechaInicio}
            fechaFin={fechaFin}
            onFechaInicioChange={setFechaInicio}
            onFechaFinChange={setFechaFin}
          />
          <Select
            label="Momento"
            placeholder="Todos"
            size="xs"
            radius="lg"
            clearable
            value={momentoFiltro}
            onChange={setMomentoFiltro}
            data={[
              { value: "Entrada", label: "Entrada" },
              { value: "Salida", label: "Salida" },
            ]}
            className="w-36"
            classNames={{
              label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
              input:
                "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 text-white placeholder:text-zinc-500",
            }}
          />
          <Select
            label="Emisor"
            placeholder="Todos"
            size="xs"
            radius="lg"
            clearable
            value={emisorFiltro}
            onChange={setEmisorFiltro}
            data={[
              { value: "Proveedor", label: "Proveedor" },
              { value: "Cliente", label: "Cliente" },
              { value: "Empresa", label: "Empresa" },
            ]}
            className="w-40"
            classNames={{
              label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
              input:
                "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 text-white placeholder:text-zinc-500",
            }}
          />
        </div>
        <div className="flex gap-2 shrink-0">
          <LimpiarFiltrosButton onClick={handleLimpiar} />
          <RefreshButton
            onClick={() => {
              if (idSucursal) {
                fetchGuias({
                  id_sucursal: idSucursal,
                  momento: momentoFiltro,
                  emisor: emisorFiltro,
                  fecha_inicio: fechaInicio,
                  fecha_fin: fechaFin,
                });
              }
            }}
            loading={loading}
            disabled={!idSucursal}
            label="Recargar guías"
          />
          <Button
            leftSection={<IconPlus size={16} />}
            radius="lg"
            size="sm"
            onClick={() => setOpenModal(true)}
            disabled={!idSucursal}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-900/20 font-bold"
          >
            Nuevo Registro
          </Button>
        </div>
      </div>

      <DataTableEstandar
        idAccessor="id"
        records={guias}
        loading={loading}
        expandedRecordIds={expandedRecordIds}
        onExpandedChange={setExpandedRecordIds}
        rowStyle={(record: RES_GuiaPrimerTramo) => {
          if (expandedRecordIds.length === 0) return undefined;
          const estaExpandida = expandedRecordIds.includes(record.id);
          if (estaExpandida) {
            return {
              backgroundColor: "rgba(99, 102, 241, 0.1)",
              transition: "opacity 180ms ease, filter 180ms ease",
            };
          }
          return {
            opacity: 0.3,
            filter: "blur(1.2px)",
            transition: "opacity 180ms ease, filter 180ms ease",
          };
        }}
        columns={[
          {
            accessor: "index",
            title: "#",
            textAlign: "center",
            width: 50,
          },
          {
            accessor: "vehiculo_tractor",
            title: "Vehículo",
            textAlign: "center",
            width: 120,
            render: (g: RES_GuiaPrimerTramo) => {
              const tractor = g.vehiculo_placa
                ? g.vehiculo_placa.toUpperCase()
                : "—";
              return (
                <Stack gap={2} align="center">
                  <Text size="sm" c={"white"} fw={700}>
                    {tractor}
                  </Text>
                  <Text size="xs" c={"gray"}>
                    {g.vehiculo_carreta_placa ?? "—"}
                  </Text>
                  <Group gap={4}>
                    <Badge size="sm" color="cyan">
                      {g.codigo_ticket_ingreso}
                    </Badge>
                    <button
                      type="button"
                      title="Imprimir Ticket de Ingreso"
                      aria-label="Imprimir Ticket de Ingreso"

                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-400 transition-colors hover:bg-amber-500/20 disabled:opacity-40"
                    >
                      <IconPrinter size={16} />
                    </button>
                  </Group>
                </Stack>
              );
            },
          },

          {
            accessor: "motivo",
            title: "Motivo",
            textAlign: "center",
            width: 200,
            render: (g: RES_GuiaPrimerTramo) => (
              <Stack gap={12} align="center">
                <Badge
                  size="sm"
                  radius={"md"}
                  variant="outline"
                  color={emisorColor(g.emisor)}
                >
                  {g.recepcion_tipo_ingreso}
                </Badge>
                <Text size="12px" className="italic" fw={500}>
                  {g.motivo_traslado ?? "—"}
                </Text>
              </Stack>
            ),
          },
          {
            accessor: "guias",
            title: "Guías",
            textAlign: "center",
            width: 150,
            render: (g: RES_GuiaPrimerTramo) => {
              const docRemitente = g.documentos?.guia_remitente ?? null;
              const docTransportista = g.documentos?.guia_transportista ?? null;

              return (
                <Stack gap={8} align="center">
                  <Badge
                    color={g.momento === "Salida" ? "violet" : "teal"}
                    variant="light"
                    size="sm"
                    radius="md"
                    mb={4}
                  >
                    {g.momento || "-"}
                  </Badge>
                  <Divider w="80%" orientation="horizontal" />
                  <Group gap="xs" justify="center" wrap="nowrap">
                    <Text size="xs" fw={500} c="gray.2" ff="monospace">
                      GRR: {g.guia_remitente || "—"}
                    </Text>
                    {docRemitente?.url && (
                      <Tooltip label="Ver Guía Remitente" withArrow>
                        <ActionIcon
                          size="xs"
                          variant="subtle"
                          color="blue"
                          onClick={() =>
                            window.open(docRemitente.url, "_blank")
                          }
                        >
                          <IconPrinter size={16} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </Group>

                  {g.sin_guia_transportista ? (
                    <Badge
                      color="yellow"
                      variant="outline"
                      size="xs"
                      radius="md"
                    >
                      Sin Guía Transp.
                    </Badge>
                  ) : (
                    <Group gap="xs" justify="center" wrap="nowrap">
                      <Text size="xs" c="gray.4" ff="monospace">
                        GRT: {g.guia_transportista || "—"}
                      </Text>
                      {docTransportista?.url && (
                        <Tooltip label="Ver Guía Transportista" withArrow>
                          <ActionIcon
                            size="xs"
                            variant="subtle"
                            color="blue"
                            onClick={() =>
                              window.open(docTransportista.url, "_blank")
                            }
                          >
                            <IconPrinter size={16} />
                          </ActionIcon>
                        </Tooltip>
                      )}
                    </Group>
                  )}
                </Stack>
              );
            },
          },
          {
            accessor: "fechas",
            title: "Fechas",
            width: 150,
            render: (g: RES_GuiaPrimerTramo) => {
              if (
                !g.fecha_emision &&
                !g.fecha_inicio_traslado &&
                !g.fecha_en_planta
              ) {
                return (
                  <Text size="xs" className="text-zinc-400 font-mono">
                    —
                  </Text>
                );
              }
              return (
                <Stack gap={4}>
                  <Text size="xs" c="teal" fw={500}>
                    Emisión: {g.fecha_emision || "-"}
                  </Text>
                  <Text size="xs" c="yellow" fw={500}>
                    Traslado: {g.fecha_inicio_traslado || "-"}
                  </Text>
                  <Text size="xs" c="cyan" fw={500}>
                    Planta: {g.fecha_en_planta || "-"}
                  </Text>
                </Stack>
              );
            },
          },
          {
            accessor: "emisor",
            title: "Emisor",
            width: 220,
            textAlign: "left",
            render: (g: RES_GuiaPrimerTramo) => {
              const tipoEmisor = g.emisor || "Proveedor";
              const nombre = resolverNombreEmisor(g);
              return (
                <Stack gap={6}>
                  <Badge
                    color={emisorColor(tipoEmisor)}
                    variant="light"
                    size="sm"
                    radius="md"
                  >
                    {tipoEmisor}
                  </Badge>
                  <Text size="xs" fw={700} c={"white"}>
                    {nombre}
                  </Text>
                  {g.concesion_nombre && (
                    <Text size="xs" c="teal.4" fw={500}>
                      Concesión: {g.concesion_nombre}
                    </Text>
                  )}
                  {g.punto_origen_direccion && (
                    <Text size="xs" title={g.punto_origen_direccion}>
                      Origen: {g.punto_origen_direccion}
                    </Text>
                  )}
                  {g.punto_destino_direccion && (
                    <Text size="xs">Destino: {g.punto_destino_direccion}</Text>
                  )}
                </Stack>
              );
            },
          },
          {
            accessor: "empresa_transporte",
            title: "Empresa Transporte",
            textAlign: "left",
            width: 220,
            render: (g: RES_GuiaPrimerTramo) => (
              <Text size="xs" fw={600}>
                {g.empresa_transporte_razon_social || "—"}
              </Text>
            ),
          },
          {
            accessor: "conductor",
            title: "Conductor",
            textAlign: "left",
            width: 200,
            render: (g: RES_GuiaPrimerTramo) => (
              <Stack gap={1}>
                <Text size="xs" fw={600}>
                  {g.conductor_nombre ?? "—"}
                </Text>
                <Text size="xs" fw={500} c={"grape"}>
                  Lic: {g.conductor_licencia ?? "—"}
                </Text>
              </Stack>
            ),
          },

          {
            accessor: "estado",
            title: "Estado",
            textAlign: "center",
            width: 125,
            render: (g: RES_GuiaPrimerTramo) => {
              const isActivo = g.estado === EstadoBase.Activo;
              const tieneNoConformidad = Boolean(
                g.con_no_conformidad || g.documentos?.nota_no_conformidad?.url,
              );
              const docNoConformidad =
                g.documentos?.nota_no_conformidad?.url ?? null;

              return (
                <Stack gap={4} align="center">
                  <Badge
                    color={isActivo ? "green" : "red"}
                    variant="light"
                    size="sm"
                    radius="md"
                  >
                    {isActivo ? "ACTIVO" : "ANULADA"}
                  </Badge>

                  {tieneNoConformidad &&
                    (docNoConformidad ? (
                      <Tooltip label="Ver Nota de No Conformidad" withArrow>
                        <Badge
                          color="orange"
                          variant="light"
                          size="sm"
                          radius="md"
                          leftSection={<IconAlertTriangle size={11} />}
                          className="cursor-pointer hover:opacity-80 active:scale-95 transition-all"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(docNoConformidad, "_blank");
                          }}
                        >
                          No Conformidad
                        </Badge>
                      </Tooltip>
                    ) : (
                      <Tooltip
                        label="Registrado con no conformidad (sin archivo)"
                        withArrow
                      >
                        <Badge
                          color="orange"
                          variant="outline"
                          size="xs"
                          radius="md"
                          leftSection={<IconAlertTriangle size={11} />}
                        >
                          No Conformidad
                        </Badge>
                      </Tooltip>
                    ))}
                </Stack>
              );
            },
          },
          {
            accessor: "acciones",
            title: "Acciones",
            textAlign: "center",
            width: 150,
            render: (g: RES_GuiaPrimerTramo) => {
              const isActivo = g.estado === EstadoBase.Activo;
              const esRecepcionMineral =
                g.recepcion_tipo_ingreso === "Recepción de Mineral";
              const tieneTicketsBalanza = (g.lotes ?? []).some((l) =>
                Boolean(l.id_ticket_balanza),
              );
              const puedeEnviarCorreo =
                isActivo && esRecepcionMineral && tieneTicketsBalanza;
              const tooltipCorreo = !isActivo
                ? "Guía anulada"
                : !esRecepcionMineral
                  ? "Solo disponible para Recepción de Mineral"
                  : !tieneTicketsBalanza
                    ? "Sin tickets de balanza"
                    : g.correo_enviado
                      ? `Correo enviado${g.fecha_hora_correo_enviado ? ` (${g.fecha_hora_correo_enviado})` : ""} — clic para reenviar`
                      : "Enviar guía y tickets por correo";

              return (
                <div
                  className="flex gap-2 justify-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Tooltip label="Imprimir ticket de ingreso" withArrow>
                    <span>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="yellow"
                        loading={imprimiendoIngresoId === g.id}
                        disabled={
                          !g.id_recepcion_unidad ||
                          imprimiendoIngresoId !== null
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!g.id_recepcion_unidad) return;
                          setImprimiendoIngresoId(g.id);
                          void printTicketIngreso(
                            g.id_recepcion_unidad,
                            g.id,
                            g.id_proveedor_emisor ?? undefined,
                            g.id_cliente_emisor ?? undefined,
                          ).finally(() => setImprimiendoIngresoId(null));
                        }}
                        className="text-zinc-300 hover:text-amber-400 disabled:text-zinc-600"
                      >
                        <IconTicket size={18} />
                      </ActionIcon>
                    </span>
                  </Tooltip>
                  <Tooltip label={tooltipCorreo} withArrow>
                    <span>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color={g.correo_enviado ? "teal" : "indigo"}
                        disabled={!puedeEnviarCorreo}
                        onClick={() => {
                          setGuiaCorreo(g);
                          setCorreoModalOpen(true);
                        }}
                        className={
                          g.correo_enviado
                            ? "disabled:text-zinc-600"
                            : "text-zinc-300 hover:text-indigo-400 disabled:text-zinc-600"
                        }
                      >
                        {g.correo_enviado ? (
                          <IconMailCheck size={18} />
                        ) : (
                          <IconMail size={18} />
                        )}
                      </ActionIcon>
                    </span>
                  </Tooltip>
                  <Tooltip label="Editar Guía" withArrow disabled={!isActivo}>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="blue"
                      onClick={() => {
                        setEditingGuia(g);
                        setOpenModal(true);
                      }}
                      disabled={!isActivo}
                      className="text-zinc-300 hover:text-blue-400 disabled:text-zinc-600"
                    >
                      <IconPencil size={18} />
                    </ActionIcon>
                  </Tooltip>
                  {/* <Tooltip label="Historial de cambios" withArrow>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="yellow"
                      onClick={() => {
                        setGuiaHistorial(g);
                        setHistorialModalOpen(true);
                      }}
                      className="text-zinc-400 hover:text-amber-400"
                    >
                      <IconHistory size={18} />
                    </ActionIcon>
                  </Tooltip> */}
                  {/* <Tooltip label="Anular Guía" withArrow disabled={!isActivo}>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="red"
                      onClick={() => handleAnular(g.id)}
                      disabled={!isActivo}
                      loading={anulandoId === g.id}
                      className="text-zinc-400 hover:text-rose-400 disabled:opacity-20"
                    >
                      <IconTrash size={18} />
                    </ActionIcon>
                  </Tooltip> */}
                </div>
              );
            },
          },
        ]}
        renderExpandedRow={(g: RES_GuiaPrimerTramo) => {
          const lotes = g.lotes ?? [];

          return (
            <Paper withBorder radius="lg" p="sm" mb="xs">
              {lotes.length > 0 ? (
                <Table highlightOnHover={false} withRowBorders>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th ta="center" w={50}>
                        #
                      </Table.Th>
                      <Table.Th ta="center" w={120}>
                        Tipo
                      </Table.Th>
                      <Table.Th ta="center">Correlativo</Table.Th>
                      <Table.Th ta="center">Ticket</Table.Th>
                      <Table.Th ta="center">Pesos Balanza</Table.Th>
                      <Table.Th ta="center" w={130}>
                        P. Bruto
                      </Table.Th>
                      <Table.Th ta="center" w={130}>
                        Tara
                      </Table.Th>
                      <Table.Th ta="center" w={130}>
                        P. Neto
                      </Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {lotes.map((l, idx) => (
                      <Table.Tr key={l.id}>
                        <Table.Td ta="center">
                          <Text size="xs" c="dimmed" ff="monospace">
                            {idx + 1}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="center">
                          <Badge
                            variant="light"
                            color={
                              l.tipo_item === "PARTICION" ? "violet" : "teal"
                            }
                            size="sm"
                            radius="md"
                            tt="uppercase"
                          >
                            {l.tipo_item}
                          </Badge>
                        </Table.Td>

                        <Table.Td>
                          <Group gap="xs" justify="center" wrap="nowrap">
                            <ThemeIcon
                              size="sm"
                              radius="md"
                              variant="light"
                              color="teal"
                            >
                              <IconFileText size={14} />
                            </ThemeIcon>
                            <Text size="xs" fw={700} ff="monospace">
                              {l.correlativo ?? "—"}
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td ta="center">
                          {l.id_ticket_balanza ? (
                            <Group gap={6} justify="center" wrap="nowrap">
                              <Badge
                                variant="filled"
                                color="grape"
                                size="md"
                                radius="md"
                              >
                                {l.ticket_correlativo || "S/T"}
                              </Badge>
                              <Tooltip
                                label="Ver / Imprimir ticket de balanza"
                                withArrow
                              >
                                <ActionIcon
                                  size="sm"
                                  variant="subtle"
                                  color="indigo"
                                  onClick={() => {
                                    if (
                                      l.tipo_item === "PARTICION" &&
                                      l.id_particion_lote_mineral
                                    ) {
                                      printTicketBalanzaParticion(
                                        l.id_particion_lote_mineral,
                                      );
                                    } else if (l.id_lote_mineral) {
                                      printTicketBalanza(l.id_lote_mineral);
                                    }
                                  }}
                                >
                                  <IconPrinter size={15} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                          ) : (
                            <Text size="xs" c="dimmed">
                              —
                            </Text>
                          )}
                        </Table.Td>
                        <Table.Td>
                          <Group gap={20} justify="center" wrap="wrap">
                            <Badge
                              variant="light"
                              color="blue"
                              size="md"
                              radius="sm"
                            >
                              BRUTO:{" "}
                              {(l.balanza_peso_inicial ?? 0).toLocaleString(
                                "es-PE",
                              )}{" "}
                              KG
                            </Badge>
                            <Badge
                              variant="light"
                              color="gray"
                              size="md"
                              radius="sm"
                            >
                              TARA:{" "}
                              {(l.balanza_peso_final ?? 0).toLocaleString(
                                "es-PE",
                              )}{" "}
                              KG
                            </Badge>
                            <Badge
                              variant="light"
                              color="teal"
                              size="md"
                              radius="sm"
                            >
                              NETO:{" "}
                              {(l.balanza_peso_neto ?? 0).toLocaleString(
                                "es-PE",
                              )}{" "}
                              KG
                            </Badge>
                          </Group>
                        </Table.Td>

                        <Table.Td ta="center">
                          <Badge variant="default" size="md" radius="xl">
                            {(l.peso_inicial ?? 0).toFixed(2)}
                          </Badge>
                        </Table.Td>
                        <Table.Td ta="center">
                          <Badge variant="default" size="md" radius="xl">
                            {(l.peso_final ?? 0).toFixed(2)}
                          </Badge>
                        </Table.Td>
                        <Table.Td ta="center">
                          <Badge
                            variant="light"
                            color="teal"
                            size="md"
                            radius="xl"
                          >
                            {(l.peso_neto ?? 0).toFixed(2)}
                          </Badge>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              ) : (
                <Text size="xs" c="dimmed">
                  Esta guía no tiene items asociados.
                </Text>
              )}
            </Paper>
          );
        }}
      />

      {idSucursal && (
        <ModalGuiaPrimerTramo
          opened={openModal}
          idSucursal={idSucursal}
          guia={editingGuia}
          onClose={() => {
            setOpenModal(false);
            setEditingGuia(null);
          }}
          onSubmit={handleSubmit}
          onUpdate={handleEditSubmit}
        />
      )}

      <HistorialModal
        guia={guiaHistorial}
        opened={historialModalOpen}
        onClose={() => {
          setHistorialModalOpen(false);
          setGuiaHistorial(null);
        }}
      />

      {correoModalOpen && !!guiaCorreo && (
        <ModalEnviarCorreoGuia
          guia={guiaCorreo}
          opened={correoModalOpen}
          onClose={() => {
            setCorreoModalOpen(false);
            setGuiaCorreo(null);
          }}
          onGuiaActualizada={actualizarGuiaLocal}
        />
      )}
    </div>
  );
};
