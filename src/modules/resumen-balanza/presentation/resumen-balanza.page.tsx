import { useMemo, useState } from "react";
import clsx from "clsx";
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
  Pagination,
  LoadingOverlay,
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

interface GrupoRecepcionBalanza {
  id_recepcion_unidad: number;
  tipo_ingreso: string;
  vehiculo_placa: string | null;
  vehiculo_carreta_placa: string | null;
  empresa_transporte_razon_social: string | null;
  conductor_nombre_completo: string | null;
  conductor_licencia: string | null;
  fecha_hora_ingreso: string;
  fecha_hora_inicio_pesaje: string | null;
  cargas: RES_ResumenBalanzaItem[];
}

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

  // Hover por grupo/fila (rowId = null cuando el mouse está en celdas de transporte con rowSpan)
  const [hovered, setHovered] = useState<{
    groupId: number;
    rowId: string | null;
  } | null>(null);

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

  const grupos = useMemo<GrupoRecepcionBalanza[]>(() => {
    const mapa = new Map<number, GrupoRecepcionBalanza>();
    for (const item of items) {
      const existing = mapa.get(item.id_recepcion_unidad);
      if (existing) {
        existing.cargas.push(item);
      } else {
        mapa.set(item.id_recepcion_unidad, {
          id_recepcion_unidad: item.id_recepcion_unidad,
          tipo_ingreso:
            item.tipo_ingreso ||
            (esParticion(item) ? TipoIngreso.RecepcionMineral : "—"),
          vehiculo_placa: item.vehiculo_placa,
          vehiculo_carreta_placa: item.vehiculo_carreta_placa,
          empresa_transporte_razon_social: item.empresa_transporte_razon_social,
          conductor_nombre_completo: item.conductor_nombre_completo,
          conductor_licencia: item.conductor_licencia,
          fecha_hora_ingreso: item.fecha_hora_ingreso,
          fecha_hora_inicio_pesaje: item.fecha_hora_inicio_pesaje ?? null,
          cargas: [item],
        });
      }
    }
    return Array.from(mapa.values()).sort((a, b) => {
      const fa = a.fecha_hora_inicio_pesaje || a.fecha_hora_ingreso || "";
      const fb = b.fecha_hora_inicio_pesaje || b.fecha_hora_ingreso || "";
      const cmp = fb.localeCompare(fa);
      return cmp !== 0 ? cmp : b.id_recepcion_unidad - a.id_recepcion_unidad;
    });
  }, [items]);

  // Paginación por recepción de unidad para no partir un vehículo entre páginas
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [prevGrupos, setPrevGrupos] = useState(grupos);
  if (grupos !== prevGrupos) {
    setPrevGrupos(grupos);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(grupos.length / pageSize));
  const pagedGrupos = useMemo(() => {
    const from = (page - 1) * pageSize;
    return grupos.slice(from, from + pageSize);
  }, [grupos, page, pageSize]);

  const fromItem = grupos.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const toItem = Math.min(page * pageSize, grupos.length);

  const getCondicionColor = (condicion: string) =>
    condicion === "Ficticio"
      ? "orange"
      : condicion === TipoIngreso.DespachoMineral
        ? "cyan"
        : condicion === "Otros Servicios"
          ? "violet"
          : "indigo";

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

      {/* Tabla Resumen agrupada por recepción de unidad con rowSpan real */}
      <Stack gap="md">
        <div className="relative bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden backdrop-blur-sm">
          <LoadingOverlay
            visible={loading}
            zIndex={10}
            overlayProps={{ radius: "sm", blur: 1, backgroundOpacity: 0.35 }}
          />
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse table-auto">
              <thead>
                <tr className="bg-zinc-950 border-b border-zinc-800">
                  <th
                    colSpan={3}
                    className="px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-zinc-100 border-r border-zinc-700"
                  >
                    Transporte
                  </th>
                  <th
                    colSpan={6}
                    className="px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-zinc-100"
                  >
                    Cargas
                  </th>
                </tr>
                <tr className="bg-zinc-900/90 border-b border-zinc-800 text-xs font-semibold text-zinc-300">
                  <th className="px-2 py-2.5 text-center border-r border-zinc-800 w-12">
                    #
                  </th>
                  <th className="px-3 py-2.5 text-center border-r border-zinc-800 min-w-[165px]">
                    Vehículo
                  </th>
                  <th className="px-3 py-2.5 border-r border-zinc-700 min-w-[150px]">
                    Transporte
                  </th>
                  <th className="px-3 py-2.5 border-r border-zinc-800 min-w-[175px]">
                    Emisor
                  </th>
                  <th className="px-3 py-2.5 text-center border-r border-zinc-800 min-w-[170px]">
                    Carga
                  </th>
                  <th className="px-3 py-2.5 border-r border-zinc-800 min-w-[240px] whitespace-nowrap">
                    Fechas Pesaje
                  </th>
                  <th className="px-3 py-2.5 border-r border-zinc-800 min-w-[145px] whitespace-nowrap">
                    Pesos
                  </th>
                  <th className="px-3 py-2.5 border-r border-zinc-800 w-[160px] max-w-[190px]">
                    Observaciones
                  </th>
                  <th className="px-3 py-2.5 text-center w-[96px] whitespace-nowrap">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody onMouseLeave={() => setHovered(null)}>
                {pagedGrupos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-16 text-center text-sm text-zinc-400"
                    >
                      {sucursal?.id_sucursal
                        ? "No se encontraron registros de balanza para los filtros aplicados."
                        : "Debe seleccionar una sucursal en la parte superior para visualizar la información."}
                    </td>
                  </tr>
                ) : (
                  pagedGrupos.flatMap((g, gIdx) => {
                    const rowSpan = g.cargas.length;
                    const groupNumber = (page - 1) * pageSize + gIdx + 1;
                    const groupBg =
                      gIdx % 2 === 1 ? "bg-zinc-900/40" : "bg-transparent";
                    const condicion = g.tipo_ingreso || "—";
                    const isGroupHighlighted =
                      hovered?.groupId === g.id_recepcion_unidad;
                    const transportCellHighlight = clsx(
                      "transition-all duration-150",
                      hovered &&
                        (isGroupHighlighted
                          ? "bg-zinc-800/75 opacity-100"
                          : "opacity-35"),
                    );
                    const onEnterTransport = () =>
                      setHovered({
                        groupId: g.id_recepcion_unidad,
                        rowId: null,
                      });

                    return g.cargas.map((r, cIdx) => {
                      const isCargaHighlighted =
                        hovered !== null &&
                        isGroupHighlighted &&
                        (hovered.rowId === null || hovered.rowId === r.id_row);
                      const cargaCellHighlight = clsx(
                        "transition-all duration-150",
                        hovered &&
                          (isCargaHighlighted
                            ? "bg-zinc-800/75 opacity-100"
                            : "opacity-35"),
                      );
                      const onEnterCarga = () =>
                        setHovered({
                          groupId: g.id_recepcion_unidad,
                          rowId: r.id_row,
                        });
                      const despacho = esDespacho(r);
                      const particion = esParticion(r);
                      const bloqueado = estaBloqueado(r);
                      const totalEvidencias = particion
                        ? contarEvidenciasPesaje(r.particion_evidencias)
                        : contarEvidenciasPesaje(r.lote_evidencias);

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

                      const origenLine: string[] = [];
                      if (despacho) {
                        if (r.origen_correlativo) {
                          origenLine.push(r.origen_correlativo);
                        }
                        if (r.numero_particion != null) {
                          origenLine.push(`P-${r.numero_particion}`);
                        }
                      }

                      // RECEPCIÓN / OTROS SERVICIOS: el camión llega cargado → Inicial=Bruto, Final=Tara.
                      // DESPACHO:                    el camión llega vacío   → Inicial=Tara,  Final=Bruto.
                      const fechaInicial = despacho
                        ? r.fecha_hora_peso_tara
                        : r.fecha_hora_peso_bruto;
                      const fechaFinal = despacho
                        ? r.fecha_hora_peso_bruto
                        : r.fecha_hora_peso_tara;
                      const label1 = despacho ? "Tara" : "Bruto";
                      const label2 = despacho ? "Bruto" : "Tara";
                      const valorLabel1 = formatTonelada(
                        despacho ? r.peso_tara : r.peso_bruto,
                      );
                      const valorLabel2 = formatTonelada(
                        despacho ? r.peso_bruto : r.peso_tara,
                      );

                      return (
                        <tr
                          key={r.id_row}
                          className={clsx(
                            groupBg,
                            cIdx === 0 && gIdx > 0
                              ? "border-t border-t-zinc-700"
                              : cIdx > 0
                                ? "border-t border-t-zinc-800/70"
                                : "",
                          )}
                        >
                          {cIdx === 0 && (
                            <>
                              <td
                                rowSpan={rowSpan}
                                onMouseEnter={onEnterTransport}
                                className={clsx(
                                  "px-2 py-2.5 text-center align-middle border-r border-zinc-800 text-xs text-zinc-300",
                                  transportCellHighlight,
                                )}
                              >
                                {groupNumber}
                              </td>
                              <td
                                rowSpan={rowSpan}
                                onMouseEnter={onEnterTransport}
                                className={clsx(
                                  "px-3 py-2.5 align-middle border-r border-zinc-800",
                                  transportCellHighlight,
                                )}
                              >
                                <Stack gap={4} align="center">
                                  <Badge
                                    variant="light"
                                    color={getCondicionColor(condicion)}
                                    radius="md"
                                    size="sm"
                                    fw={700}
                                    tt="uppercase"
                                    mb={2}
                                  >
                                    {condicion}
                                  </Badge>
                                  <Text size="sm" c="white" fw={500}>
                                    {g.vehiculo_placa || "SIN PLACA"}
                                  </Text>
                                  {g.vehiculo_carreta_placa && (
                                    <Text size="xs" c="dimmed">
                                      {g.vehiculo_carreta_placa}
                                    </Text>
                                  )}
                                  <Text size="xs" c="dimmed">
                                    {formatFecha(g.fecha_hora_inicio_pesaje)}
                                  </Text>
                                </Stack>
                              </td>
                              <td
                                rowSpan={rowSpan}
                                onMouseEnter={onEnterTransport}
                                className={clsx(
                                  "px-3 py-2.5 align-middle border-r border-zinc-700",
                                  transportCellHighlight,
                                )}
                              >
                                <Stack gap={4} align="flex-start">
                                  <Text size="xs" fw={600} c="gray.2">
                                    Transportista:{" "}
                                    {g.empresa_transporte_razon_social || "-"}
                                  </Text>
                                  {g.conductor_nombre_completo ? (
                                    <div>
                                      <Text size="xs" c="gray.4">
                                        Conductor: {g.conductor_nombre_completo}
                                      </Text>
                                      <Text size="xs" c="dimmed">
                                        Licencia: {g.conductor_licencia || "—"}
                                      </Text>
                                    </div>
                                  ) : (
                                    <span className="text-zinc-600 italic text-xs">
                                      Conductor no registrado
                                    </span>
                                  )}
                                </Stack>
                              </td>
                            </>
                          )}

                          {/* Emisor */}
                          <td
                            onMouseEnter={onEnterCarga}
                            className={clsx(
                              "px-3 py-2.5 align-middle border-r border-zinc-800",
                              cargaCellHighlight,
                            )}
                          >
                            {despacho ? (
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
                            ) : r.tipo_ingreso === "Otros Servicios" ? (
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
                            ) : (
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
                            )}
                          </td>

                          {/* Carga */}
                          <td
                            onMouseEnter={onEnterCarga}
                            className={clsx(
                              "px-3 py-2.5 align-middle border-r border-zinc-800 text-center",
                              cargaCellHighlight,
                            )}
                          >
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
                                  c={
                                    despacho
                                      ? "lime"
                                      : particion
                                        ? "cyan"
                                        : "teal"
                                  }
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

                              <Group mt={1} gap={0} wrap="nowrap">
                                <Badge
                                  size="sm"
                                  variant="light"
                                  color={r.ticket_correlativo ? "teal" : "gray"}
                                >
                                  {r.ticket_correlativo || "Sin ticket"}
                                </Badge>

                                {!despacho && loteTicketDto && (
                                  <Tooltip label="Ticket Humedad" withArrow>
                                    <ActionIcon
                                      variant="subtle"
                                      color="indigo"
                                      radius="md"
                                      size="md"
                                      onClick={() => printTicket(loteTicketDto)}
                                    >
                                      <IconBarcode size={16} />
                                    </ActionIcon>
                                  </Tooltip>
                                )}

                                <Tooltip label="Ticket de Balanza" withArrow>
                                  <ActionIcon
                                    variant="subtle"
                                    color={despacho ? "cyan" : "teal"}
                                    radius="md"
                                    size="md"
                                    disabled={
                                      r.ticket_correlativo ? false : true
                                    }
                                    onClick={() => {
                                      if (
                                        despacho &&
                                        r.id_distribucion_detalle
                                      ) {
                                        printTicketBalanzaByDistribucionDetalle(
                                          r.id_distribucion_detalle,
                                        );
                                      } else if (particion && r.id_particion) {
                                        printTicketBalanzaParticion(
                                          r.id_particion,
                                        );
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
                                (r.lote_tipo_producto ||
                                  r.lote_tipo_mineral) && (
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
                          </td>

                          {/* Fechas Pesaje */}
                          <td
                            onMouseEnter={onEnterCarga}
                            className={clsx(
                              "px-3 py-2.5 align-middle border-r border-zinc-800 whitespace-nowrap",
                              cargaCellHighlight,
                            )}
                          >
                            <Stack gap={2}>
                              <Group gap={4} wrap="nowrap">
                                <Text size="xs" fw={800} c="teal">
                                  Inicial ({despacho ? "Tara" : "Bruto"}):
                                </Text>
                                <Text size="xs" fw={400}>
                                  {formatFecha(fechaInicial)}
                                </Text>
                              </Group>
                              <Group gap={4} wrap="nowrap">
                                <Text size="xs" fw={800} c="yellow">
                                  Final ({despacho ? "Bruto" : "Tara"}):
                                </Text>
                                <Text size="xs" fw={400}>
                                  {formatFecha(fechaFinal)}
                                </Text>
                              </Group>
                            </Stack>
                          </td>

                          {/* Pesos */}
                          <td
                            onMouseEnter={onEnterCarga}
                            className={clsx(
                              "px-3 py-2.5 align-middle border-r border-zinc-800 whitespace-nowrap",
                              cargaCellHighlight,
                            )}
                          >
                            <Stack gap={3}>
                              <Group gap={4} wrap="nowrap">
                                <Text size="xs" fw={800}>
                                  {label1}:
                                </Text>
                                <Text size="xs">{valorLabel1}</Text>
                              </Group>
                              <Group gap={4} wrap="nowrap">
                                <Text size="xs" fw={800}>
                                  {label2}:
                                </Text>
                                <Text size="xs">{valorLabel2}</Text>
                              </Group>
                              <Group c="teal" gap={4} wrap="nowrap">
                                <Text size="xs" fw={800}>
                                  Neto:
                                </Text>
                                {r.peso_neto !== null ? (
                                  <Badge
                                    variant="gradient"
                                    gradient={{
                                      from: "teal",
                                      to: "green",
                                      deg: 45,
                                    }}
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
                          </td>

                          {/* Observaciones */}
                          <td
                            onMouseEnter={onEnterCarga}
                            className={clsx(
                              "px-3 py-2.5 align-middle border-r border-zinc-800 max-w-[190px] break-words",
                              cargaCellHighlight,
                            )}
                          >
                            <Text size="xs">
                              {r.observaciones?.toUpperCase() || "-"}
                            </Text>
                          </td>

                          {/* Acciones */}
                          <td
                            onMouseEnter={onEnterCarga}
                            className={clsx(
                              "px-3 py-2.5 align-middle text-center whitespace-nowrap",
                              cargaCellHighlight,
                            )}
                          >
                            <Group gap={6} justify="center" wrap="nowrap">
                              {!despacho && (
                                <Tooltip
                                  label={`Evidencias (${totalEvidencias}) — ver o gestionar`}
                                  withArrow
                                >
                                  <ActionIcon
                                    size="md"
                                    variant="subtle"
                                    color={
                                      totalEvidencias > 0 ? "indigo" : "gray"
                                    }
                                    onClick={() => setEvidenciasItem(r)}
                                    aria-label="Evidencias"
                                  >
                                    <IconPaperclip size={16} />
                                  </ActionIcon>
                                </Tooltip>
                              )}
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
                                >
                                  <span>
                                    <ActionIcon
                                      size="md"
                                      variant="subtle"
                                      color={bloqueado ? "gray" : "yellow"}
                                      disabled={bloqueado}
                                      onClick={() => {
                                        if (particion) {
                                          setEditingParticion(r);
                                        } else {
                                          setEditingLote(r);
                                        }
                                      }}
                                    >
                                      <IconPencil size={16} />
                                    </ActionIcon>
                                  </span>
                                </Tooltip>
                              )}
                            </Group>
                          </td>
                        </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-zinc-900/50 border-t border-zinc-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <Text size="xs" c="dimmed">
              {fromItem} - {toItem} de {grupos.length} recepciones (
              {items.length} cargas)
            </Text>
            <Group gap="sm" wrap="nowrap">
              <Group gap={6} wrap="nowrap">
                <Text size="xs" c="dimmed">
                  Filas por página
                </Text>
                <Select
                  size="xs"
                  w={74}
                  data={["5", "10", "25", "50", "100"]}
                  value={String(pageSize)}
                  allowDeselect={false}
                  onChange={(val) => {
                    if (!val) return;
                    setPageSize(Number(val));
                    setPage(1);
                  }}
                />
              </Group>
              <Pagination
                total={totalPages}
                value={page}
                onChange={setPage}
                size="sm"
              />
            </Group>
          </div>
        </div>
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
