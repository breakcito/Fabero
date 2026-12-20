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
} from "@mantine/core";
import {
  IconMail,
  IconPlus,
  IconPencil,
  IconPrinter,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useUIStore } from "../../../stores/ui.store";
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
import { MotivoTraslado } from "../../../shared/enums/_generic/motivo-traslado";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";

export const GuiasPrimerTramoPage = () => {
  useTitlePage("Guías", true);

  const sucursal = useUIStore((state) => state.sucursal_elegida);
  const idSucursal = sucursal?.id_sucursal ?? null;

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

  const motivoColor = (m: string | null): string => {
    switch (m) {
      case MotivoTraslado.VentaSujetaConfirmacion:
        return "indigo";
      case MotivoTraslado.TrasladoMismaEmpresa:
        return "orange";
      default:
        return "gray";
    }
  };

  const emisorColor = (emisor: string | undefined): string => {
    switch (emisor) {
      case "Cliente":
        return "cyan";
      case "Empresa":
        return "blue";
      default:
        return "indigo";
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
                <>
                  <Text size="sm" c={"white"} fw={700}>
                    {tractor}
                  </Text>
                  <Text size="xs" c={"gray"} mt={2}>
                    {g.vehiculo_carreta_placa ?? "—"}
                  </Text>
                </>
              );
            },
          },
          {
            accessor: "fechas",
            title: "Fechas",
            width: 160,
            render: (g: RES_GuiaPrimerTramo) => {
              const fechaEmision = g.fecha_emision || g.created_at;
              if (
                !fechaEmision &&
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
                    Emisión: {fechaEmision || "-"}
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
            accessor: "guias",
            title: "Guías",
            textAlign: "center",
            width: 160,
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
                  <Group gap="xs" justify="center" wrap="nowrap">
                    <Text size="xs" fw={500} c="gray.2" ff="monospace">
                      {g.guia_remitente || "—"}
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

                  <Divider w="100%" orientation="horizontal" />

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
                        {g.guia_transportista || "—"}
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
            accessor: "motivo",
            title: "Motivo",
            textAlign: "center",
            width: 220,
            render: (g: RES_GuiaPrimerTramo) => (
              <Badge
                color={motivoColor(g.motivo_traslado)}
                variant="light"
                size="sm"
                radius="md"
              >
                {g.motivo_traslado ?? "—"}
              </Badge>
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
                    : "Enviar guía y tickets por correo";

              return (
                <div className="flex gap-2 justify-center">
                  <Tooltip label={tooltipCorreo} withArrow>
                    <span>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="indigo"
                        disabled={!puedeEnviarCorreo}
                        onClick={() => {
                          setGuiaCorreo(g);
                          setCorreoModalOpen(true);
                        }}
                        className="text-zinc-400 hover:text-indigo-400 disabled:opacity-20"
                      >
                        <IconMail size={18} />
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
                      className="text-zinc-400 hover:text-blue-400 disabled:opacity-20"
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
        rowExpansion={{
          content: ({ record: g }: { record: RES_GuiaPrimerTramo }) => (
            <div className=" border border-zinc-800/80 rounded-xl bg-transparent p-2">
              <Text
                size="xs"
                fw={700}
                c="blue.4"
                tt="uppercase"
                lts="0.1em"
                mb="xs"
              >
                Items Asociados
              </Text>
              {g.lotes && g.lotes.length > 0 ? (
                <div className="rounded-lg border border-zinc-800/85 overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="text-zinc-400 text-[10px] uppercase tracking-wider">
                        <th
                          style={{ width: 50 }}
                          className="text-center py-2 pl-4"
                        >
                          #
                        </th>
                        <th className="text-center py-2">Tipo</th>
                        <th className="text-center py-2">Correlativo</th>
                        <th className="text-center py-2">P. Bruto</th>
                        <th className="text-center py-2">Tara</th>
                        <th className="text-center py-2 pr-4">P. Neto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.lotes.map((l, idx) => (
                        <tr
                          key={l.id}
                          className="border-b border-zinc-900/40 bg-transparent hover:bg-transparent"
                        >
                          <td className="text-zinc-400 font-mono text-xs text-center py-2 pl-4">
                            {idx + 1}
                          </td>
                          <td className="py-2 text-xs text-center">
                            <Badge
                              variant="light"
                              color={
                                l.tipo_item === "PARTICION" ? "violet" : "teal"
                              }
                              size="sm"
                              radius="md"
                              className="font-bold uppercase"
                            >
                              {l.tipo_item}
                            </Badge>
                          </td>
                          <td className="py-2 text-center">
                            <div className="flex items-center justify-center gap-2 w-full">
                              <Text
                                size="xs"
                                fw={600}
                                className="text-zinc-100 font-mono"
                              >
                                {l.correlativo ?? "—"}
                              </Text>
                            </div>
                          </td>
                          <td className="text-center font-mono text-zinc-200 text-xs py-2">
                            {l.peso_inicial?.toFixed(2) ?? "—"}
                          </td>
                          <td className="text-center font-mono text-zinc-200 text-xs py-2">
                            {l.peso_final?.toFixed(2) ?? "—"}
                          </td>
                          <td className="text-center font-mono text-emerald-400 text-xs py-2 pr-4 fw-semibold">
                            {l.peso_neto?.toFixed(2) ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Text size="xs" c="dimmed">
                  Esta guía no tiene items asociados.
                </Text>
              )}
            </div>
          ),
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
