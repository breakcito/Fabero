import { useEffect, useState, useMemo } from "react";
import {
  Button,
  Group,
  Loader,
  Select,
  SimpleGrid,
  Stack,
  Text,
  SegmentedControl,
  Box,
} from "@mantine/core";
import { IconFileSpreadsheet, IconPlus, IconReceipt } from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { AuxService } from "../../../service/auxiliar.service";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import { EstadoComprobanteCompra } from "../../../shared/enums/contabilidad-compra/estado-comprobante-compra";
import { EstadoComprobanteVenta } from "../../../shared/enums/contabilidad-venta/estado-comprobante-venta";
import type { RES_Proveedor } from "../../../service/responses/proveedor";
import type { IArchivo } from "../../../shared/interfaces/archivo";

// Hooks & Services - Compra
import { useComprobantesCompra } from "../hooks/useComprobantesCompra";
import { usePagosComprobante } from "../hooks/usePagosComprobante";
import { useDocumentosCompraPdf } from "../hooks/useDocumentosCompraPdf";
import { useNotasComprobante } from "../hooks/useNotasComprobante";
import { ContabilidadCompraService } from "../service/contabilidad-compra.service";
import type { REQ_RegistrarNotaComprobante } from "../service/contabilidad-compra.requests";
import type { TipoAprobacionComprobante } from "../../../shared/enums/contabilidad-compra/tipo-aprobacion-comprobante";
import { TipoNotaComprobante } from "../../../shared/enums/contabilidad-compra/tipo-nota-comprobante";
import type { RES_ComprobanteCompra, RES_ComprobanteNota } from "../service/contabilidad-compra.responses";

// Hooks & Services - Venta
import { useComprobantesVenta } from "../hooks/useComprobantesVenta";
import { usePagosComprobanteVenta } from "../hooks/usePagosComprobanteVenta";
import { ContabilidadVentaService } from "../service/contabilidad-venta.service";
import type { RES_ComprobanteVenta } from "../service/contabilidad-venta.responses";

// Componentes Reutilizados (Compartidos para Compra y Venta)
import { ComprobanteCard } from "./components/comprobante-card";
import { ModalHistorialPagos } from "./components/modal-historial-pagos";
import { ModalRegistroPago } from "./components/modal-registro-pago";
import { ModalAnularComprobante, type NotaAnulacionData } from "./components/modal-anular-comprobante";
import { ModalEditarComprobanteCompra } from "./components/modal-editar-comprobante-compra";
import { ModalRegistroComprobante } from "./components/modal-registro-comprobante";
import { ModalGestionarEvidencias } from "./components/modal-gestionar-evidencias";
import { ModalRegistroNotaComprobante } from "./components/modal-registro-nota-comprobante";
import { ModalAnularNotaComprobante } from "./components/modal-anular-nota-comprobante";

// Único componente nuevo exclusivo para Contabilidad Venta
import { ModalRegistroComprobanteVenta } from "./components/modal-registro-comprobante-venta";

// Shared Utils
import { ModalEstandar } from "../../../presentation/utils/modal-estandar";
import { ArchivoCard } from "../../../presentation/utils/archivo/archivo-card";
import { CambiosLogViewer } from "../../../presentation/utils/cambios-log-viewer";
import { downloadWorkbook } from "../../../presentation/utils/excel/excel-utils";
import { useNotify } from "../../../hooks/useNotify";
import {
  DateRangeFilter,
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-zinc-500 transition-all h-9.5",
  label: "text-zinc-400 mb-1 font-medium text-xs ml-1 flex items-center gap-1.5",
};

const ESTADOS_FILTRO_COMPRA = [
  "Todos",
  EstadoComprobanteCompra.EnEspera,
  EstadoComprobanteCompra.EnProceso,
  EstadoComprobanteCompra.Pagado,
  EstadoComprobanteCompra.Anulado,
];

const ESTADOS_FILTRO_VENTA = [
  "Todos",
  EstadoComprobanteVenta.EnEspera,
  EstadoComprobanteVenta.EnProceso,
  EstadoComprobanteVenta.Pagado,
  EstadoComprobanteVenta.Anulado,
];

export default function ContabilidadPage() {
  // Estado local para alternar entre Compra y Venta (sin alterar enrutación)
  const [tipoContabilidad, setTipoContabilidad] = useState<"compra" | "venta">("compra");

  useTitlePage(
    tipoContabilidad === "compra" ? "Contabilidad Compra" : "Contabilidad Venta",
    true,
    true,
  );

  const handleCambioTipo = (valor: string) => {
    setTipoContabilidad(valor as "compra" | "venta");
  };

  const { notifyError, notifySuccess } = useNotify();

  // --- SECCIÓN: CONTABILIDAD COMPRA ---
  const {
    idProveedorFiltro,
    setIdProveedorFiltro,
    estadoFiltro: estadoFiltroCompra,
    setEstadoFiltro: setEstadoFiltroCompra,
    fechaInicio: fechaInicioCompra,
    setFechaInicio: setFechaInicioCompra,
    fechaFin: fechaFinCompra,
    setFechaFin: setFechaFinCompra,
    loading: loadingCompra,
    comprobantes: comprobantesCompra,
    editandoId: editandoIdCompra,
    anulandoId: anulandoIdCompra,
    aprobandoId,
    submitting: submittingCompra,
    cargarComprobantes: cargarComprobantesCompra,
    crearComprobante: crearComprobanteCompra,
    editarComprobante: editarComprobanteCompra,
    aprobarComprobante,
    anularComprobante: anularComprobanteCompra,
    actualizarComprobanteEnLista,
  } = useComprobantesCompra();

  const { anularPago: anularPagoCompra } = usePagosComprobante();
  const { imprimirDocumento: imprimirDocumentoCompra } = useDocumentosCompraPdf();

  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [loadingProveedores, setLoadingProveedores] = useState(true);
  const [modalRegistroCompraOpened, setModalRegistroCompraOpened] = useState(false);

  // --- SECCIÓN: CONTABILIDAD VENTA ---
  const {
    idPlantaFiltro,
    setIdPlantaFiltro,
    estadoFiltro: estadoFiltroVenta,
    setEstadoFiltro: setEstadoFiltroVenta,
    fechaInicio: fechaInicioVenta,
    setFechaInicio: setFechaInicioVenta,
    fechaFin: fechaFinVenta,
    setFechaFin: setFechaFinVenta,
    loading: loadingVenta,
    comprobantes: comprobantesVenta,
    anulandoId: anulandoIdVenta,
    marcandoPagadoId: marcandoPagadoIdVenta,
    submitting: submittingVenta,
    cargarComprobantes: cargarComprobantesVenta,
    crearComprobante: crearComprobanteVenta,
    anularComprobante: anularComprobanteVenta,
    marcarPagado: marcarPagadoVenta,
  } = useComprobantesVenta();

  const { anularPago: anularPagoVenta } = usePagosComprobanteVenta();

  const [plantas, setPlantas] = useState<Array<{ id: number; ruc: string; razon_social: string }>>([]);
  const [loadingPlantas, setLoadingPlantas] = useState(true);
  const [modalRegistroVentaOpened, setModalRegistroVentaOpened] = useState(false);
  const [comprobanteVentaAMarcarPagado, setComprobanteVentaAMarcarPagado] =
    useState<RES_ComprobanteVenta | null>(null);

  // Estados de Modales Reutilizados
  const [comprobanteHistorial, setComprobanteHistorial] =
    useState<RES_ComprobanteCompra | RES_ComprobanteVenta | null>(null);
  const [comprobantePago, setComprobantePago] =
    useState<RES_ComprobanteCompra | RES_ComprobanteVenta | null>(null);
  const [submittingPago, setSubmittingPago] = useState(false);
  const [comprobanteAAnular, setComprobanteAAnular] =
    useState<RES_ComprobanteCompra | RES_ComprobanteVenta | null>(null);

  // Notas de crédito / débito (solo Contabilidad Compra)
  const { registrandoPorId, anulandoPorId, registrarNota, anularNota } =
    useNotasComprobante();
  const [comprobanteNota, setComprobanteNota] =
    useState<RES_ComprobanteCompra | null>(null);
  const [tipoNota, setTipoNota] = useState<TipoNotaComprobante>(
    TipoNotaComprobante.Credito,
  );
  const [notaAAnular, setNotaAAnular] = useState<RES_ComprobanteNota | null>(
    null,
  );
  const [notaIdAnulando, setNotaIdAnulando] = useState<number | null>(null);
  const [comprobanteAEditar, setComprobanteAEditar] =
    useState<RES_ComprobanteCompra | null>(null);
  const [comprobanteCambiosLog, setComprobanteCambiosLog] =
    useState<RES_ComprobanteCompra | null>(null);
  const [exportandoExcelCompra, setExportandoExcelCompra] = useState(false);

  // Modal Evidencias
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [selectedEvidencias, setSelectedEvidencias] = useState<IArchivo[] | null>(null);
  const [tituloEvidencias, setTituloEvidencias] = useState<string>(
    "Evidencias del Comprobante",
  );
  // Gestor de evidencias (solo comprobantes de compra: permite agregar y quitar)
  const [comprobanteEvidencias, setComprobanteEvidencias] =
    useState<RES_ComprobanteCompra | null>(null);

  // Cargar Catálogos Auxiliares
  useEffect(() => {
    let cancelled = false;
    AuxService.get_proveedores({ estado: EstadoBase.Activo })
      .then((res) => {
        if (!cancelled && res.success && res.data) setProveedores(res.data);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoadingProveedores(false);
      });

    AuxService.get_plantas_despachable()
      .then((res) => {
        if (!cancelled && Array.isArray(res)) setPlantas(res);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoadingPlantas(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // --- HANDLERS UNIFICADOS ---
  const handleAprobarCompraInline = async (id: number, tipo: TipoAprobacionComprobante) => {
    await aprobarComprobante(id, { tipo });
  };

  const handleConfirmarAnular = async (
    motivo: string,
    notaAnulacion?: NotaAnulacionData,
  ) => {
    if (!comprobanteAAnular) return;
    const isVenta = "id_planta_destino" in comprobanteAAnular;
    if (isVenta) {
      const ok = await anularComprobanteVenta(comprobanteAAnular.id, { motivo });
      if (ok) setComprobanteAAnular(null);
    } else {
      const ok = await anularComprobanteCompra(comprobanteAAnular.id, {
        motivo,
        codigo_nota: notaAnulacion?.codigo_nota,
        fecha_emision_nota: notaAnulacion?.fecha_emision_nota,
        documentos_nota: notaAnulacion?.documentos_nota,
      });
      if (ok) setComprobanteAAnular(null);
    }
  };

  const handleDescargarExcelCompra = async () => {
    if (comprobantesCompra.length === 0) {
      notifyError("No hay comprobantes de compra para exportar.");
      return;
    }

    setExportandoExcelCompra(true);
    try {
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Comprobantes Compra");

      sheet.columns = [
        { header: "Comprobante", key: "codigo", width: 18 },
        { header: "Estado", key: "estado", width: 14 },
        { header: "Fecha Emisión", key: "fecha_emision", width: 15 },
        { header: "Valorización", key: "valorizacion", width: 18 },
        { header: "Dirimencia", key: "dirimencia", width: 18 },
        { header: "Proveedor", key: "proveedor", width: 32 },
        { header: "RUC", key: "ruc", width: 14 },
        { header: "Concesión", key: "concesion", width: 22 },
        { header: "TC Venta", key: "tc", width: 12 },
        { header: "Valor Venta (USD)", key: "valor_venta", width: 18 },
        { header: "IGV (USD)", key: "igv", width: 14 },
        { header: "Total (USD)", key: "total", width: 16 },
        { header: "Neto Original (USD)", key: "neto", width: 18 },
        { header: "Neto Final (USD)", key: "neto_final", width: 18 },
        { header: "Pagado Neto (USD)", key: "pagado_neto", width: 18 },
        { header: "Detracción Original (S/)", key: "detraccion_soles", width: 22 },
        { header: "Detracción Final (S/)", key: "detraccion_soles_final", width: 22 },
        { header: "Pagado Detracción (S/)", key: "pagado_detraccion", width: 22 },
        { header: "Notas Vigentes", key: "notas_count", width: 14 },
        { header: "Registrado Por", key: "registrado_por", width: 26 },
      ];

      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF312E81" },
      };
      headerRow.alignment = { vertical: "middle", horizontal: "center" };

      comprobantesCompra.forEach((c) => {
        sheet.addRow({
          codigo: c.codigo_completo,
          estado: c.estado,
          fecha_emision: c.fecha_emision ? c.fecha_emision.slice(0, 10) : "",
          valorizacion: c.valorizacion_correlativo ?? "",
          dirimencia: c.valorizacion_correlativo_dirimencia ?? "",
          proveedor: c.proveedor_nombre ?? "",
          ruc: c.proveedor_ruc ?? "",
          concesion: c.concesion_nombre ?? "",
          tc: Number(c.tipo_cambio_venta ?? 0),
          valor_venta: Number(c.valor_venta ?? 0),
          igv: Number(c.monto_igv ?? 0),
          total: Number(c.total ?? 0),
          neto: Number(c.monto_neto ?? 0),
          neto_final: Number(c.monto_neto_final ?? 0),
          pagado_neto: Number(c.avance_pago_neto ?? 0),
          detraccion_soles: Number(c.monto_detraccion_soles ?? 0),
          detraccion_soles_final: Number(c.monto_detraccion_soles_final ?? 0),
          pagado_detraccion: Number(c.avance_pago_detraccion ?? 0),
          notas_count: Number(c.notas_count ?? 0),
          registrado_por: c.empleado_registro_nombre ?? "",
        });
      });

      const columnasMoneda = [
        "valor_venta",
        "igv",
        "total",
        "neto",
        "neto_final",
        "pagado_neto",
        "detraccion_soles",
        "detraccion_soles_final",
        "pagado_detraccion",
      ];
      columnasMoneda.forEach((key) => {
        sheet.getColumn(key).numFmt = "#,##0.00";
      });
      sheet.getColumn("tc").numFmt = "0.000";

      const sufijoFecha = new Date().toISOString().slice(0, 10);
      await downloadWorkbook(workbook, `comprobantes-compra-${sufijoFecha}.xlsx`);
      notifySuccess("Reporte Excel generado correctamente.");
    } catch (err) {
      console.error("Error al exportar Excel de compras:", err);
      notifyError("No se pudo generar el archivo Excel.");
    } finally {
      setExportandoExcelCompra(false);
    }
  };

  // Notas de crédito / débito
  const handleAbrirNota = (
    comprobante: RES_ComprobanteCompra,
    tipo: TipoNotaComprobante,
  ) => {
    setComprobanteNota(comprobante);
    setTipoNota(tipo);
  };

  const handleRegistrarNota = async (
    payload: REQ_RegistrarNotaComprobante,
  ): Promise<boolean> => {
    if (!comprobanteNota) return false;
    const actualizado = await registrarNota(comprobanteNota.id, payload);
    if (actualizado) {
      actualizarComprobanteEnLista(actualizado);
      return true;
    }
    return false;
  };

  const handleConfirmarAnularNota = async (motivo: string) => {
    if (!notaAAnular) return;
    const actualizado = await anularNota(notaAAnular.id, { motivo });
    if (actualizado) {
      setNotaAAnular(null);
      setNotaIdAnulando(null);
      actualizarComprobanteEnLista(actualizado);
    }
  };

  const handleAnularPago = async (idPago: number, motivo: string, evidenciasAnulacion?: File[]) => {
    if (!comprobanteHistorial) return;
    const isVenta = "id_planta_destino" in comprobanteHistorial;
    if (isVenta) {
      await anularPagoVenta(idPago, comprobanteHistorial.id, { motivo, evidencias_anulacion: evidenciasAnulacion });
      await cargarComprobantesVenta(false);
      const res = await ContabilidadVentaService.obtenerComprobante(comprobanteHistorial.id);
      if (res.success && res.data) setComprobanteHistorial(res.data);
    } else {
      await anularPagoCompra(idPago, comprobanteHistorial.id, { motivo, evidencias_anulacion: evidenciasAnulacion });
      const res = await ContabilidadCompraService.obtenerComprobante(comprobanteHistorial.id);
      if (res.success && res.data) {
        actualizarComprobanteEnLista(res.data);
        setComprobanteHistorial(res.data);
      }
    }
  };

  const handleRegistrarPago = async (payload: unknown) => {
    if (!comprobantePago) return null;
    const isVenta = "id_planta_destino" in comprobantePago;
    setSubmittingPago(true);
    try {
      if (isVenta) {
        const res = await ContabilidadVentaService.registrarPago(
          comprobantePago.id,
          payload as Parameters<typeof ContabilidadVentaService.registrarPago>[1],
        );
        if (!res.success) {
          notifyError(res.message || "Error al registrar pago.");
          return null;
        }
        notifySuccess("Pago registrado exitosamente.");

        const actualizado = await ContabilidadVentaService.obtenerComprobante(comprobantePago.id);
        await cargarComprobantesVenta(false);
        if (comprobanteHistorial) {
          const r2 = await ContabilidadVentaService.obtenerComprobante(comprobanteHistorial.id);
          if (r2.success && r2.data) setComprobanteHistorial(r2.data);
        }
        if (actualizado.success && actualizado.data) {
          setComprobantePago(actualizado.data);
          return actualizado.data;
        }
      } else {
        const res = await ContabilidadCompraService.registrarPago(
          comprobantePago.id,
          payload as Parameters<typeof ContabilidadCompraService.registrarPago>[1],
        );
        if (!res.success) return null;

        const actualizado = await ContabilidadCompraService.obtenerComprobante(comprobantePago.id);
        if (actualizado.success && actualizado.data) {
          actualizarComprobanteEnLista(actualizado.data);
          if (comprobanteHistorial?.id === actualizado.data.id) {
            setComprobanteHistorial(actualizado.data);
          }
          setComprobantePago(actualizado.data);
          void imprimirDocumentoCompra(actualizado.data, "oc");
          return actualizado.data;
        }
        if (comprobanteHistorial) {
          const r2 = await ContabilidadCompraService.obtenerComprobante(comprobanteHistorial.id);
          if (r2.success && r2.data) setComprobanteHistorial(r2.data);
        }
      }
      return null;
    } finally {
      setSubmittingPago(false);
    }
  };

  const handleAbrirRegistroPago = async () => {
    if (!comprobanteHistorial) return;
    const isVenta = "id_planta_destino" in comprobanteHistorial;
    if (isVenta) {
      const res = await ContabilidadVentaService.obtenerComprobante(comprobanteHistorial.id);
      if (res.success && res.data) {
        setComprobanteHistorial(res.data);
        setComprobantePago(res.data);
      }
    } else {
      const res = await ContabilidadCompraService.obtenerComprobante(comprobanteHistorial.id);
      if (res.success && res.data) {
        setComprobanteHistorial(res.data);
        setComprobantePago(res.data);
      }
    }
  };

  const handleVerHistorial = async (id: number, isVenta: boolean) => {
    if (isVenta) {
      const res = await ContabilidadVentaService.obtenerComprobante(id);
      if (res.success && res.data) setComprobanteHistorial(res.data);
    } else {
      const res = await ContabilidadCompraService.obtenerComprobante(id);
      if (res.success && res.data) setComprobanteHistorial(res.data);
    }
  };

  // --- FILTROS ACTIVOS & LIMPIEZA ---
  const hasActiveFiltersCompra = useMemo(() => {
    return (
      idProveedorFiltro !== null ||
      estadoFiltroCompra !== "Todos" ||
      fechaInicioCompra !== defaultFechaInicio() ||
      fechaFinCompra !== defaultFechaFin()
    );
  }, [idProveedorFiltro, estadoFiltroCompra, fechaInicioCompra, fechaFinCompra]);

  const clearFiltersCompra = () => {
    setIdProveedorFiltro(null);
    setEstadoFiltroCompra("Todos");
    setFechaInicioCompra(defaultFechaInicio());
    setFechaFinCompra(defaultFechaFin());
  };

  const hasActiveFiltersVenta = useMemo(() => {
    return (
      idPlantaFiltro !== null ||
      estadoFiltroVenta !== "Todos" ||
      fechaInicioVenta !== defaultFechaInicio() ||
      fechaFinVenta !== defaultFechaFin()
    );
  }, [idPlantaFiltro, estadoFiltroVenta, fechaInicioVenta, fechaFinVenta]);

  const clearFiltersVenta = () => {
    setIdPlantaFiltro(null);
    setEstadoFiltroVenta("Todos");
    setFechaInicioVenta(defaultFechaInicio());
    setFechaFinVenta(defaultFechaFin());
  };

  return (
    <Stack gap="md" className="animate-fadeIn">
      {/* Barra de Filtros y Acciones */}
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <Group align="flex-end" gap="md" wrap="wrap">
          {/* Switch Compra / Venta posicionado antes de Fecha Inicio */}
          <Box>
            <Text size="xs" fw={500} className="text-zinc-400 mb-1 ml-1">
              Módulo Contable
            </Text>
            <SegmentedControl
              value={tipoContabilidad}
              onChange={handleCambioTipo}
              data={[
                { label: "Compra", value: "compra" },
                { label: "Venta", value: "venta" },
              ]}
              size="xs"
              radius="lg"
              color="indigo"
              classNames={{
                root: "bg-zinc-900/60 border border-zinc-800 p-0.5 h-9.5 flex items-center",
                label: "font-semibold text-xs py-1 px-3",
              }}
            />
          </Box>

          {/* Rango de Fechas según módulo activo */}
          {tipoContabilidad === "compra" ? (
            <DateRangeFilter
              fechaInicio={fechaInicioCompra}
              fechaFin={fechaFinCompra}
              onFechaInicioChange={setFechaInicioCompra}
              onFechaFinChange={setFechaFinCompra}
            />
          ) : (
            <DateRangeFilter
              fechaInicio={fechaInicioVenta}
              fechaFin={fechaFinVenta}
              onFechaInicioChange={setFechaInicioVenta}
              onFechaFinChange={setFechaFinVenta}
            />
          )}

          {/* Selector de Entidad (Proveedor vs Planta) */}
          {tipoContabilidad === "compra" ? (
            <Select
              label="Proveedor"
              placeholder={loadingProveedores ? "Cargando..." : "Todos los proveedores"}
              data={proveedores.map((p) => ({
                value: String(p.id_proveedor),
                label: p.razon_social,
              }))}
              value={idProveedorFiltro ? String(idProveedorFiltro) : null}
              onChange={(v) => setIdProveedorFiltro(v ? Number(v) : null)}
              disabled={loadingProveedores}
              rightSection={loadingProveedores ? <Loader size={16} /> : undefined}
              clearable
              searchable
              size="xs"
              radius="lg"
              classNames={fieldClasses}
              comboboxProps={{ withinPortal: true }}
              w={220}
            />
          ) : (
            <Select
              label="Planta Destino"
              placeholder={loadingPlantas ? "Cargando..." : "Todas las plantas"}
              data={plantas.map((p) => ({
                value: String(p.id),
                label: p.razon_social,
              }))}
              value={idPlantaFiltro ? String(idPlantaFiltro) : null}
              onChange={(v) => setIdPlantaFiltro(v ? Number(v) : null)}
              disabled={loadingPlantas}
              rightSection={loadingPlantas ? <Loader size={16} /> : undefined}
              clearable
              searchable
              size="xs"
              radius="lg"
              classNames={fieldClasses}
              comboboxProps={{ withinPortal: true }}
              w={220}
            />
          )}

          {/* Selector de Estado */}
          {tipoContabilidad === "compra" ? (
            <Select
              label="Estado"
              placeholder="Todos"
              data={ESTADOS_FILTRO_COMPRA}
              value={estadoFiltroCompra}
              onChange={(v) => setEstadoFiltroCompra(v || "Todos")}
              size="xs"
              radius="lg"
              classNames={fieldClasses}
              comboboxProps={{ withinPortal: true }}
              w={150}
            />
          ) : (
            <Select
              label="Estado"
              placeholder="Todos"
              data={ESTADOS_FILTRO_VENTA}
              value={estadoFiltroVenta}
              onChange={(v) => setEstadoFiltroVenta(v || "Todos")}
              size="xs"
              radius="lg"
              classNames={fieldClasses}
              comboboxProps={{ withinPortal: true }}
              w={150}
            />
          )}
        </Group>

        {/* Acciones principales */}
        <Group gap="xs">
          {tipoContabilidad === "compra" ? (
            <>
              {hasActiveFiltersCompra && (
                <LimpiarFiltrosButton onClick={clearFiltersCompra} />
              )}
              <RefreshButton
                onClick={() => void cargarComprobantesCompra(false)}
                loading={loadingCompra}
                label="Recargar comprobantes"
              />
              <Button
                variant="light"
                color="teal"
                radius="lg"
                size="xs"
                leftSection={<IconFileSpreadsheet size={16} />}
                loading={exportandoExcelCompra}
                disabled={exportandoExcelCompra || loadingCompra || comprobantesCompra.length === 0}
                onClick={() => void handleDescargarExcelCompra()}
              >
                Descargar Excel
              </Button>
              <Button
                color="indigo"
                radius="lg"
                size="sm"
                leftSection={<IconPlus size={18} />}
                onClick={() => setModalRegistroCompraOpened(true)}
              >
                Nuevo Comprobante
              </Button>
            </>
          ) : (
            <>
              {hasActiveFiltersVenta && (
                <LimpiarFiltrosButton onClick={clearFiltersVenta} />
              )}
              <RefreshButton
                onClick={() => void cargarComprobantesVenta(false)}
                loading={loadingVenta}
                label="Recargar comprobantes de venta"
              />
              <Button
                color="indigo"
                radius="lg"
                size="sm"
                leftSection={<IconPlus size={18} />}
                onClick={() => setModalRegistroVentaOpened(true)}
              >
                Nuevo Comprobante
              </Button>
            </>
          )}
        </Group>
      </Group>

      {/* Grid de Contenido Principal Reutilizando ComprobanteCard */}
      {tipoContabilidad === "compra" ? (
        loadingCompra ? (
          <Group justify="center" py="xl">
            <Loader size="md" />
          </Group>
        ) : comprobantesCompra.length === 0 ? (
          <div className="bg-zinc-900/40 border border-dashed border-zinc-800 rounded-lg p-12 text-center">
            <IconReceipt size={48} className="text-zinc-700 mx-auto mb-2" />
            <Text fz="sm" c="dimmed">
              No se encontraron comprobantes de compra con los filtros aplicados.
            </Text>
          </div>
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {comprobantesCompra.map((c) => (
              <ComprobanteCard
                key={c.id}
                comprobante={c}
                anulando={anulandoIdCompra === c.id}
                aprobandoTipo={aprobandoId[c.id] ?? null}
                onAprobar={(tipo) => void handleAprobarCompraInline(c.id, tipo)}
                onEditar={() => setComprobanteAEditar(c)}
                onVerHistorialCambios={() => setComprobanteCambiosLog(c)}
                onAnular={() => setComprobanteAAnular(c)}
                onVerPagos={() => void handleVerHistorial(c.id, false)}
                onVerEvidencias={() => {
                  setComprobanteEvidencias(c);
                }}
                onEmitirNota={(tipo) => handleAbrirNota(c, tipo)}
                onAnularNota={(idNota) => {
                  const nota = (c.notas ?? []).find((n) => n.id === idNota) ?? null;
                  setNotaIdAnulando(idNota);
                  setNotaAAnular(nota);
                }}
                onVerDocumentosNota={(docs) => {
                  setTituloEvidencias("Documentos de la Nota");
                  setSelectedEvidencias(docs);
                  setEvidenceModalOpen(true);
                }}
                anulandoNotaId={notaIdAnulando}
              />
            ))}
          </SimpleGrid>
        )
      ) : (
        loadingVenta ? (
          <Group justify="center" py="xl">
            <Loader size="md" />
          </Group>
        ) : comprobantesVenta.length === 0 ? (
          <div className="bg-zinc-900/40 border border-dashed border-zinc-800 rounded-lg p-12 text-center">
            <IconReceipt size={48} className="text-zinc-700 mx-auto mb-2" />
            <Text fz="sm" c="dimmed">
              No se encontraron comprobantes de venta con los filtros aplicados.
            </Text>
          </div>
        ) : (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {comprobantesVenta.map((c) => (
              <ComprobanteCard
                key={c.id}
                comprobante={c}
                anulando={anulandoIdVenta === c.id}
                marcandoPagado={marcandoPagadoIdVenta === c.id}
                onMarcarPagado={() => setComprobanteVentaAMarcarPagado(c)}
                onAnular={() => setComprobanteAAnular(c)}
                onVerPagos={() => void handleVerHistorial(c.id, true)}
                onVerEvidencias={() => {
                  setSelectedEvidencias(c.evidencias ?? []);
                  setEvidenceModalOpen(true);
                }}
              />
            ))}
          </SimpleGrid>
        )
      )}

      {/* --- MODAL REGISTRO COMPROBANTE COMPRA (EXISTENTE) --- */}
      <ModalRegistroComprobante
        opened={modalRegistroCompraOpened}
        onClose={() => setModalRegistroCompraOpened(false)}
        proveedores={proveedores}
        loadingProveedores={loadingProveedores}
        submitting={submittingCompra}
        onSubmit={crearComprobanteCompra}
      />

      {/* --- ÚNICO COMPONENTE NUEVO: REGISTRO COMPROBANTE VENTA --- */}
      <ModalRegistroComprobanteVenta
        opened={modalRegistroVentaOpened}
        onClose={() => setModalRegistroVentaOpened(false)}
        plantas={plantas}
        loadingPlantas={loadingPlantas}
        submitting={submittingVenta}
        onSubmit={crearComprobanteVenta}
      />

      {/* --- MODAL REUTILIZADO: HISTORIAL DE PAGOS (COMPRA Y VENTA) --- */}
      <ModalHistorialPagos
        opened={comprobanteHistorial !== null}
        onClose={() => setComprobanteHistorial(null)}
        comprobante={comprobanteHistorial}
        onAnularPago={handleAnularPago}
        onRegistrarPago={handleAbrirRegistroPago}
      />

      {/* --- MODAL REUTILIZADO: REGISTRAR PAGO (COMPRA Y VENTA) --- */}
      {comprobantePago && (
        <ModalRegistroPago
          opened={comprobantePago !== null}
          onClose={() => setComprobantePago(null)}
          comprobante={comprobantePago}
          submitting={submittingPago}
          onSubmit={handleRegistrarPago}
        />
      )}

      {/* --- MODAL: CONFIRMAR MARCAR PAGADO (VENTA) --- */}
      <ModalEstandar
        opened={comprobanteVentaAMarcarPagado !== null}
        close={() => setComprobanteVentaAMarcarPagado(null)}
        title={`Marcar como Pagado — ${comprobanteVentaAMarcarPagado?.codigo_completo ?? ""}`}
        size="md"
        validateClose
      >
        {comprobanteVentaAMarcarPagado && (
          <Stack gap="md">
            <Text fz="xs" c="zinc.3">
              ¿Confirma que desea marcar el comprobante de venta{" "}
              <Text span fw={700} c="cyan.4" className="font-mono">
                {comprobanteVentaAMarcarPagado.codigo_completo}
              </Text>{" "}
              como <Text span fw={700} c="teal.4">Pagado</Text>, aunque el total pagado difiera del monto neto o de la detracción?
            </Text>
            <Stack gap={4} className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3">
              <Group justify="space-between">
                <Text fz="xs" c="dimmed">Avance Neto:</Text>
                <Text fz="xs" fw={700} c="white" className="font-mono">
                  $ {comprobanteVentaAMarcarPagado.avance_pago_neto.toFixed(2)} / $ {comprobanteVentaAMarcarPagado.monto_neto.toFixed(2)}
                </Text>
              </Group>
              <Group justify="space-between">
                <Text fz="xs" c="dimmed">Avance Detracción:</Text>
                <Text fz="xs" fw={700} c="white" className="font-mono">
                  S/ {comprobanteVentaAMarcarPagado.avance_pago_detraccion.toFixed(2)} / S/ {comprobanteVentaAMarcarPagado.monto_detraccion_soles.toFixed(2)}
                </Text>
              </Group>
            </Stack>
            <Group justify="flex-end" gap="sm">
              <Button
                variant="default"
                size="xs"
                radius="lg"
                onClick={() => setComprobanteVentaAMarcarPagado(null)}
                disabled={marcandoPagadoIdVenta !== null}
              >
                Cancelar
              </Button>
              <Button
                color="teal"
                size="xs"
                radius="lg"
                loading={marcandoPagadoIdVenta === comprobanteVentaAMarcarPagado.id}
                disabled={marcandoPagadoIdVenta !== null}
                onClick={async () => {
                  const ok = await marcarPagadoVenta(comprobanteVentaAMarcarPagado.id);
                  if (ok) setComprobanteVentaAMarcarPagado(null);
                }}
              >
                Marcar Pagado
              </Button>
            </Group>
          </Stack>
        )}
      </ModalEstandar>

      {/* --- MODAL REUTILIZADO: ANULAR COMPROBANTE (COMPRA Y VENTA) --- */}
      <ModalAnularComprobante
        opened={comprobanteAAnular !== null}
        onClose={() => setComprobanteAAnular(null)}
        comprobante={comprobanteAAnular}
        onConfirm={handleConfirmarAnular}
        loading={anulandoIdCompra !== null || anulandoIdVenta !== null}
      />

      {/* --- MODAL: EMITIR NOTA DE CRÉDITO / DÉBITO (COMPRA) --- */}
      <ModalRegistroNotaComprobante
        opened={comprobanteNota !== null}
        close={() => setComprobanteNota(null)}
        comprobante={comprobanteNota}
        tipo={tipoNota}
        loading={comprobanteNota ? (registrandoPorId[comprobanteNota.id] ?? false) : false}
        onSubmit={handleRegistrarNota}
      />

      {/* --- MODAL: ANULAR NOTA DE CRÉDITO / DÉBITO (COMPRA) --- */}
      <ModalAnularNotaComprobante
        opened={notaAAnular !== null}
        onClose={() => {
          setNotaAAnular(null);
          setNotaIdAnulando(null);
        }}
        nota={notaAAnular}
        onConfirm={handleConfirmarAnularNota}
        loading={notaIdAnulando !== null && (anulandoPorId[notaIdAnulando] ?? false)}
      />

      {/* --- MODAL: EDITAR COMPROBANTE DE COMPRA --- */}
      <ModalEditarComprobanteCompra
        opened={comprobanteAEditar !== null}
        onClose={() => setComprobanteAEditar(null)}
        comprobante={comprobanteAEditar}
        loading={editandoIdCompra !== null}
        onSubmit={editarComprobanteCompra}
      />

      {/* --- MODAL: HISTORIAL DE CAMBIOS (COMPRA) --- */}
      <ModalEstandar
        opened={comprobanteCambiosLog !== null}
        close={() => setComprobanteCambiosLog(null)}
        title={`Historial de Cambios — ${comprobanteCambiosLog?.codigo_completo ?? ""}`}
        size="lg"
      >
        <CambiosLogViewer
          cambios={comprobanteCambiosLog?.cambios_log}
          camposLegiblesCustom={{
            serie: "Serie",
            numero: "Número",
            fecha_emision: "Fecha de emisión",
            tipo_cambio_venta: "Tipo de cambio venta",
            monto_detraccion_soles: "Detracción (S/)",
            monto_detraccion_soles_final: "Detracción final (S/)",
            estado: "Estado",
          }}
        />
      </ModalEstandar>

      {/* --- MODAL GESTOR DE EVIDENCIAS (COMPRA) --- */}
      <ModalGestionarEvidencias
        opened={comprobanteEvidencias !== null}
        comprobante={comprobanteEvidencias}
        onClose={() => setComprobanteEvidencias(null)}
        onGuardado={actualizarComprobanteEnLista}
      />

      {/* Modal Evidencias Compartido (solo lectura: venta y documentos de notas) */}
      <ModalEstandar
        opened={evidenceModalOpen}
        close={() => {
          setEvidenceModalOpen(false);
          setSelectedEvidencias(null);
        }}
        title={tituloEvidencias}
        size="md"
      >
        <div className="flex flex-col gap-3">
          {selectedEvidencias?.map((e, idx) => (
            <ArchivoCard key={idx} archivo={e} />
          ))}
        </div>
      </ModalEstandar>
    </Stack>
  );
}
