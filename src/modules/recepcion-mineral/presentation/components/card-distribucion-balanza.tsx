import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Paper,
  Text,
  Group,
  Button,
  Textarea,
  ActionIcon,
  Badge,
  Tooltip,
  Stack,
  Alert,
  Grid,
  Select,
  Loader,
  LoadingOverlay,
  Stepper,
  NumberInput,
} from "@mantine/core";
import {
  IconScale,
  IconCheck,
  IconPlus,
  IconPrinter,
  IconNote,
  IconTruck,
  IconEdit,
  IconDroplet,
  IconSun,
} from "@tabler/icons-react";
import { RecepcionMineralService } from "../../service/recepcion-mineral.service";
import type {
  RecepcionMineralResponse,
  RES_DespachoDisponible,
  RES_DistribucionDetalleBalanza,
} from "../../service/recepcion-mineral.responses";
import type {
  DTO_ActualizarTipoIngreso,
  DTO_AsignacionLoteCambioTipo,
} from "../../service/recepcion-mineral.requests";
import { ModalCambiarTipoIngreso } from "./modal-cambiar-tipo-ingreso";
import type { RES_EmpresaTransporte } from "../../../../service/responses/empresa-transporte";
import type { RES_TipoVehiculo } from "../../../../service/responses/tipo-vehiculo";
import type { RES_Vehiculo } from "../../../../service/responses/vehiculo";
import type { RES_Conductor } from "../../../../service/responses/conductor";
import { useTicketBalanza } from "../../hooks/useTicketBalanza";
import { useNotify } from "../../../../hooks/useNotify";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { mostrarConfirmacion } from "../../../../presentation/utils/modal-confirmacion";
import { CampoPesoBalanza } from "../../../../presentation/utils/campo-peso-balanza";

interface CardDistribucionBalanzaProps {
  ru: RecepcionMineralResponse;
  empresas: RES_EmpresaTransporte[];
  tiposVehiculo: RES_TipoVehiculo[];
  vehiculos: RES_Vehiculo[];
  conductores: RES_Conductor[];
  validarCampo: (id: number, field: string, value: unknown) => Promise<void>;
  onDetalleUpdated: (
    detalleActualizado: RES_DistribucionDetalleBalanza,
  ) => void;
  actualizarTipoIngreso: (
    id: number,
    tipoIngreso: DTO_ActualizarTipoIngreso["tipo_ingreso"],
    idDespacho?: number | null,
    asignacionesLotes?: DTO_AsignacionLoteCambioTipo[],
  ) => Promise<boolean>;
  cerrarProceso: (recepcionId: number) => Promise<void>;
  closingProcesoId: number | null;
}

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-xs",
  label: "text-zinc-300 mb-1 font-semibold text-xs ml-0.5",
};

const formatPlacaInput = (val: string): string => {
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
};

const formatPeso = (n: unknown): string => {
  const num = Number(n);
  if (!Number.isFinite(num)) return "0";
  const rounded = Math.round(num * 1000) / 1000;
  return rounded.toFixed(3).replace(/\.?0+$/, "") || "0";
};

const DataRow = ({ label, value }: { label: string; value: string }) => (
  <Group gap={6} wrap="nowrap" align="baseline">
    <Text
      size="10px"
      c="dimmed"
      className="uppercase font-semibold shrink-0 min-w-20"
    >
      {label}
    </Text>
    <Text size="11px" fw={600} c="zinc.100" className="truncate">
      {value}
    </Text>
  </Group>
);

export const CardDistribucionBalanza = ({
  ru,
  empresas,
  tiposVehiculo,
  vehiculos,
  conductores,
  validarCampo,
  onDetalleUpdated,
  actualizarTipoIngreso,
  cerrarProceso,
  closingProcesoId,
}: CardDistribucionBalanzaProps) => {
  const { notifyError, notifySuccess } = useNotify();
  const { printTicketBalanzaByDistribucionDetalle, loadingTicket } =
    useTicketBalanza();

  const [selectedPlaca, setSelectedPlaca] = useState<string>(
    formatPlacaInput(ru.vehiculo_placa || ""),
  );
  const [idEmp, setIdEmp] = useState<string>(
    ru.id_empresa_transporte ? String(ru.id_empresa_transporte) : "",
  );
  const [idTip, setIdTip] = useState<string>(
    ru.id_tipo_vehiculo ? String(ru.id_tipo_vehiculo) : "",
  );
  const [idVehiculoCarreta, setIdVehiculoCarreta] = useState<string | null>(
    ru.id_vehiculo_carreta ? String(ru.id_vehiculo_carreta) : null,
  );
  const [idCond, setIdCond] = useState<string>(
    ru.id_conductor ? String(ru.id_conductor) : "",
  );

  useEffect(() => {
    setSelectedPlaca(formatPlacaInput(ru.vehiculo_placa || ""));
    setIdEmp(ru.id_empresa_transporte ? String(ru.id_empresa_transporte) : "");
    setIdTip(ru.id_tipo_vehiculo ? String(ru.id_tipo_vehiculo) : "");
    setIdVehiculoCarreta(
      ru.id_vehiculo_carreta ? String(ru.id_vehiculo_carreta) : null,
    );
    setIdCond(ru.id_conductor ? String(ru.id_conductor) : "");
  }, [
    ru.vehiculo_placa,
    ru.id_empresa_transporte,
    ru.id_tipo_vehiculo,
    ru.id_vehiculo_carreta,
    ru.id_conductor,
  ]);

  const vehiculosTractor = useMemo(
    () =>
      vehiculos.filter(
        (v): v is RES_Vehiculo & { placa: string } =>
          (!v.es_carreta || Number(v.es_carreta) === 0) &&
          typeof v.placa === "string" &&
          v.placa.length > 0,
      ),
    [vehiculos],
  );

  const vehiculosCarreta = useMemo(
    () =>
      vehiculos.filter(
        (v): v is RES_Vehiculo & { id_vehiculo: number; placa: string } =>
          Number(v.es_carreta) === 1 &&
          typeof v.id_vehiculo === "number" &&
          typeof v.placa === "string" &&
          v.placa.length > 0,
      ),
    [vehiculos],
  );

  const handleSaveField = async (field: string, value: unknown) => {
    try {
      await validarCampo(ru.id, field, value);
    } catch (e) {
      console.error(e);
      notifyError("No se pudo guardar el cambio.");
    }
  };

  const detalles = ru.distribucion_detalles ?? [];
  const todosPesados =
    detalles.length > 0 &&
    detalles.every(
      (d) =>
        d.peso_neto !== null &&
        d.peso_neto > 0 &&
        Boolean(d.peso_tara_confirmado) &&
        Boolean(d.peso_bruto_confirmado),
    );

  // Despachos disponibles para seleccionar despacho o listar sus cargas.
  const [despachos, setDespachos] = useState<RES_DespachoDisponible[]>([]);
  const [loadingDespachos, setLoadingDespachos] = useState(false);

  const cargarDespachos = useCallback(async () => {
    setLoadingDespachos(true);
    try {
      const data = await RecepcionMineralService.get_despachos_disponibles();
      setDespachos(data);
    } catch (e) {
      console.error("Error al cargar despachos disponibles", e);
    } finally {
      setLoadingDespachos(false);
    }
  }, []);

  useEffect(() => {
    void cargarDespachos();
  }, [cargarDespachos, ru.id_despacho]);

  const despachoActual = useMemo(
    () => despachos.find((d) => d.id === ru.id_despacho) ?? null,
    [despachos, ru.id_despacho],
  );

  // Cambiar tipo de ingreso / despacho.
  const [modalCambiarTipoOpen, setModalCambiarTipoOpen] = useState(false);

  // Modal Agregar Carga (Paso 1: Pesar Tara -> Paso 2: Seleccionar Carga).
  const [modalAgregarCargaOpen, setModalAgregarCargaOpen] = useState(false);
  const [cargaTara, setCargaTara] = useState("");
  const [cargaDespachoDetalleId, setCargaDespachoDetalleId] = useState<
    string | null
  >(null);
  const [cargaPesoAprox, setCargaPesoAprox] = useState<string | number>("");
  const [cargaObservaciones, setCargaObservaciones] = useState("");
  const [agregandoCarga, setAgregandoCarga] = useState(false);

  // Modal Pesar Tara / Bruto sobre una carga existente.
  const [modalTaraDetalle, setModalTaraDetalle] =
    useState<RES_DistribucionDetalleBalanza | null>(null);
  const [taraValor, setTaraValor] = useState("");
  const [taraObs, setTaraObs] = useState("");
  const [savingTara, setSavingTara] = useState(false);

  const [modalBrutoDetalle, setModalBrutoDetalle] =
    useState<RES_DistribucionDetalleBalanza | null>(null);
  const [brutoValor, setBrutoValor] = useState("");
  const [brutoObs, setBrutoObs] = useState("");
  const [savingBruto, setSavingBruto] = useState(false);

  // Paso global del carro en la guía visual.
  const pasoActivo = useMemo(() => {
    if (detalles.length === 0) return 0;
    const algunaSinTara = detalles.some((d) => !d.peso_tara_confirmado);
    if (algunaSinTara) return 1;
    const algunaSinBruto = detalles.some((d) => !d.peso_bruto_confirmado);
    if (algunaSinBruto) return 2;
    return 4;
  }, [detalles]);

  const abrirModalAgregarCarga = () => {
    setCargaTara("");
    setCargaDespachoDetalleId(null);
    setCargaPesoAprox("");
    setCargaObservaciones("");
    setModalAgregarCargaOpen(true);
    void cargarDespachos();
  };

  const handleAgregarCarga = async () => {
    if (!cargaDespachoDetalleId) {
      notifyError("Seleccione una carga del despacho.");
      return;
    }
    const taraNum = cargaTara.trim() !== "" ? Number(cargaTara) : null;
    if (taraNum !== null && (!Number.isFinite(taraNum) || taraNum <= 0)) {
      notifyError("El peso tara debe ser un número mayor a cero.");
      return;
    }
    const aproxNum =
      cargaPesoAprox !== "" && Number(cargaPesoAprox) > 0
        ? Number(cargaPesoAprox)
        : null;

    setAgregandoCarga(true);
    try {
      const creado = await RecepcionMineralService.agregar_carga_despacho(
        ru.id,
        {
          id_despacho_detalle: Number(cargaDespachoDetalleId),
          peso_tomado: aproxNum,
          peso_tara: taraNum,
          observaciones: cargaObservaciones.trim() || null,
        },
      );
      onDetalleUpdated(creado);
      notifySuccess(
        taraNum !== null
          ? "Carga agregada con tara confirmada."
          : "Carga agregada correctamente.",
      );
      setModalAgregarCargaOpen(false);
      void cargarDespachos();
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "No se pudo agregar la carga.";
      notifyError(msg);
    } finally {
      setAgregandoCarga(false);
    }
  };

  const handleConfirmarTara = async () => {
    if (!modalTaraDetalle) return;
    const num = Number(taraValor);
    if (!Number.isFinite(num) || num <= 0) {
      notifyError("Ingrese un peso tara válido mayor a cero.");
      return;
    }
    setSavingTara(true);
    try {
      const actualizado =
        await RecepcionMineralService.registrar_peso_tara_despacho(
          modalTaraDetalle.id,
          {
            peso_tara: num,
            observaciones: taraObs.trim() || null,
          },
        );
      onDetalleUpdated(actualizado);
      notifySuccess("Peso tara confirmado correctamente.");
      setModalTaraDetalle(null);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "No se pudo confirmar la tara.";
      notifyError(msg);
    } finally {
      setSavingTara(false);
    }
  };

  const handleConfirmarBruto = async () => {
    if (!modalBrutoDetalle) return;
    const num = Number(brutoValor);
    if (!Number.isFinite(num) || num <= 0) {
      notifyError("Ingrese un peso bruto válido mayor a cero.");
      return;
    }
    const tara = Number(modalBrutoDetalle.peso_tara ?? 0);
    if (num <= tara) {
      notifyError("El peso bruto debe ser mayor que el peso tara.");
      return;
    }
    setSavingBruto(true);
    try {
      const actualizado =
        await RecepcionMineralService.registrar_peso_bruto_despacho(
          modalBrutoDetalle.id,
          {
            peso_bruto: num,
            observaciones: brutoObs.trim() || null,
          },
        );
      onDetalleUpdated(actualizado);
      notifySuccess("Peso bruto confirmado y neto calculado correctamente.");
      setModalBrutoDetalle(null);
      void cargarDespachos();
      if (actualizado.id_ticket_balanza) {
        printTicketBalanzaByDistribucionDetalle(actualizado.id);
      }
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "No se pudo confirmar el peso bruto.";
      notifyError(msg);
    } finally {
      setSavingBruto(false);
    }
  };

  const despachoCorrelativo =
    ru.despacho_correlativo ??
    despachoActual?.correlativo ??
    detalles[0]?.despacho_correlativo ??
    null;

  const clienteNombre =
    ru.despacho_cliente_nombre ?? despachoActual?.cliente_razon_social ?? null;

  const destinoDireccion =
    ru.despacho_destino_direccion ??
    despachoActual?.punto_destino_direccion ??
    null;

  const opcionesCargas = (despachoActual?.detalles ?? []).map((det) => {
    const labelItem =
      det.lote_correlativo ??
      det.blending_correlativo ??
      det.codigo_preliminar ??
      `Ítem #${det.id}`;
    return {
      value: String(det.id),
      label: `${det.tipo_item} ${labelItem} · Aprox: ${formatPeso(det.peso_aproximado)} Kg · Cargado: ${formatPeso(det.peso_cargado)} Kg`,
    };
  });

  const netoPreview =
    modalBrutoDetalle &&
    Number(brutoValor) > Number(modalBrutoDetalle.peso_tara ?? 0)
      ? Number(brutoValor) - Number(modalBrutoDetalle.peso_tara ?? 0)
      : 0;

  return (
    <Paper
      radius="lg"
      p="sm"
      pos="relative"
      className="bg-zinc-950/40 border border-zinc-800/80 shadow-lg flex flex-col gap-3"
    >
      <LoadingOverlay
        visible={closingProcesoId === ru.id}
        zIndex={20}
        overlayProps={{ radius: "lg", blur: 2 }}
        loaderProps={{ color: "indigo", type: "dots" }}
      />
      <Grid columns={24} gutter="xs">
        {/* === Columna Izquierda: Datos de la unidad === */}
        <Grid.Col span={{ base: 24, md: 7 }}>
          <Paper
            radius="lg"
            p="xs"
            className="bg-zinc-900/30 border border-zinc-800/80 h-full flex flex-col gap-2"
          >
            <Group justify="space-between" align="center" className="px-1">
              <Group gap={6} align="center">
                <div className="w-2 h-2 rounded-full animate-pulse bg-yellow-400 shadow-[0_0_6px_#facc15]" />
                <IconTruck size={14} className="text-yellow-400" />
                <Text size="12px" fw={700} className="text-white font-mono">
                  {formatPlacaInput(ru.vehiculo_placa || "")}
                </Text>
              </Group>
              <Tooltip label="Cambiar tipo de ingreso o despacho" withArrow>
                <ActionIcon
                  variant="subtle"
                  color="indigo"
                  size="md"
                  radius="lg"
                  onClick={() => {
                    setModalCambiarTipoOpen(true);
                  }}
                >
                  <IconEdit size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>

            <Stack gap={4} className="px-1">
              <DataRow
                label="Despacho"
                value={despachoCorrelativo || "Sin asignar"}
              />
              <DataRow label="Cliente" value={clienteNombre || "—"} />
              <DataRow label="Destino" value={destinoDireccion || "—"} />
              <DataRow label="Ingreso" value={ru.fecha_hora_ingreso || "—"} />
            </Stack>

            <Grid gutter="xs" className="px-1">
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Vehículo"
                  placeholder={
                    vehiculosTractor.length === 0
                      ? "Cargando..."
                      : "Seleccione placa"
                  }
                  searchable
                  size="xs"
                  radius="lg"
                  data={vehiculosTractor.map((v) => ({
                    value: v.placa,
                    label: v.placa,
                  }))}
                  value={selectedPlaca || null}
                  onChange={(val) => {
                    const placa = val || "";
                    setSelectedPlaca(placa);
                    if (placa) void handleSaveField("placa", placa);
                  }}
                  nothingFoundMessage="Sin vehículos registrados"
                  classNames={fieldClasses}
                  comboboxProps={{ withinPortal: true }}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Empresa Transp."
                  placeholder={
                    empresas.length === 0 ? "Cargando..." : "Seleccione"
                  }
                  searchable
                  size="xs"
                  radius="lg"
                  data={empresas
                    .filter(
                      (e) =>
                        typeof e.id_empresa_transporte === "number" &&
                        e.razon_social,
                    )
                    .map((e) => ({
                      value: String(e.id_empresa_transporte),
                      label: e.razon_social,
                    }))}
                  value={idEmp || null}
                  onChange={(val) => {
                    setIdEmp(val || "");
                    if (val)
                      void handleSaveField("empresa_transporte", Number(val));
                  }}
                  classNames={fieldClasses}
                  comboboxProps={{ withinPortal: true }}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Tipo Vehículo"
                  placeholder={
                    tiposVehiculo.length === 0 ? "Cargando..." : "Seleccione"
                  }
                  searchable
                  size="xs"
                  radius="lg"
                  data={tiposVehiculo
                    .filter(
                      (
                        t,
                      ): t is RES_TipoVehiculo & { id_tipo_vehiculo: number } =>
                        typeof t.id_tipo_vehiculo === "number",
                    )
                    .map((t) => ({
                      value: String(t.id_tipo_vehiculo),
                      label: t.nombre,
                    }))}
                  value={idTip || null}
                  onChange={(val) => {
                    setIdTip(val || "");
                    if (val) void handleSaveField("tipo_vehiculo", Number(val));
                  }}
                  classNames={fieldClasses}
                  comboboxProps={{ withinPortal: true }}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Vehículo Carreta"
                  placeholder={
                    vehiculosCarreta.length === 0 ? "Cargando..." : "Opcional"
                  }
                  searchable
                  clearable
                  size="xs"
                  radius="lg"
                  data={vehiculosCarreta.map((v) => ({
                    value: String(v.id_vehiculo),
                    label: v.placa,
                  }))}
                  value={idVehiculoCarreta}
                  onChange={(val) => {
                    setIdVehiculoCarreta(val);
                    void handleSaveField(
                      "id_vehiculo_carreta",
                      val ? Number(val) : null,
                    );
                  }}
                  nothingFoundMessage="Sin vehículos carreta registrados"
                  classNames={fieldClasses}
                  comboboxProps={{ withinPortal: true }}
                />
              </Grid.Col>

              <Grid.Col span={12}>
                <Select
                  label="Conductor"
                  placeholder={
                    conductores.length === 0 ? "Cargando..." : "Seleccione"
                  }
                  searchable
                  size="xs"
                  radius="lg"
                  data={conductores
                    .filter(
                      (c): c is RES_Conductor & { id_conductor: number } =>
                        typeof c.id_conductor === "number",
                    )
                    .map((c) => ({
                      value: String(c.id_conductor),
                      label: `${c.nombre_completo} (${c.dni})`,
                    }))}
                  value={idCond || null}
                  onChange={(val) => {
                    setIdCond(val || "");
                    if (val) void handleSaveField("conductor", Number(val));
                  }}
                  classNames={fieldClasses}
                  comboboxProps={{ withinPortal: true }}
                />
              </Grid.Col>
            </Grid>
          </Paper>
        </Grid.Col>

        {/* === Columna Derecha: Flujo paso a paso de Despacho === */}
        <Grid.Col span={{ base: 24, md: 17 }}>
          <Paper
            radius="lg"
            p="xs"
            className="bg-zinc-900/30 border border-zinc-800/80 h-full flex flex-col gap-3"
          >
            <Group justify="space-between" className="px-1" wrap="wrap" gap={6}>
              <Group gap={6} wrap="nowrap">
                <IconScale size={14} className="text-yellow-400" />
                <Text
                  size="xs"
                  fw={700}
                  className="text-yellow-300 uppercase tracking-wider"
                >
                  Despacho en Balanza ({detalles.length}{" "}
                  {detalles.length === 1 ? "carga" : "cargas"})
                </Text>
                {despachoCorrelativo && (
                  <Badge
                    size="xs"
                    variant="light"
                    color="indigo"
                    radius="sm"
                    className="font-mono"
                  >
                    {despachoCorrelativo}
                  </Badge>
                )}
              </Group>

              <Group gap={6} wrap="nowrap">
                <Button
                  type="button"
                  size="xs"
                  radius="lg"
                  leftSection={<IconPlus size={14} />}
                  disabled={!ru.id_despacho}
                  onClick={abrirModalAgregarCarga}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  Agregar Carga
                </Button>
                <Button
                  type="button"
                  size="xs"
                  radius="lg"
                  disabled={!todosPesados}
                  loading={closingProcesoId === ru.id}
                  onClick={() => {
                    const placa = formatPlacaInput(ru.vehiculo_placa || "");
                    mostrarConfirmacion({
                      title: "Finalizar pesaje",
                      message: `¿Confirmas que ya terminaste de pesar el vehículo ${placa || "seleccionado"} (${detalles.length} ${detalles.length === 1 ? "carga" : "cargas"})? Esta acción finalizará el proceso de pesaje.`,
                      confirmLabel: "Sí, finalizar",
                      cancelLabel: "Cancelar",
                      tipo: "peligro",
                      onConfirm: () =>
                        cerrarProceso(ru.id).catch((e: unknown) => {
                          const message =
                            e instanceof Error
                              ? e.message
                              : "Error al finalizar el proceso";
                          notifyError(message);
                        }),
                    });
                  }}
                  leftSection={<IconCheck size={14} />}
                  className={
                    todosPesados
                      ? "bg-green-600 hover:bg-green-700 text-white font-semibold"
                      : "bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-800"
                  }
                >
                  Finalizar
                </Button>
              </Group>
            </Group>

            {/* Paso a paso visual */}
            <div className="px-2 py-2 rounded-lg bg-zinc-950/40 border border-zinc-800/70">
              <Stepper
                active={pasoActivo}
                size="xs"
                color="indigo"
                allowNextStepsSelect={false}
              >
                <Stepper.Step
                  label="1. Pesar Tara"
                  description="Vehículo vacío"
                />
                <Stepper.Step
                  label="2. Seleccionar Carga"
                  description="Ítem del despacho"
                />
                <Stepper.Step
                  label="3. Pesar Bruto"
                  description="Vehículo cargado"
                />
                <Stepper.Step label="4. Neto" description="Calculado" />
              </Stepper>
            </div>

            {!ru.id_despacho && (
              <Alert color="yellow" radius="lg" title="Sin despacho vinculado">
                Asigne un despacho disponible usando el botón de edición en la
                ficha de la unidad para cargar lotes o blends.
              </Alert>
            )}

            {detalles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center gap-2 border border-dashed border-yellow-500/30 rounded-lg bg-yellow-500/5">
                <IconScale size={22} className="text-yellow-400" />
                <Text size="xs" c="yellow.3" fw={600}>
                  Aún no hay cargas registradas en esta unidad.
                </Text>
                <Text size="xs" c="dimmed">
                  Haz clic en &quot;Agregar Carga&quot; para pesar la tara del
                  vehículo vacío y elegir el lote o blend del despacho.
                </Text>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                {detalles.map((detalle) => {
                  const esBlending =
                    detalle.detalle_id_blending !== null &&
                    detalle.detalle_id_blending !== undefined;
                  const humedad = Number(
                    esBlending
                      ? (detalle.blending_ley_humedad ?? 0)
                      : (detalle.lote_ley_humedad ?? 0),
                  );
                  const taraOk =
                    Boolean(detalle.peso_tara_confirmado) &&
                    Number(detalle.peso_tara ?? 0) > 0;
                  const brutoOk =
                    Boolean(detalle.peso_bruto_confirmado) &&
                    Number(detalle.peso_bruto ?? 0) > 0;
                  const neto = Number(detalle.peso_neto ?? 0);
                  const pesoRef = Number(
                    detalle.despacho_detalle_peso_tomado ??
                      detalle.peso_tomado ??
                      0,
                  );
                  const pesoSeco =
                    (neto > 0 ? neto : pesoRef) * (1 - humedad / 100);

                  return (
                    <Paper key={detalle.id} radius="md" p="xs" withBorder>
                      <Group justify="space-between" gap="xs" wrap="nowrap">
                        <Group gap={4} wrap="nowrap">
                          <Badge
                            variant="light"
                            color={esBlending ? "violet" : "lime"}
                            size="md"
                            radius="md"
                          >
                            {detalle.lote_correlativo ??
                              detalle.blending_correlativo ??
                              detalle.codigo_preliminar ??
                              `Carga #${detalle.id}`}
                          </Badge>
                          <Badge
                            variant="outline"
                            color={esBlending ? "violet" : "indigo"}
                            size="xs"
                            radius="sm"
                          >
                            {esBlending ? "BLEND" : "LOTE"}
                          </Badge>
                          {brutoOk && detalle.id_ticket_balanza && (
                            <Tooltip label="Imprimir ticket" withArrow>
                              <ActionIcon
                                variant="subtle"
                                color="indigo"
                                radius="sm"
                                size="sm"
                                loading={loadingTicket}
                                onClick={() =>
                                  printTicketBalanzaByDistribucionDetalle(
                                    detalle.id,
                                  )
                                }
                              >
                                <IconPrinter size={16} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </Group>
                        <Group gap={4} wrap="nowrap">
                          <Badge
                            variant="light"
                            color="cyan"
                            size="xs"
                            radius="sm"
                            leftSection={<IconDroplet size={10} />}
                          >
                            {formatPeso(pesoRef)} Kg
                          </Badge>
                          {humedad > 0 && (
                            <Badge
                              variant="light"
                              color="orange"
                              size="xs"
                              radius="sm"
                              leftSection={<IconSun size={10} />}
                            >
                              {formatPeso(pesoSeco)} Kg seco
                            </Badge>
                          )}
                        </Group>
                      </Group>

                      <Stack gap="xs" mt="xs">
                        <Group gap={6}>
                          <Text size="11px" fw={700} tt="uppercase">
                            Tara:
                          </Text>
                          {taraOk ? (
                            <Group gap={4} wrap="nowrap">
                              <Badge
                                variant="gradient"
                                gradient={{
                                  from: "teal",
                                  to: "green",
                                  deg: 45,
                                }}
                                size="md"
                                radius="sm"
                                style={{ cursor: "pointer" }}
                                onClick={() => {
                                  setTaraValor(String(detalle.peso_tara ?? ""));
                                  setTaraObs(detalle.observaciones ?? "");
                                  setModalTaraDetalle(detalle);
                                }}
                              >
                                {formatPeso(detalle.peso_tara)} Kg
                              </Badge>
                              <Tooltip label="Editar tara" withArrow>
                                <ActionIcon
                                  variant="subtle"
                                  color="gray"
                                  size="sm"
                                  radius="sm"
                                  onClick={() => {
                                    setTaraValor(
                                      String(detalle.peso_tara ?? ""),
                                    );
                                    setTaraObs(detalle.observaciones ?? "");
                                    setModalTaraDetalle(detalle);
                                  }}
                                >
                                  <IconEdit size={13} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                          ) : (
                            <Button
                              size="compact-xs"
                              radius="sm"
                              color="yellow"
                              onClick={() => {
                                setTaraValor(
                                  Number(detalle.peso_tara ?? 0) > 0
                                    ? String(detalle.peso_tara)
                                    : "",
                                );
                                setTaraObs(detalle.observaciones ?? "");
                                setModalTaraDetalle(detalle);
                              }}
                            >
                              Pesar
                            </Button>
                          )}
                        </Group>

                        <Group gap={6}>
                          <Text size="11px" fw={700} tt="uppercase">
                            Bruto:
                          </Text>
                          {brutoOk ? (
                            <Group gap={4} wrap="nowrap">
                              <Badge
                                variant="gradient"
                                gradient={{
                                  from: "teal",
                                  to: "green",
                                  deg: 45,
                                }}
                                size="md"
                                radius="sm"
                                style={{ cursor: "pointer" }}
                                onClick={() => {
                                  setBrutoValor(
                                    String(detalle.peso_bruto ?? ""),
                                  );
                                  setBrutoObs(detalle.observaciones ?? "");
                                  setModalBrutoDetalle(detalle);
                                }}
                              >
                                {formatPeso(detalle.peso_bruto)} Kg
                              </Badge>
                              <Tooltip label="Editar bruto" withArrow>
                                <ActionIcon
                                  variant="subtle"
                                  color="gray"
                                  size="sm"
                                  radius="sm"
                                  onClick={() => {
                                    setBrutoValor(
                                      String(detalle.peso_bruto ?? ""),
                                    );
                                    setBrutoObs(detalle.observaciones ?? "");
                                    setModalBrutoDetalle(detalle);
                                  }}
                                >
                                  <IconEdit size={13} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                          ) : taraOk ? (
                            <Button
                              size="compact-xs"
                              radius="sm"
                              color="yellow"
                              onClick={() => {
                                setBrutoValor("");
                                setBrutoObs(detalle.observaciones ?? "");
                                setModalBrutoDetalle(detalle);
                              }}
                            >
                              Pesar
                            </Button>
                          ) : (
                            <Text size="xs" c="dimmed">
                              ---
                            </Text>
                          )}
                        </Group>

                        <Group gap={6}>
                          <Text size="11px" fw={700} tt="uppercase">
                            Neto:
                          </Text>
                          {neto > 0 ? (
                            <Badge
                              variant="outline"
                              color="green"
                              size="md"
                              radius="sm"
                            >
                              {formatPeso(neto)} Kg
                            </Badge>
                          ) : (
                            <Text size="xs" c="dimmed">
                              ---
                            </Text>
                          )}
                        </Group>
                      </Stack>

                      {detalle.observaciones && (
                        <Group gap={4} wrap="nowrap" mt="xs">
                          <IconNote size={12} />
                          <Text size="11px" c="dimmed" truncate>
                            {detalle.observaciones}
                          </Text>
                        </Group>
                      )}
                    </Paper>
                  );
                })}
              </div>
            )}
          </Paper>
        </Grid.Col>
      </Grid>

      {/* Modal: Agregar Carga (1. Pesar Tara -> 2. Seleccionar Carga del Despacho) */}
      <ModalEstandar
        opened={modalAgregarCargaOpen}
        close={() => setModalAgregarCargaOpen(false)}
        title={`Agregar Carga — ${despachoCorrelativo ?? formatPlacaInput(ru.vehiculo_placa || "")}`}
        size="md"
        validateClose
      >
        <Stack gap="md">
          <CampoPesoBalanza
            label="1. Peso Tara del vehículo vacío (Kg, opcional si lo pesa luego):"
            valor={cargaTara}
            onChange={setCargaTara}
            placeholder="Peso tara en Kilos"
          />

          <Select
            label="2. Carga del despacho:"
            placeholder={
              loadingDespachos
                ? "Cargando..."
                : opcionesCargas.length === 0
                  ? "No hay ítems en este despacho"
                  : "Seleccione lote o blend"
            }
            searchable
            required
            size="xs"
            radius="lg"
            disabled={loadingDespachos}
            rightSection={loadingDespachos ? <Loader size={16} /> : undefined}
            data={opcionesCargas}
            value={cargaDespachoDetalleId}
            onChange={(val) => {
              setCargaDespachoDetalleId(val);
              const det = (despachoActual?.detalles ?? []).find(
                (d) => String(d.id) === val,
              );
              if (det) {
                setCargaPesoAprox(
                  det.peso_pendiente > 0
                    ? det.peso_pendiente
                    : det.peso_aproximado,
                );
              }
            }}
            comboboxProps={{ withinPortal: true }}
            classNames={fieldClasses}
          />

          <NumberInput
            label="Peso aproximado a cargar (Kg, opcional):"
            placeholder="0.000"
            min={0}
            hideControls
            size="xs"
            radius="lg"
            value={cargaPesoAprox}
            onChange={setCargaPesoAprox}
            classNames={fieldClasses}
          />

          <Textarea
            label="Observaciones (opcional):"
            placeholder="Observaciones de la carga..."
            minRows={2}
            autosize
            size="xs"
            radius="lg"
            value={cargaObservaciones}
            onChange={(e) => setCargaObservaciones(e.currentTarget.value)}
            classNames={fieldClasses}
          />

          <Group justify="flex-end" gap="xs">
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              radius="lg"
              disabled={agregandoCarga}
              onClick={() => setModalAgregarCargaOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              size="xs"
              radius="lg"
              color="indigo"
              loading={agregandoCarga}
              disabled={!cargaDespachoDetalleId}
              onClick={() => void handleAgregarCarga()}
            >
              Agregar Carga
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      {/* Modal: Pesar / Editar Tara */}
      <ModalEstandar
        opened={modalTaraDetalle !== null}
        close={() => setModalTaraDetalle(null)}
        title={`1. Pesar Tara — ${modalTaraDetalle?.lote_correlativo ?? modalTaraDetalle?.blending_correlativo ?? ""}`}
        size="sm"
        validateClose
      >
        <Stack gap="md">
          <CampoPesoBalanza
            label="Peso Tara (Kg):"
            valor={taraValor}
            onChange={setTaraValor}
            placeholder="Ingrese peso tara en Kilos"
          />
          <Textarea
            label="Observaciones (opcional):"
            minRows={2}
            autosize
            size="xs"
            radius="lg"
            value={taraObs}
            onChange={(e) => setTaraObs(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <Group justify="flex-end" gap="xs">
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              radius="lg"
              disabled={savingTara}
              onClick={() => setModalTaraDetalle(null)}
            >
              Cancelar
            </Button>
            <Button
              size="xs"
              radius="lg"
              color="yellow"
              loading={savingTara}
              className="text-zinc-950 font-bold"
              onClick={() => void handleConfirmarTara()}
            >
              Confirmar Tara
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      {/* Modal: Pesar / Editar Bruto */}
      <ModalEstandar
        opened={modalBrutoDetalle !== null}
        close={() => setModalBrutoDetalle(null)}
        title={`3. Pesar Bruto — ${modalBrutoDetalle?.lote_correlativo ?? modalBrutoDetalle?.blending_correlativo ?? ""}`}
        size="sm"
        validateClose
      >
        <Stack gap="md">
          <Paper
            p="xs"
            radius="md"
            className="bg-zinc-900/50 border border-zinc-800"
          >
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Tara confirmada:
              </Text>
              <Text size="xs" fw={700} c="teal.3" className="font-mono">
                {formatPeso(modalBrutoDetalle?.peso_tara ?? 0)} Kg
              </Text>
            </Group>
          </Paper>
          <CampoPesoBalanza
            label="Peso Bruto (Kg):"
            valor={brutoValor}
            onChange={setBrutoValor}
            placeholder="Ingrese peso bruto en Kilos"
          />
          <Paper
            p="xs"
            radius="md"
            className="bg-green-950/25 border border-green-800/40"
          >
            <Group justify="space-between">
              <Text size="xs" fw={700} c="green.3">
                Peso Neto calculado:
              </Text>
              <Text size="sm" fw={900} c="green.3" className="font-mono">
                {formatPeso(netoPreview)} Kg
              </Text>
            </Group>
          </Paper>
          <Textarea
            label="Observaciones (opcional):"
            minRows={2}
            autosize
            size="xs"
            radius="lg"
            value={brutoObs}
            onChange={(e) => setBrutoObs(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <Group justify="flex-end" gap="xs">
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              radius="lg"
              disabled={savingBruto}
              onClick={() => setModalBrutoDetalle(null)}
            >
              Cancelar
            </Button>
            <Button
              size="xs"
              radius="lg"
              color="green"
              loading={savingBruto}
              onClick={() => void handleConfirmarBruto()}
            >
              Confirmar Bruto y Calcular Neto
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      {/* Modal: Cambiar tipo de ingreso / despacho */}
      <ModalCambiarTipoIngreso
        opened={modalCambiarTipoOpen}
        onClose={() => setModalCambiarTipoOpen(false)}
        ru={ru}
        tipoDestinoInicial={
          (ru.tipo_ingreso as DTO_ActualizarTipoIngreso["tipo_ingreso"]) ||
          "Despacho de Mineral"
        }
        permitirCambiarTipoDestino
        onConfirm={actualizarTipoIngreso}
      />
    </Paper>
  );
};
