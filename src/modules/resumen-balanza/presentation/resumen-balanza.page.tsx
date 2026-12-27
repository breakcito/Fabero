import { useState } from "react";
import {
  Grid,
  Text,
  Select,
  Badge,
  ActionIcon,
  Tooltip,
  Stack,
  Group,
  Loader,
  TextInput,
  Divider,
} from "@mantine/core";
import {
  IconPaperclip,
  IconPencil,
  IconBarcode,
  IconHistory,
  IconSearch,
  IconLock,
  IconPrinter,
} from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useResumenBalanza } from "../hooks/useResumenBalanza";
import { useUIStore } from "../../../stores/ui.store";
import { DataTableEstandar } from "../../../presentation/utils/datatable-estandar";
import {
  contarEvidenciasPesaje,
  type RES_ResumenBalanzaItem,
} from "../service/resumen-balanza.responses";
import { ModalEstandar } from "../../../presentation/utils/modal-estandar";
import { TipoIngreso } from "../../../shared/enums/_generic/tipo-ingreso";
import { ModalEditarResumenLote } from "./components/modal-editar-resumen-lote";
import { ModalEditarParticion } from "./components/modal-editar-particion";
import { ModalEvidenciasPesaje } from "./components/modal-evidencias-pesaje";
import { useTicketLote } from "../../recepcion-mineral/hooks/useTicketLote";
import { useTicketBalanza } from "../../recepcion-mineral/hooks/useTicketBalanza";
import { CambiosLogViewer } from "../../../presentation/utils/cambios-log-viewer";
import {
  DateRangeFilter,
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";

export const ResumenBalanzaPage = () => {
  useTitlePage("Resumen de Balanza", true);

  const sucursal = useUIStore((state) => state.sucursal_elegida);

  const { printTicket } = useTicketLote();
  const {
    printTicketBalanza,
    printTicketBalanzaByDistribucionDetalle,
    printTicketBalanzaParticion,
  } = useTicketBalanza();

  const formatFecha = (fechaStr: string | null | undefined) => {
    if (!fechaStr) return "—";
    try {
      const date = new Date(fechaStr.replace(" ", "T"));
      if (isNaN(date.getTime())) return fechaStr;

      const pad = (num: number) => num.toString().padStart(2, "0");

      const yyyy = date.getFullYear();
      const mm = pad(date.getMonth() + 1);
      const dd = pad(date.getDate());
      const hh = pad(date.getHours());
      const min = pad(date.getMinutes());
      const ss = pad(date.getSeconds());

      return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
    } catch {
      return fechaStr;
    }
  };

  const {
    items,
    loading,
    loadingMetadata,
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    tipoIngreso,
    setTipoIngreso,
    placa,
    setPlaca,
    loteCorrelativo,
    setLoteCorrelativo,
    idEmpresaTransporte,
    setIdEmpresaTransporte,
    metadata,
    empresasTransporte,
    loadResumen,
    resetFilters,
    actualizarEvidenciasItem,
  } = useResumenBalanza();

  // Estado para modal de evidencias (ver, subir, reemplazar, eliminar)
  const [evidenciasItem, setEvidenciasItem] =
    useState<RES_ResumenBalanzaItem | null>(null);

  // Estados para edición (lote regular y partición)
  const [editingLote, setEditingLote] = useState<RES_ResumenBalanzaItem | null>(
    null,
  );
  const [editingParticion, setEditingParticion] =
    useState<RES_ResumenBalanzaItem | null>(null);

  // Estados para historial de cambios
  const [loteHistorial, setLoteHistorial] =
    useState<RES_ResumenBalanzaItem | null>(null);
  const [historialModalOpen, setHistorialModalOpen] = useState(false);

  // ── Discriminadores de tipo de fila ───────────────────────────────────────
  const esParticion = (r: RES_ResumenBalanzaItem) =>
    r.tipo_pesaje === "PARTICION";
  const esDespacho = (r: RES_ResumenBalanzaItem) =>
    r.tipo_pesaje === "DISTRIBUCION_DETALLE" ||
    r.tipo_ingreso === TipoIngreso.DespachoMineral;

  /** Un lote con valorización viva (Propuesta/Aprobado) no es editable. */
  const estaBloqueado = (r: RES_ResumenBalanzaItem) => Boolean(r.valorizacion);

  const tooltipBloqueo = (r: RES_ResumenBalanzaItem) => {
    const v = r.valorizacion;
    if (!v) return "Editar";
    const ref = v.correlativo ? ` ${v.correlativo}` : "";
    return `Bloqueado: el lote tiene una valorización en estado "${v.estado}"${ref}`;
  };

  // Mapear datos para los selects
  const placasData = metadata.vehiculos.map((v) => {
    const label = v.placa || `Vehículo #${v.id}`;
    return { value: label, label };
  });

  const conditionsData = [
    { value: TipoIngreso.RecepcionMineral, label: "Recepción de Mineral" },
    { value: TipoIngreso.DespachoMineral, label: "Despacho de Mineral" },
    { value: TipoIngreso.OtrosServicios, label: "Otros Servicios" },
  ];

  const empresasData = empresasTransporte.map((e) => ({
    value: String(e.id_empresa_transporte),
    label: e.razon_social,
  }));

  // Clases comunes para matching de diseño con otros inputs
  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all h-[38px]",
    label:
      "text-zinc-400 mb-1 font-medium text-xs ml-1 flex items-center gap-1.5",
    section: "text-zinc-500 transition-colors",
  };

  const selectComboboxProps = {
    transitionProps: { transition: "pop-top-left" as const, duration: 150 },
    dropdownPadding: 6,
    shadow: "md",
    withinPortal: true,
  };

  const selectClassNames = {
    ...fieldClasses,
    dropdown: "bg-zinc-950 border-zinc-800 text-white shadow-2xl",
    option:
      "hover:bg-zinc-900 text-sm text-zinc-300 hover:text-white transition-colors py-2 px-3 data-[selected]:bg-indigo-600 data-[selected]:text-white",
  };

  const textInputClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all h-[38px]",
    label:
      "text-zinc-400 mb-1 font-medium text-xs ml-1 flex items-center gap-1.5",
  };

  const hasActiveFilters =
    fechaInicio !== defaultFechaInicio() ||
    fechaFin !== defaultFechaFin() ||
    !!loteCorrelativo.trim() ||
    !!placa ||
    !!tipoIngreso ||
    !!idEmpresaTransporte;

  const formatTonelada = (valor: number | null | undefined) => {
    if (valor === null || valor === undefined) return "---";
    return `${(valor / 1000).toLocaleString(undefined, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })} T`;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Cabecera de Filtros */}
      <Group align="center">
        <Grid gutter="md">
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <DateRangeFilter
              fechaInicio={fechaInicio}
              fechaFin={fechaFin}
              onFechaInicioChange={setFechaInicio}
              onFechaFinChange={setFechaFin}
            />
          </Grid.Col>

          {/* Lote Mineral (búsqueda por correlativo) */}
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <TextInput
              label="Carga"
              placeholder="Buscar por correlativo…"
              value={loteCorrelativo}
              onChange={(e) => setLoteCorrelativo(e.currentTarget.value)}
              leftSection={<IconSearch size={14} />}
              classNames={textInputClasses}
              radius="lg"
            />
          </Grid.Col>

          {/* Placa */}
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <Select
              label="Placa Vehículo"
              placeholder={loadingMetadata ? "Cargando..." : "Seleccione"}
              searchable
              clearable
              disabled={loadingMetadata}
              rightSection={loadingMetadata ? <Loader size={16} /> : undefined}
              data={placasData}
              value={placa}
              onChange={setPlaca}
              radius="lg"
              comboboxProps={selectComboboxProps}
              classNames={selectClassNames}
            />
          </Grid.Col>

          {/* Condición Ingreso */}
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <Select
              label="Condición Ingreso"
              placeholder={loadingMetadata ? "Cargando..." : "Seleccione"}
              clearable
              disabled={loadingMetadata}
              rightSection={loadingMetadata ? <Loader size={16} /> : undefined}
              data={conditionsData}
              value={tipoIngreso}
              radius="lg"
              onChange={setTipoIngreso}
              comboboxProps={selectComboboxProps}
              classNames={selectClassNames}
            />
          </Grid.Col>

          {/* Empresa Transporte */}
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <Select
              label="Empresa Transporte"
              placeholder={loadingMetadata ? "Cargando..." : "Seleccione"}
              searchable
              clearable
              disabled={loadingMetadata}
              rightSection={loadingMetadata ? <Loader size={16} /> : undefined}
              data={empresasData}
              radius="lg"
              value={idEmpresaTransporte}
              onChange={setIdEmpresaTransporte}
              comboboxProps={selectComboboxProps}
              classNames={selectClassNames}
            />
          </Grid.Col>
        </Grid>

        {/* Botón de Recargar a la Derecha */}
        <div className="flex items-center gap-2 pt-4">
          {hasActiveFilters && <LimpiarFiltrosButton onClick={resetFilters} />}

          <RefreshButton
            onClick={loadResumen}
            loading={loading}
            label="Recargar resumen"
          />
        </div>
      </Group>

      {/* Tabla Resumen */}
      <Stack gap="md">
        <DataTableEstandar
          idAccessor="id_row"
          records={items}
          loading={loading}
          noRecordsText={
            sucursal?.id_sucursal
              ? "No se encontraron registros de balanza para los filtros aplicados."
              : "Debe seleccionar una sucursal en la parte superior para visualizar la información."
          }
          columns={[
            {
              accessor: "index",
              title: "#",
              textAlign: "center",
              width: 50,
            },
            // ── Correlativo consolidado (Lote, Partición o Despacho) ──

            {
              accessor: "vehiculo_placa",
              title: "Vehículo",
              width: 180,
              textAlign: "center",
              render: (r: RES_ResumenBalanzaItem) => {
                const fullPlaca = r.vehiculo_placa || "SIN PLACA";
                const condicion =
                  r.tipo_ingreso ||
                  (esParticion(r) ? TipoIngreso.RecepcionMineral : "—");
                const colorBadge =
                  condicion === "Ficticio"
                    ? "orange"
                    : condicion === TipoIngreso.DespachoMineral
                      ? "cyan"
                      : condicion === "Otros Servicios"
                        ? "violet"
                        : "indigo";
                return (
                  <Stack gap={4} align="center">
                    <Badge
                      variant="light"
                      color={colorBadge}
                      radius="md"
                      size="sm"
                      fw={700}
                      tt="uppercase"
                      mb={2}
                    >
                      {condicion}
                    </Badge>
                    <Text size="sm" c="white" fw={500}>
                      {fullPlaca}
                    </Text>
                    {r.vehiculo_carreta_placa && (
                      <Text size="xs" c="dimmed">
                        {r.vehiculo_carreta_placa}
                      </Text>
                    )}
                  </Stack>
                );
              },
            },

            {
              accessor: "empresa_transporte_razon_social",
              title: "Empresa Transporte",
              width: 200,
              render: (r: RES_ResumenBalanzaItem) => (
                <Text size="xs">
                  {r.empresa_transporte_razon_social || "-"}
                </Text>
              ),
            },
            {
              accessor: "conductor_nombre_completo",
              title: "Conductor",
              width: 200,
              render: (r: RES_ResumenBalanzaItem) => (
                <div>
                  {r.conductor_nombre_completo ? (
                    <>
                      <Text size="xs" fw={600}>
                        {r.conductor_nombre_completo}
                      </Text>
                      <Text size="xs" c={"dimmed"}>
                        Licencia: {r.conductor_licencia || "—"}
                      </Text>
                    </>
                  ) : (
                    <span className="text-zinc-600 italic">No registrado</span>
                  )}
                </div>
              ),
            },
            {
              accessor: "proveedor_razon_social",
              title: "Emisor",
              width: 200,
              render: (r: RES_ResumenBalanzaItem) => {
                if (esDespacho(r)) {
                  return (
                    <Stack gap={4} align="flex-start">
                      <Badge size="sm" variant="light" color="cyan">
                        EMPRESA
                      </Badge>
                      <Text size="xs" fw={600}>
                        {r.empresa_razon_social || "—"}
                      </Text>
                      {r.cliente_razon_social && (
                        <Text size="xs" c="dimmed">
                          Cliente: {r.cliente_razon_social}
                        </Text>
                      )}
                    </Stack>
                  );
                }

                if (r.tipo_ingreso === "Otros Servicios") {
                  return (
                    <Stack gap={4} align="flex-start">
                      <Badge size="sm" variant="light" color="violet">
                        CLIENTE
                      </Badge>
                      <Text size="xs" fw={600}>
                        {r.cliente_razon_social || "—"}
                      </Text>
                      {r.lote_numero_contacto && (
                        <Text size="xs" c="dimmed">
                          {r.lote_numero_contacto}
                        </Text>
                      )}
                    </Stack>
                  );
                }

                return (
                  <Stack gap={4} align="flex-start">
                    <Badge size="sm" variant="light" color="indigo">
                      PROVEEDOR
                    </Badge>
                    <Text size="xs" fw={600}>
                      {r.proveedor_razon_social ||
                        r.proveedor_nombre_recepcion ||
                        "—"}
                    </Text>
                    {r.lote_numero_contacto && (
                      <Text size="xs" c="dimmed">
                        {r.lote_numero_contacto}
                      </Text>
                    )}
                  </Stack>
                );
              },
            },

            {
              accessor: "principal_correlativo",
              title: "Carga",
              width: 175,
              textAlign: "center",
              render: (r: RES_ResumenBalanzaItem) => {
                const despacho = esDespacho(r);
                const particion = esParticion(r);

                const loteTicketDto = despacho
                  ? null
                  : {
                      id: r.id_lote ?? 0,
                      correlativo:
                        particion && r.particion_correlativo
                          ? r.particion_correlativo
                          : (r.lote_correlativo ?? ""),
                      fecha_hora_registro: r.lote_fecha_creacion ?? "",
                    };

                const bloqueado = estaBloqueado(r);

                const origenLine: string[] = [];
                if (despacho) {
                  if (r.origen_correlativo) {
                    origenLine.push(r.origen_correlativo);
                  }
                  if (r.numero_particion != null) {
                    origenLine.push(`P-${r.numero_particion}`);
                  }
                }

                return (
                  <Stack gap={4} align="center">
                    {despacho && origenLine.length > 0 && (
                      <Text size="xs" c="blue">
                        {origenLine.join(" · ")}
                      </Text>
                    )}

                    <Group gap={4} justify="center" wrap="nowrap">
                      <Text
                        size="xs"
                        fw={800}
                        c={despacho ? "lime" : particion ? "cyan" : "teal"}
                        ta="center"
                      >
                        {despacho
                          ? r.despacho_correlativo || "—"
                          : particion
                            ? r.particion_correlativo ||
                              r.lote_correlativo ||
                              "—"
                            : r.lote_correlativo || "—"}
                      </Text>
                      {!despacho && bloqueado && (
                        <Tooltip
                          label={tooltipBloqueo(r)}
                          withArrow
                          multiline
                          w={260}
                        >
                          <IconLock
                            size={14}
                            color="var(--mantine-color-yellow-5)"
                          />
                        </Tooltip>
                      )}
                    </Group>

                    <Group mt={1} gap={0}>
                      <Badge
                        size="sm"
                        variant="light"
                        color={r.ticket_correlativo ? "gray" : "dark"}
                      >
                        {r.ticket_correlativo || "Sin ticket"}
                      </Badge>

                      {!despacho && loteTicketDto && (
                        <Tooltip label="Ticket Humedad" withArrow>
                          <ActionIcon
                            variant="subtle"
                            color="indigo"
                            radius="md"
                            onClick={() => printTicket(loteTicketDto)}
                          >
                            <IconBarcode size={16} />
                          </ActionIcon>
                        </Tooltip>
                      )}

                      <Tooltip
                        label={
                          despacho
                            ? "Ticket de Despacho"
                            : particion
                              ? "Ticket de Balanza de la Partición"
                              : "Ticket de Balanza"
                        }
                        withArrow
                      >
                        <ActionIcon
                          variant="subtle"
                          color={despacho ? "cyan" : "teal"}
                          radius="md"
                          onClick={() => {
                            if (despacho && r.id_distribucion_detalle) {
                              printTicketBalanzaByDistribucionDetalle(
                                r.id_distribucion_detalle,
                              );
                            } else if (particion && r.id_particion) {
                              printTicketBalanzaParticion(r.id_particion);
                            } else if (r.id_lote) {
                              printTicketBalanza(r.id_lote);
                            }
                          }}
                        >
                          <IconPrinter size={16} />
                        </ActionIcon>
                      </Tooltip>
                    </Group>

                    {!despacho &&
                      (r.lote_tipo_producto || r.lote_tipo_mineral) && (
                        <Group gap={2}>
                          <Text size="xs" c="dimmed">
                            {r.lote_tipo_producto ?? "—"}
                          </Text>
                          <Divider orientation="vertical" />
                          <Text size="xs" c="dimmed">
                            {r.lote_tipo_mineral ?? "—"}
                          </Text>
                        </Group>
                      )}
                  </Stack>
                );
              },
            },

            {
              accessor: "fechas_pesaje",
              title: "Fechas Pesaje",
              width: 230,
              render: (r: RES_ResumenBalanzaItem) => {
                const despacho = esDespacho(r);
                // RECEPCIÓN / OTROS SERVICIOS: el camión llega cargado → Inicial=Bruto, Final=Tara.
                // DESPACHO:                    el camión llega vacío   → Inicial=Tara,  Final=Bruto.
                const fechaInicial = despacho
                  ? r.fecha_hora_peso_tara
                  : r.fecha_hora_peso_bruto;
                const fechaFinal = despacho
                  ? r.fecha_hora_peso_bruto
                  : r.fecha_hora_peso_tara;
                return (
                  <Stack gap={2}>
                    <Group gap={4} wrap="nowrap">
                      <Text size="xs" fw={800} c={"teal"}>
                        Inicial ({despacho ? "Tara" : "Bruto"}):
                      </Text>
                      <Text size="xs" fw={400}>
                        {formatFecha(fechaInicial)}
                      </Text>
                    </Group>
                    <Group gap={4} wrap="nowrap">
                      <Text size="xs" fw={800} c={"yellow"}>
                        Final ({despacho ? "Bruto" : "Tara"}):
                      </Text>
                      <Text size="xs" fw={400}>
                        {formatFecha(fechaFinal)}
                      </Text>
                    </Group>
                  </Stack>
                );
              },
            },
            // ── Pesos dinámicos según tipo_pesaje ──
            {
              accessor: "pesos",
              title: "Pesos",
              width: 150,
              render: (r: RES_ResumenBalanzaItem) => {
                const despacho = esDespacho(r);
                // Etiquetas siempre muestran el TIPO físico del pesaje (TARA o BRUTO),
                // en el orden que corresponde al flujo:
                //   - RECEPCIÓN: camión llega cargado  → Inicial=Bruto, Final=Tara.
                //   - DESPACHO:  camión llega vacío    → Inicial=Tara,  Final=Bruto.
                const label1 = despacho ? "Tara" : "Bruto";
                const label2 = despacho ? "Bruto" : "Tara";
                const valorLabel1 = formatTonelada(
                  despacho ? r.peso_tara : r.peso_bruto,
                );
                const valorLabel2 = formatTonelada(
                  despacho ? r.peso_bruto : r.peso_tara,
                );
                return (
                  <div className="flex ">
                    <Stack gap={3}>
                      <Group gap={4}>
                        <Text size="xs" fw={800}>
                          {label1}:
                        </Text>
                        <Text size="xs">{valorLabel1}</Text>
                      </Group>
                      <Group gap={4}>
                        <Text size="xs" fw={800}>
                          {label2}:
                        </Text>
                        <Text size="xs">{valorLabel2}</Text>
                      </Group>
                      <Group c={"teal"} gap={4}>
                        <Text size="xs" fw={800}>
                          Neto:
                        </Text>
                        {r.peso_neto !== null ? (
                          <Badge
                            variant="gradient"
                            gradient={{ from: "teal", to: "green", deg: 45 }}
                            size="md"
                            radius="md"
                          >
                            {formatTonelada(r.peso_neto)}
                          </Badge>
                        ) : (
                          <Text size="xs" c="dimmed">
                            ---
                          </Text>
                        )}
                      </Group>
                    </Stack>
                  </div>
                );
              },
            },
            {
              accessor: "observaciones",
              title: "Observaciones",
              width: 200,
              render: (r: RES_ResumenBalanzaItem) => {
                return (
                  <Text size="xs">{r.observaciones?.toUpperCase() || "-"}</Text>
                );
              },
            },
            {
              accessor: "acciones",
              title: "Acciones",
              width: 120,
              textAlign: "center",
              render: (r: RES_ResumenBalanzaItem) => {
                const despacho = esDespacho(r);
                const particion = esParticion(r);
                const bloqueado = estaBloqueado(r);
                const totalEvidencias = particion
                  ? contarEvidenciasPesaje(r.particion_evidencias)
                  : contarEvidenciasPesaje(r.lote_evidencias);

                return (
                  <Group gap={6} justify="center" wrap="nowrap">
                    {!despacho && (
                      <Tooltip
                        label={`Evidencias (${totalEvidencias}) — ver o gestionar`}
                        withArrow
                      >
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color={totalEvidencias > 0 ? "indigo" : "gray"}
                          onClick={() => setEvidenciasItem(r)}
                          aria-label="Evidencias"
                        >
                          <IconPaperclip size={16} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                    {/* Editar: sólo filas de recepción (lote o partición).
                        Las filas DISTRIBUCION_DETALLE se editan desde Despachos. */}
                    {!despacho && r.id_lote != null && (
                      <Tooltip
                        label={
                          bloqueado
                            ? tooltipBloqueo(r)
                            : particion
                              ? "Editar Partición"
                              : "Editar Lote"
                        }
                        withArrow
                        multiline
                        w={280}
                      >
                        <span>
                          <ActionIcon
                            size="sm"
                            variant="subtle"
                            color={bloqueado ? "zinc" : "amber"}
                            disabled={bloqueado}
                            onClick={() => {
                              if (particion) {
                                setEditingParticion(r);
                              } else {
                                setEditingLote(r);
                              }
                            }}
                            className={
                              bloqueado
                                ? "text-zinc-600 cursor-not-allowed"
                                : "text-amber-500 hover:bg-white/5 rounded-lg"
                            }
                          >
                            <IconPencil size={16} />
                          </ActionIcon>
                        </span>
                      </Tooltip>
                    )}
                    {/* <Tooltip label="Historial de cambios" withArrow>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="yellow"
                        onClick={() => {
                          setLoteHistorial(r);
                          setHistorialModalOpen(true);
                        }}
                        className="text-zinc-400 hover:text-amber-400 hover:bg-white/5 rounded-lg"
                      >
                        <IconHistory size={16} />
                      </ActionIcon>
                    </Tooltip> */}
                  </Group>
                );
              },
            },
          ]}
        />
      </Stack>

      {/* Modal: Evidencias de pesaje (ver, subir, reemplazar, eliminar) */}
      <ModalEvidenciasPesaje
        opened={Boolean(evidenciasItem)}
        item={evidenciasItem}
        onClose={() => setEvidenciasItem(null)}
        onEvidenciasActualizadas={(idRow, nuevas) => {
          actualizarEvidenciasItem(idRow, nuevas);
        }}
      />

      {/* Modal: Editar Lote de Mineral (sólo LOTE_RECEPCION) */}
      {editingLote && (
        <ModalEditarResumenLote
          opened={!!editingLote}
          lote={editingLote}
          onClose={() => setEditingLote(null)}
          onSuccess={loadResumen}
        />
      )}

      {/* Modal: Editar Partición (sólo filas PARTICION) */}
      {editingParticion && (
        <ModalEditarParticion
          opened={!!editingParticion}
          particion={editingParticion}
          onClose={() => setEditingParticion(null)}
          onSuccess={loadResumen}
        />
      )}

      {/* Modal: Historial de cambios */}
      <ModalEstandar
        opened={historialModalOpen}
        close={() => {
          setHistorialModalOpen(false);
          setLoteHistorial(null);
        }}
        title={
          <Group gap={6}>
            <IconHistory size={20} className="text-amber-400" />
            <span>Historial de Cambios</span>
          </Group>
        }
        size="lg"
        rightSection={
          loteHistorial ? (
            <Text size="xs" c="dimmed" fw={600} className="font-mono">
              {esDespacho(loteHistorial)
                ? `DESPACHO #${loteHistorial.despacho_correlativo ?? ""} / Part. #${loteHistorial.numero_particion ?? ""}`
                : esParticion(loteHistorial)
                  ? `LOTE #${loteHistorial.lote_correlativo ?? ""} / Part. ${loteHistorial.particion_letra ?? ""}`
                  : `LOTE #${loteHistorial.lote_correlativo ?? ""}`}
            </Text>
          ) : undefined
        }
      >
        <CambiosLogViewer cambios={loteHistorial?.lote_log_cambios} />
      </ModalEstandar>
    </div>
  );
};
