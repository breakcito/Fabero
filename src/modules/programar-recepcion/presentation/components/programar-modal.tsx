import {
  Stack,
  Group,
  Select,
  MultiSelect,
  TextInput,
  NumberInput,
  FileInput,
  Button,
  Checkbox,
  Loader,
  Grid,
  ActionIcon,
  Tooltip,
  Paper,
  Text,
  Badge,
  Anchor,
} from "@mantine/core";
import { CustomDatePicker } from "../../../../presentation/utils/date-picker-input";
import "@mantine/dates/styles.css";
import {
  IconBuildingFactory,
  IconTruck,
  IconUser,
  IconCalendarTime,
  IconCheck,
  IconPlus,
  IconFileText,
  IconUpload,
  IconX,
  IconPackageExport,
  IconMapPin,
  IconCategory,
  IconUsers,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { RegistroEmpresaTransporte } from "../../../../presentation/utils/registro-empresa-transporte";
import { RegistroVehiculoSimple } from "../../../../presentation/utils/registro-vehiculo-simple";
import { ModalRegistroProveedor } from "../../../../presentation/utils/modal-registro-proveedor";
import { RegistroPlanta } from "../../../plantas-destino/presentation/registro-planta/registro-planta";
import { RegistroTipoVehiculoSimple } from "../../../../presentation/utils/registro-tipo-vehiculo-simple";
import { RegistroConductor } from "../../../../presentation/utils/registro-conductor";
import { RegistroConcesion } from "../../../proveedores-mineros/presentation/registro-concesion";
import { RegistroPuntoOrigenForm } from "./registro-punto-origen-form";
import {
  formatLocalDate,
  parseLocalDate,
} from "../../../../presentation/utils/local-date";
import { useProgramarForm } from "../../hooks/useProgramarForm";
import { TIPO_INGRESO_OPTIONS } from "../../service/programar-recepcion.requests";
import type {
  ConcesionProveedorItem,
  ProgramacionDetail,
  PuntoGuiaItem,
} from "../../service/programar-recepcion.responses";
import type { IArchivo } from "../../../../shared/interfaces/archivo";

interface Props {
  opened: boolean;
  onClose: () => void;
  onSuccess: (nueva: ProgramacionDetail) => void;
  programacion?: ProgramacionDetail | null;
}

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 transition-all",
  label: "text-zinc-300 mb-1 font-medium text-xs",
};

const formatPuntoLabel = (p: PuntoGuiaItem): string =>
  p.ubigeo ? `${p.direccion} (${p.ubigeo})` : p.direccion;

const buildConcesionGroups = (items: ConcesionProveedorItem[]) => {
  const delProveedor = items
    .filter((c) => c.es_del_proveedor)
    .map((c) => ({
      value: String(c.id),
      label: c.codigo_reinfo
        ? `★ ${c.nombre} (${c.codigo_reinfo})`
        : `★ ${c.nombre}`,
    }));
  const otras = items
    .filter((c) => !c.es_del_proveedor)
    .map((c) => ({
      value: String(c.id),
      label: c.codigo_reinfo ? `${c.nombre} (${c.codigo_reinfo})` : c.nombre,
    }));

  const groups: Array<{
    group: string;
    items: Array<{ value: string; label: string }>;
  }> = [];
  if (delProveedor.length > 0) {
    groups.push({ group: "Del proveedor", items: delProveedor });
  }
  if (otras.length > 0) {
    groups.push({ group: "Otras concesiones", items: otras });
  }
  return groups;
};

interface ExistingFilePillProps {
  archivo: IArchivo | null;
  onRemove: () => void;
  disabled: boolean;
}

const ExistingFilePill = ({
  archivo,
  onRemove,
  disabled,
}: ExistingFilePillProps) => {
  if (!archivo) return null;
  return (
    <Group gap={6} mt={4} wrap="nowrap">
      <Anchor
        href={archivo.url}
        target="_blank"
        rel="noopener noreferrer"
        size="xs"
        c="indigo.3"
        truncate
        className="flex-1 min-w-0"
      >
        {archivo.nombre_original || "Ver archivo actual"}
        {archivo.extension ? `.${archivo.extension}` : ""}
      </Anchor>
      <ActionIcon
        size="xs"
        variant="subtle"
        color="red"
        disabled={disabled}
        onClick={onRemove}
        title="Quitar archivo guardado"
      >
        <IconX size={12} />
      </ActionIcon>
    </Group>
  );
};

export const ProgramarRecepcionModal = ({
  opened,
  onClose,
  onSuccess,
  programacion,
}: Props) => {
  const [openEmpresaModal, setOpenEmpresaModal] = useState(false);
  const [openVehiculoModal, setOpenVehiculoModal] = useState(false);
  const [openProveedorModal, setOpenProveedorModal] = useState(false);
  const [openClienteModal, setOpenClienteModal] = useState(false);
  const [openCarretaModal, setOpenCarretaModal] = useState(false);
  const [openTipoVehiculoModal, setOpenTipoVehiculoModal] = useState(false);
  const [openConductorModal, setOpenConductorModal] = useState(false);
  const [proveedorPuntoModal, setProveedorPuntoModal] = useState<number | null>(
    null,
  );
  const [proveedorConcesionModal, setProveedorConcesionModal] = useState<
    number | null
  >(null);

  const ctrl = useProgramarForm((nueva) => {
    onSuccess(nueva);
    onClose();
  }, programacion);

  const {
    form,
    setField,
    setTipoIngreso,
    setDespachoSeleccionado,
    submit,
    loading,
    esEdicion,
    empresas,
    vehiculos,
    proveedores,
    clientesCatalog,
    despachosActivos,
    tiposVehiculo,
    conductores,
    puntosOrigenPorProveedor,
    concesionesPorProveedor,
    loadingProveedorAux,
    puntosPorCliente,
    loadingClienteAux,
    puntosDestinoDespacho,
    loadingPuntosDestino,
    loadingEmpresas,
    loadingVehiculos,
    loadingProveedores,
    loadingClientes,
    loadingDespachos,
    loadingTiposVehiculo,
    loadingConductores,
    cargarCatalogos,
    cargarProgramacion,
    reset,
    setProveedoresSeleccionados,
    setClientesSeleccionados,
    updateGuiaProveedor,
    removeArchivoGuiaProveedor,
    updateGuiaCliente,
    removeArchivoGuiaCliente,
    updateGuiaEntradaDespacho,
    removeArchivoGuiaEntradaDespacho,
    updateGuiaDespacho,
    removeArchivoGuiaDespacho,
    handleEmpresaCreada,
    handleVehiculoCreado,
    handleProveedorCreado,
    handleClienteCreado,
    handleCarretaCreada,
    handleTipoVehiculoCreado,
    handleConductorCreado,
    handlePuntoOrigenCreado,
    handleConcesionCreada,
  } = ctrl;

  useEffect(() => {
    if (!opened) {
      reset();
      return;
    }
    void cargarCatalogos();
    if (programacion) {
      cargarProgramacion(programacion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, programacion]);

  const empresasData = empresas.map((e) => ({
    value: String(e.id_empresa_transporte),
    label: e.ruc ? `${e.razon_social} (${e.ruc})` : e.razon_social,
  }));

  const vehiculosData = vehiculos
    .filter((v) => !v.es_carreta || Number(v.es_carreta) === 0)
    .map((v) => ({
      value: String(v.id_vehiculo),
      label: v.placa || "Vehículo sin placa",
    }));

  const proveedoresData = proveedores.map((p) => ({
    value: String(p.id_proveedor),
    label: p.razon_social,
  }));

  const clientesData = clientesCatalog.map((c) => ({
    value: String(c.id),
    label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
  }));

  const clientesOtrosServiciosItems = clientesCatalog
    .filter((c) => !c.para_venta_mineral)
    .map((c) => ({
      value: String(c.id),
      label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
    }));
  const clientesVentaMineralItems = clientesCatalog
    .filter((c) => Boolean(c.para_venta_mineral))
    .map((c) => ({
      value: String(c.id),
      label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
    }));
  const clientesGroupedData = [
    ...(clientesOtrosServiciosItems.length > 0
      ? [
          {
            group: "Clientes (Otros servicios)",
            items: clientesOtrosServiciosItems,
          },
        ]
      : []),
    ...(clientesVentaMineralItems.length > 0
      ? [
          {
            group: "Clientes de Venta de mineral",
            items: clientesVentaMineralItems,
          },
        ]
      : []),
  ];

  const despachosData = despachosActivos.map((d) => ({
    value: String(d.id),
    label: d.cliente ? `${d.correlativo} — ${d.cliente}` : d.correlativo,
  }));

  // Si en edición el despacho ya no figura como activo, lo mantenemos visible.
  if (
    esEdicion &&
    form.id_despacho &&
    !despachosData.some((d) => d.value === String(form.id_despacho))
  ) {
    despachosData.unshift({
      value: String(form.id_despacho),
      label: programacion?.despacho_cliente_razon_social
        ? `${programacion.despacho_correlativo ?? `DES #${form.id_despacho}`} — ${programacion.despacho_cliente_razon_social}`
        : (programacion?.despacho_correlativo ??
          `Despacho #${form.id_despacho}`),
    });
  }

  const puntosDestinoData = puntosDestinoDespacho.map((p) => ({
    value: String(p.id),
    label: formatPuntoLabel(p),
  }));

  const razonSocialProveedor = (idProveedor: number): string =>
    proveedoresData.find((p) => p.value === String(idProveedor))?.label ??
    `Proveedor #${idProveedor}`;

  const razonSocialCliente = (idCliente: number): string =>
    clientesData.find((c) => c.value === String(idCliente))?.label ??
    `Cliente #${idCliente}`;

  const tiposVehiculoData = tiposVehiculo.map((t) => ({
    value: String(t.id_tipo_vehiculo),
    label: t.nombre,
  }));

  const conductoresData = conductores.map((c) => ({
    value: String(c.id_conductor),
    label: c.nombre_completo,
  }));

  const carretasData = vehiculos
    .filter((v) => Number(v.es_carreta) === 1)
    .map((v) => ({
      value: String(v.id_vehiculo),
      label: v.placa || "Vehículo sin placa",
    }));

  const idTipoVehiculoCarreta =
    tiposVehiculo.find((t) => Number(t.es_carreta) === 1)?.id_tipo_vehiculo ??
    null;

  const parsePickerDate = (val: Date | null): string =>
    val ? formatLocalDate(val) : "";

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={onClose}
        title={esEdicion ? "Editar Programación" : "Programar Unidad"}
        size="xl"
        validateClose
      >
        <Stack gap="sm">
          <Grid gutter="xs">
            {/* Empresa de Transporte */}
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <div className="flex gap-1.5 items-end">
                <Select
                  label="Empresa de Transporte"
                  placeholder={
                    loadingEmpresas ? "Cargando..." : "Seleccione la empresa"
                  }
                  data={empresasData}
                  value={
                    form.id_empresa_transporte
                      ? String(form.id_empresa_transporte)
                      : null
                  }
                  onChange={(val) =>
                    setField("id_empresa_transporte", val ? Number(val) : 0)
                  }
                  leftSection={
                    <IconBuildingFactory size={14} className="text-zinc-500" />
                  }
                  searchable
                  withAsterisk
                  clearable
                  required
                  size="xs"
                  radius="lg"
                  disabled={loadingEmpresas || loading}
                  rightSection={
                    loadingEmpresas ? <Loader size={14} /> : undefined
                  }
                  classNames={fieldClasses}
                  className="flex-1"
                />
                <Tooltip label="Nueva empresa de transporte">
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="zinc"
                    radius="lg"
                    size="input-xs"
                    disabled={loading}
                    onClick={() => setOpenEmpresaModal(true)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                  >
                    <IconPlus size={14} />
                  </ActionIcon>
                </Tooltip>
              </div>
            </Grid.Col>

            {/* Vehículo */}
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <div className="flex gap-1.5 items-end">
                <Select
                  label="Vehículo"
                  clearable
                  placeholder={
                    loadingVehiculos ? "Cargando..." : "Seleccione el vehículo"
                  }
                  data={vehiculosData}
                  value={form.id_vehiculo ? String(form.id_vehiculo) : null}
                  onChange={(val) =>
                    setField("id_vehiculo", val ? Number(val) : undefined)
                  }
                  leftSection={
                    <IconTruck size={14} className="text-zinc-500" />
                  }
                  searchable
                  withAsterisk
                  required
                  size="xs"
                  radius="lg"
                  disabled={loadingVehiculos || loading}
                  rightSection={
                    loadingVehiculos ? <Loader size={14} /> : undefined
                  }
                  classNames={fieldClasses}
                  className="flex-1"
                />
                <Tooltip label="Registrar nuevo vehículo">
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="zinc"
                    radius="lg"
                    size="input-xs"
                    disabled={loading}
                    onClick={() => setOpenVehiculoModal(true)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                  >
                    <IconPlus size={14} />
                  </ActionIcon>
                </Tooltip>
              </div>
            </Grid.Col>

            {/* Fecha Estimada */}
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <CustomDatePicker
                label="Fecha Estimada de Llegada"
                placeholder="Opcional"
                value={
                  form.fecha_estimada_llegada
                    ? parseLocalDate(form.fecha_estimada_llegada)
                    : null
                }
                onChange={(val) =>
                  setField("fecha_estimada_llegada", parsePickerDate(val))
                }
                disabled={loading}
                clearable
                radius="lg"
                size="xs"
              />
            </Grid.Col>

            {/* Tipo de Ingreso (opcional, clearable) */}
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Tipo de Ingreso (opcional)"
                placeholder="Sin definir"
                data={TIPO_INGRESO_OPTIONS}
                value={form.tipo_ingreso || null}
                onChange={setTipoIngreso}
                leftSection={
                  <IconCategory size={14} className="text-zinc-500" />
                }
                clearable
                size="xs"
                radius="lg"
                disabled={loading}
                classNames={fieldClasses}
              />
            </Grid.Col>

            {/* Campos adicionales en edición */}
            {esEdicion && (
              <>
                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <div className="flex gap-1.5 items-end">
                    <Select
                      label="Tipo de Vehículo"
                      placeholder={
                        loadingTiposVehiculo ? "Cargando..." : "Opcional"
                      }
                      data={tiposVehiculoData}
                      value={
                        form.id_tipo_vehiculo
                          ? String(form.id_tipo_vehiculo)
                          : null
                      }
                      onChange={(val) =>
                        setField(
                          "id_tipo_vehiculo",
                          val ? Number(val) : undefined,
                        )
                      }
                      searchable
                      clearable
                      size="xs"
                      radius="lg"
                      disabled={loadingTiposVehiculo || loading}
                      rightSection={
                        loadingTiposVehiculo ? <Loader size={14} /> : undefined
                      }
                      classNames={fieldClasses}
                      className="flex-1"
                    />
                    <Tooltip label="Registrar tipo de vehículo">
                      <ActionIcon
                        type="button"
                        variant="filled"
                        color="zinc"
                        radius="lg"
                        size="input-xs"
                        disabled={loadingTiposVehiculo || loading}
                        onClick={() => setOpenTipoVehiculoModal(true)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                      >
                        <IconPlus size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </div>
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <div className="flex gap-1.5 items-end">
                    <Select
                      label="Conductor"
                      placeholder={
                        loadingConductores ? "Cargando..." : "Opcional"
                      }
                      data={conductoresData}
                      value={
                        form.id_conductor ? String(form.id_conductor) : null
                      }
                      onChange={(val) =>
                        setField("id_conductor", val ? Number(val) : undefined)
                      }
                      leftSection={
                        <IconUser size={14} className="text-zinc-500" />
                      }
                      searchable
                      clearable
                      size="xs"
                      radius="lg"
                      disabled={loadingConductores || loading}
                      rightSection={
                        loadingConductores ? <Loader size={14} /> : undefined
                      }
                      classNames={fieldClasses}
                      className="flex-1"
                    />
                    <Tooltip label="Registrar conductor">
                      <ActionIcon
                        type="button"
                        variant="filled"
                        color="zinc"
                        radius="lg"
                        size="input-xs"
                        disabled={loadingConductores || loading}
                        onClick={() => setOpenConductorModal(true)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                      >
                        <IconPlus size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </div>
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <div className="flex gap-1.5 items-end">
                    <Select
                      label="Carreta (opcional)"
                      placeholder={
                        carretasData.length === 0 ? "Sin carretas" : "Opcional"
                      }
                      data={carretasData}
                      value={
                        form.id_vehiculo_carreta
                          ? String(form.id_vehiculo_carreta)
                          : null
                      }
                      onChange={(val) =>
                        setField(
                          "id_vehiculo_carreta",
                          val ? Number(val) : undefined,
                        )
                      }
                      searchable
                      clearable
                      size="xs"
                      radius="lg"
                      disabled={
                        loadingVehiculos || loadingTiposVehiculo || loading
                      }
                      rightSection={
                        loadingVehiculos || loadingTiposVehiculo ? (
                          <Loader size={14} />
                        ) : undefined
                      }
                      classNames={fieldClasses}
                      className="flex-1"
                    />
                    <Tooltip label="Registrar carreta">
                      <ActionIcon
                        type="button"
                        variant="filled"
                        color="zinc"
                        radius="lg"
                        size="input-xs"
                        disabled={
                          loadingTiposVehiculo ||
                          loading ||
                          idTipoVehiculoCarreta === null
                        }
                        onClick={() => setOpenCarretaModal(true)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                      >
                        <IconPlus size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </div>
                </Grid.Col>
              </>
            )}
          </Grid>

          {/* Sección condicional: Recepción de Mineral */}
          {form.tipo_ingreso === "Recepción de Mineral" && (
            <div className="border-t border-zinc-800 pt-3 space-y-2.5">
              <div className="flex gap-1.5 items-end">
                <MultiSelect
                  label="Proveedores (opcional)"
                  placeholder={
                    loadingProveedores
                      ? "Cargando proveedores..."
                      : "Seleccione los proveedores"
                  }
                  data={proveedoresData}
                  value={form.proveedores.map(String)}
                  onChange={setProveedoresSeleccionados}
                  leftSection={<IconUser size={14} className="text-zinc-500" />}
                  searchable
                  clearable
                  hidePickedOptions
                  size="sm"
                  radius="lg"
                  disabled={loadingProveedores || loading}
                  rightSection={
                    loadingProveedores ? <Loader size={14} /> : undefined
                  }
                  classNames={fieldClasses}
                  className="flex-1"
                />
                <Tooltip label="Registrar nuevo proveedor">
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="zinc"
                    radius="lg"
                    size="input-xs"
                    disabled={loading}
                    onClick={() => setOpenProveedorModal(true)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                  >
                    <IconPlus size={14} />
                  </ActionIcon>
                </Tooltip>
              </div>

              {form.guias.length === 0 ? (
                <Paper
                  p="xs"
                  radius="lg"
                  className="bg-zinc-900/20 border border-dashed border-zinc-800/80"
                >
                  <Text size="xs" c="zinc.5" fs="italic" ta="center">
                    Selecciona proveedores para registrar sus guías de entrada.
                  </Text>
                </Paper>
              ) : (
                form.guias.map((guia, indice) => {
                  const idProv = Number(guia.id_proveedor ?? 0);
                  const auxLoading = Boolean(loadingProveedorAux[idProv]);
                  const puntosData = (
                    puntosOrigenPorProveedor[idProv] ?? []
                  ).map((p) => ({
                    value: String(p.id),
                    label: formatPuntoLabel(p),
                  }));
                  const concesionesGroups = buildConcesionGroups(
                    concesionesPorProveedor[idProv] ?? [],
                  );

                  return (
                    <Paper
                      key={idProv}
                      p="sm"
                      radius="lg"
                      className="bg-zinc-900/30 border border-zinc-800/80 space-y-2"
                    >
                      <Group gap="xs" justify="space-between">
                        <Group gap="xs">
                          <IconFileText size={14} className="text-indigo-400" />
                          <Text size="xs" fw={600} c="zinc.2">
                            {razonSocialProveedor(idProv)}
                          </Text>
                          <Badge
                            size="xs"
                            variant="light"
                            color="indigo"
                            radius="sm"
                          >
                            Proveedor {indice + 1}
                          </Badge>
                        </Group>
                        {auxLoading && <Loader size={12} />}
                      </Group>

                      <Grid gutter="xs">
                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <TextInput
                            label="Guía Remitente"
                            placeholder="T001-000123"
                            size="xs"
                            radius="lg"
                            value={guia.guia_remitente}
                            onChange={(e) =>
                              updateGuiaProveedor(idProv, {
                                guia_remitente:
                                  e.currentTarget.value.toUpperCase(),
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <TextInput
                            label="Guía Transportista (opc.)"
                            placeholder="V001-000123"
                            size="xs"
                            radius="lg"
                            value={guia.guia_transportista}
                            onChange={(e) =>
                              updateGuiaProveedor(idProv, {
                                guia_transportista:
                                  e.currentTarget.value.toUpperCase(),
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <NumberInput
                            label="Peso Guía Remisión (TM)"
                            placeholder="0.00"
                            size="xs"
                            radius="lg"
                            min={0}
                            hideControls
                            value={guia.peso_guia_remision ?? ""}
                            onChange={(val) =>
                              updateGuiaProveedor(idProv, {
                                peso_guia_remision: val,
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <CustomDatePicker
                            label="Fecha Emisión"
                            placeholder="Opcional"
                            size="xs"
                            radius="lg"
                            clearable
                            disabled={loading}
                            value={
                              guia.fecha_emision
                                ? parseLocalDate(guia.fecha_emision)
                                : null
                            }
                            onChange={(val) =>
                              updateGuiaProveedor(idProv, {
                                fecha_emision: parsePickerDate(val),
                              })
                            }
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <CustomDatePicker
                            label="Fecha Inicio Traslado"
                            placeholder="Opcional"
                            size="xs"
                            radius="lg"
                            clearable
                            disabled={loading}
                            value={
                              guia.fecha_inicio_traslado
                                ? parseLocalDate(guia.fecha_inicio_traslado)
                                : null
                            }
                            onChange={(val) =>
                              updateGuiaProveedor(idProv, {
                                fecha_inicio_traslado: parsePickerDate(val),
                              })
                            }
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <Group gap={4} align="flex-end" wrap="nowrap">
                            <Select
                              className="flex-1"
                              label="Punto de Origen"
                              placeholder={
                                auxLoading
                                  ? "Cargando..."
                                  : puntosData.length === 0
                                    ? "Sin puntos registrados"
                                    : "Seleccione origen"
                              }
                              data={puntosData}
                              value={
                                guia.id_punto_origen
                                  ? String(guia.id_punto_origen)
                                  : null
                              }
                              onChange={(val) =>
                                updateGuiaProveedor(idProv, {
                                  id_punto_origen: val ? Number(val) : null,
                                })
                              }
                              leftSection={
                                <IconMapPin
                                  size={14}
                                  className="text-zinc-500"
                                />
                              }
                              rightSection={
                                auxLoading ? <Loader size={12} /> : undefined
                              }
                              searchable
                              clearable
                              size="xs"
                              radius="lg"
                              disabled={auxLoading || loading}
                              comboboxProps={{ withinPortal: true }}
                              classNames={fieldClasses}
                            />
                            <Tooltip label="Nuevo punto de origen" withArrow>
                              <ActionIcon
                                variant="light"
                                color="indigo"
                                radius="lg"
                                size="md"
                                disabled={loading}
                                onClick={() => setProveedorPuntoModal(idProv)}
                              >
                                <IconPlus size={14} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <Group gap={4} align="flex-end" wrap="nowrap">
                            <Select
                              className="flex-1"
                              label="Concesión"
                              placeholder={
                                auxLoading
                                  ? "Cargando..."
                                  : "Seleccione concesión"
                              }
                              data={concesionesGroups}
                              value={
                                guia.id_concesion
                                  ? String(guia.id_concesion)
                                  : null
                              }
                              onChange={(val) =>
                                updateGuiaProveedor(idProv, {
                                  id_concesion: val ? Number(val) : null,
                                })
                              }
                              rightSection={
                                auxLoading ? <Loader size={12} /> : undefined
                              }
                              searchable
                              clearable
                              size="xs"
                              radius="lg"
                              disabled={auxLoading || loading}
                              comboboxProps={{ withinPortal: true }}
                              classNames={fieldClasses}
                            />
                            <Tooltip
                              label="Nueva concesión (se vincula al proveedor)"
                              withArrow
                            >
                              <ActionIcon
                                variant="light"
                                color="indigo"
                                radius="lg"
                                size="md"
                                disabled={loading}
                                onClick={() =>
                                  setProveedorConcesionModal(idProv)
                                }
                              >
                                <IconPlus size={14} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <FileInput
                            label="Archivo Guía Remitente"
                            placeholder="PDF o imagen"
                            size="xs"
                            radius="lg"
                            clearable
                            accept="application/pdf,image/*"
                            leftSection={
                              <IconUpload size={13} className="text-zinc-500" />
                            }
                            value={guia.guia_remitente_file}
                            onChange={(file) =>
                              updateGuiaProveedor(idProv, {
                                guia_remitente_file: file,
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                          <ExistingFilePill
                            archivo={guia.guia_remitente_archivo}
                            onRemove={() =>
                              removeArchivoGuiaProveedor(
                                idProv,
                                "guia_remitente",
                              )
                            }
                            disabled={loading}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <FileInput
                            label="Archivo Guía Transportista"
                            placeholder="PDF o imagen"
                            size="xs"
                            radius="lg"
                            clearable
                            accept="application/pdf,image/*"
                            leftSection={
                              <IconUpload size={13} className="text-zinc-500" />
                            }
                            value={guia.guia_transportista_file}
                            onChange={(file) =>
                              updateGuiaProveedor(idProv, {
                                guia_transportista_file: file,
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                          <ExistingFilePill
                            archivo={guia.guia_transportista_archivo}
                            onRemove={() =>
                              removeArchivoGuiaProveedor(
                                idProv,
                                "guia_transportista",
                              )
                            }
                            disabled={loading}
                          />
                        </Grid.Col>
                      </Grid>
                    </Paper>
                  );
                })
              )}
            </div>
          )}

          {/* Sección condicional: Otros Servicios */}
          {form.tipo_ingreso === "Otros Servicios" && (
            <div className="border-t border-zinc-800 pt-3 space-y-2.5">
              <div className="flex items-end gap-1.5">
                <MultiSelect
                  label="Clientes (opcional)"
                  placeholder={
                    loadingClientes
                      ? "Cargando clientes..."
                      : "Seleccione los clientes"
                  }
                  data={clientesGroupedData}
                  value={form.clientes.map(String)}
                  onChange={setClientesSeleccionados}
                  leftSection={
                    <IconUsers size={14} className="text-zinc-500" />
                  }
                  rightSection={
                    loadingClientes ? <Loader size={14} /> : undefined
                  }
                  searchable
                  clearable
                  hidePickedOptions
                  size="sm"
                  radius="lg"
                  disabled={loadingClientes || loading}
                  classNames={fieldClasses}
                  className="flex-1"
                />
                <Tooltip label="Registrar nuevo cliente">
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="zinc"
                    radius="lg"
                    size="input-xs"
                    disabled={loading}
                    onClick={() => setOpenClienteModal(true)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                  >
                    <IconPlus size={14} />
                  </ActionIcon>
                </Tooltip>
              </div>

              {form.guias_clientes.length === 0 ? (
                <Text size="xs" c="dimmed" fs="italic" ta="center" py="xs">
                  Seleccione uno o más clientes si desea registrar sus guías.
                </Text>
              ) : (
                form.guias_clientes.map((guia, indice) => {
                  const idCliente = Number(
                    guia.id_cliente_emisor ?? guia.id_cliente ?? 0,
                  );
                  const auxLoading = Boolean(loadingClienteAux[idCliente]);
                  const puntosData = (puntosPorCliente[idCliente] ?? []).map(
                    (p) => ({
                      value: String(p.id),
                      label: formatPuntoLabel(p),
                    }),
                  );

                  return (
                    <Paper
                      key={idCliente}
                      p="sm"
                      radius="lg"
                      className="bg-zinc-900/30 border border-zinc-800/80 space-y-2"
                    >
                      <Group gap="xs" justify="space-between">
                        <Group gap="xs">
                          <IconFileText size={14} className="text-blue-400" />
                          <Text size="xs" fw={600} c="zinc.2">
                            {razonSocialCliente(idCliente)}
                          </Text>
                          <Badge
                            size="xs"
                            variant="light"
                            color="blue"
                            radius="sm"
                          >
                            Cliente {indice + 1}
                          </Badge>
                        </Group>
                        {auxLoading && <Loader size={12} />}
                      </Group>

                      <Grid gutter="xs">
                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <TextInput
                            label="Guía Remitente"
                            placeholder="T001-000123"
                            size="xs"
                            radius="lg"
                            value={guia.guia_remitente}
                            onChange={(e) =>
                              updateGuiaCliente(idCliente, {
                                guia_remitente:
                                  e.currentTarget.value.toUpperCase(),
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <TextInput
                            label="Guía Transportista (opc.)"
                            placeholder="V001-000123"
                            size="xs"
                            radius="lg"
                            value={guia.guia_transportista}
                            onChange={(e) =>
                              updateGuiaCliente(idCliente, {
                                guia_transportista:
                                  e.currentTarget.value.toUpperCase(),
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 4 }}>
                          <NumberInput
                            label="Peso Guía Remisión (TM)"
                            placeholder="0.00"
                            size="xs"
                            radius="lg"
                            min={0}
                            hideControls
                            value={guia.peso_guia_remision ?? ""}
                            onChange={(val) =>
                              updateGuiaCliente(idCliente, {
                                peso_guia_remision: val,
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <CustomDatePicker
                            label="Fecha Emisión"
                            placeholder="Opcional"
                            size="xs"
                            radius="lg"
                            clearable
                            disabled={loading}
                            value={
                              guia.fecha_emision
                                ? parseLocalDate(guia.fecha_emision)
                                : null
                            }
                            onChange={(val) =>
                              updateGuiaCliente(idCliente, {
                                fecha_emision: parsePickerDate(val),
                              })
                            }
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <CustomDatePicker
                            label="Fecha Inicio Traslado"
                            placeholder="Opcional"
                            size="xs"
                            radius="lg"
                            clearable
                            disabled={loading}
                            value={
                              guia.fecha_inicio_traslado
                                ? parseLocalDate(guia.fecha_inicio_traslado)
                                : null
                            }
                            onChange={(val) =>
                              updateGuiaCliente(idCliente, {
                                fecha_inicio_traslado: parsePickerDate(val),
                              })
                            }
                          />
                        </Grid.Col>

                        <Grid.Col span={12}>
                          <Select
                            label="Punto de Origen (opcional)"
                            placeholder={
                              auxLoading
                                ? "Cargando..."
                                : puntosData.length === 0
                                  ? "Sin puntos registrados"
                                  : "Seleccione origen"
                            }
                            data={puntosData}
                            value={
                              guia.id_punto_origen
                                ? String(guia.id_punto_origen)
                                : null
                            }
                            onChange={(val) =>
                              updateGuiaCliente(idCliente, {
                                id_punto_origen: val ? Number(val) : null,
                              })
                            }
                            leftSection={
                              <IconMapPin size={14} className="text-zinc-500" />
                            }
                            rightSection={
                              auxLoading ? <Loader size={12} /> : undefined
                            }
                            searchable
                            clearable
                            size="xs"
                            radius="lg"
                            disabled={auxLoading || loading}
                            comboboxProps={{ withinPortal: true }}
                            classNames={fieldClasses}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <FileInput
                            label="Archivo Guía Remitente"
                            placeholder="PDF o imagen"
                            size="xs"
                            radius="lg"
                            clearable
                            accept="application/pdf,image/*"
                            leftSection={
                              <IconUpload size={13} className="text-zinc-500" />
                            }
                            value={guia.guia_remitente_file}
                            onChange={(file) =>
                              updateGuiaCliente(idCliente, {
                                guia_remitente_file: file,
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                          <ExistingFilePill
                            archivo={guia.guia_remitente_archivo}
                            onRemove={() =>
                              removeArchivoGuiaCliente(
                                idCliente,
                                "guia_remitente",
                              )
                            }
                            disabled={loading}
                          />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <FileInput
                            label="Archivo Guía Transportista"
                            placeholder="PDF o imagen"
                            size="xs"
                            radius="lg"
                            clearable
                            accept="application/pdf,image/*"
                            leftSection={
                              <IconUpload size={13} className="text-zinc-500" />
                            }
                            value={guia.guia_transportista_file}
                            onChange={(file) =>
                              updateGuiaCliente(idCliente, {
                                guia_transportista_file: file,
                              })
                            }
                            disabled={loading}
                            classNames={fieldClasses}
                          />
                          <ExistingFilePill
                            archivo={guia.guia_transportista_archivo}
                            onRemove={() =>
                              removeArchivoGuiaCliente(
                                idCliente,
                                "guia_transportista",
                              )
                            }
                            disabled={loading}
                          />
                        </Grid.Col>
                      </Grid>
                    </Paper>
                  );
                })
              )}
            </div>
          )}

          {/* Sección condicional: Despacho de Mineral */}
          {form.tipo_ingreso === "Despacho de Mineral" && (
            <div className="border-t border-zinc-800 pt-3 space-y-2.5">
              <Select
                label="Despacho Activo"
                placeholder={
                  loadingDespachos
                    ? "Cargando despachos..."
                    : "Seleccione el despacho"
                }
                data={despachosData}
                value={form.id_despacho ? String(form.id_despacho) : null}
                onChange={(val) =>
                  setDespachoSeleccionado(val ? Number(val) : null)
                }
                leftSection={
                  <IconPackageExport size={14} className="text-zinc-500" />
                }
                rightSection={
                  loadingDespachos ? <Loader size={14} /> : undefined
                }
                searchable
                clearable
                withAsterisk
                required
                size="xs"
                radius="lg"
                disabled={loadingDespachos || loading}
                classNames={fieldClasses}
              />

              <Paper
                p="sm"
                radius="lg"
                className="bg-zinc-900/30 border border-zinc-800/80 space-y-2"
              >
                <Group gap="xs">
                  <IconFileText size={14} className="text-indigo-400" />
                  <Text size="xs" fw={600} c="zinc.2">
                    Guía de Entrada (opcional)
                  </Text>
                </Group>

                <Grid gutter="xs">
                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <TextInput
                      label="Guía Remitente (Entrada)"
                      placeholder="T001-000123"
                      size="xs"
                      radius="lg"
                      value={form.guia_entrada_despacho.guia_remitente}
                      onChange={(e) =>
                        updateGuiaEntradaDespacho({
                          guia_remitente: e.currentTarget.value.toUpperCase(),
                        })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <TextInput
                      label="Guía Transportista (Entrada, opc.)"
                      placeholder="V001-000123"
                      size="xs"
                      radius="lg"
                      value={form.guia_entrada_despacho.guia_transportista}
                      onChange={(e) =>
                        updateGuiaEntradaDespacho({
                          guia_transportista:
                            e.currentTarget.value.toUpperCase(),
                        })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <FileInput
                      label="Archivo Guía Remitente"
                      placeholder="PDF o imagen"
                      size="xs"
                      radius="lg"
                      clearable
                      accept="application/pdf,image/*"
                      leftSection={
                        <IconUpload size={13} className="text-zinc-500" />
                      }
                      value={form.guia_entrada_despacho.guia_remitente_file}
                      onChange={(file) =>
                        updateGuiaEntradaDespacho({
                          guia_remitente_file: file,
                        })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                    <ExistingFilePill
                      archivo={
                        form.guia_entrada_despacho.guia_remitente_archivo
                      }
                      onRemove={() =>
                        removeArchivoGuiaEntradaDespacho("guia_remitente")
                      }
                      disabled={loading}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <FileInput
                      label="Archivo Guía Transportista"
                      placeholder="PDF o imagen"
                      size="xs"
                      radius="lg"
                      clearable
                      accept="application/pdf,image/*"
                      leftSection={
                        <IconUpload size={13} className="text-zinc-500" />
                      }
                      value={form.guia_entrada_despacho.guia_transportista_file}
                      onChange={(file) =>
                        updateGuiaEntradaDespacho({
                          guia_transportista_file: file,
                        })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                    <ExistingFilePill
                      archivo={
                        form.guia_entrada_despacho.guia_transportista_archivo
                      }
                      onRemove={() =>
                        removeArchivoGuiaEntradaDespacho("guia_transportista")
                      }
                      disabled={loading}
                    />
                  </Grid.Col>
                </Grid>
              </Paper>

              <Paper
                p="sm"
                radius="lg"
                className="bg-zinc-900/30 border border-zinc-800/80 space-y-2"
              >
                <Group gap="xs">
                  <IconFileText size={14} className="text-emerald-400" />
                  <Text size="xs" fw={600} c="zinc.2">
                    Guía de Salida / Despacho (opcional)
                  </Text>
                </Group>

                <Grid gutter="xs">
                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Select
                      label="Punto de Destino"
                      placeholder={
                        loadingPuntosDestino
                          ? "Cargando..."
                          : puntosDestinoData.length === 0
                            ? "Sin puntos de llegada"
                            : "Seleccione destino"
                      }
                      data={puntosDestinoData}
                      value={
                        form.guia_despacho.id_punto_destino
                          ? String(form.guia_despacho.id_punto_destino)
                          : null
                      }
                      onChange={(val) =>
                        updateGuiaDespacho({
                          id_punto_destino: val ? Number(val) : null,
                        })
                      }
                      leftSection={
                        <IconMapPin size={14} className="text-zinc-500" />
                      }
                      rightSection={
                        loadingPuntosDestino ? <Loader size={12} /> : undefined
                      }
                      searchable
                      clearable
                      size="xs"
                      radius="lg"
                      disabled={
                        loadingPuntosDestino || loading || !form.id_despacho
                      }
                      classNames={fieldClasses}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <NumberInput
                      label="Peso Guía Remisión (TM)"
                      placeholder="0.00"
                      size="xs"
                      radius="lg"
                      min={0}
                      hideControls
                      value={form.guia_despacho.peso_guia_remision ?? ""}
                      onChange={(val) =>
                        updateGuiaDespacho({ peso_guia_remision: val })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <TextInput
                      label="Guía Remitente"
                      placeholder="T001-000123"
                      size="xs"
                      radius="lg"
                      value={form.guia_despacho.guia_remitente}
                      onChange={(e) =>
                        updateGuiaDespacho({
                          guia_remitente: e.currentTarget.value.toUpperCase(),
                        })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <TextInput
                      label="Guía Transportista (opc.)"
                      placeholder="V001-000123"
                      size="xs"
                      radius="lg"
                      value={form.guia_despacho.guia_transportista}
                      onChange={(e) =>
                        updateGuiaDespacho({
                          guia_transportista:
                            e.currentTarget.value.toUpperCase(),
                        })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <CustomDatePicker
                      label="Fecha Emisión"
                      placeholder="Opcional"
                      size="xs"
                      radius="lg"
                      clearable
                      disabled={loading}
                      value={
                        form.guia_despacho.fecha_emision
                          ? parseLocalDate(form.guia_despacho.fecha_emision)
                          : null
                      }
                      onChange={(val) =>
                        updateGuiaDespacho({
                          fecha_emision: parsePickerDate(val),
                        })
                      }
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <CustomDatePicker
                      label="Fecha Inicio Traslado"
                      placeholder="Opcional"
                      size="xs"
                      radius="lg"
                      clearable
                      disabled={loading}
                      value={
                        form.guia_despacho.fecha_inicio_traslado
                          ? parseLocalDate(
                              form.guia_despacho.fecha_inicio_traslado,
                            )
                          : null
                      }
                      onChange={(val) =>
                        updateGuiaDespacho({
                          fecha_inicio_traslado: parsePickerDate(val),
                        })
                      }
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <FileInput
                      label="Archivo Guía Remitente"
                      placeholder="PDF o imagen"
                      size="xs"
                      radius="lg"
                      clearable
                      accept="application/pdf,image/*"
                      leftSection={
                        <IconUpload size={13} className="text-zinc-500" />
                      }
                      value={form.guia_despacho.guia_remitente_file}
                      onChange={(file) =>
                        updateGuiaDespacho({ guia_remitente_file: file })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                    <ExistingFilePill
                      archivo={form.guia_despacho.guia_remitente_archivo}
                      onRemove={() =>
                        removeArchivoGuiaDespacho("guia_remitente")
                      }
                      disabled={loading}
                    />
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <FileInput
                      label="Archivo Guía Transportista"
                      placeholder="PDF o imagen"
                      size="xs"
                      radius="lg"
                      clearable
                      accept="application/pdf,image/*"
                      leftSection={
                        <IconUpload size={13} className="text-zinc-500" />
                      }
                      value={form.guia_despacho.guia_transportista_file}
                      onChange={(file) =>
                        updateGuiaDespacho({ guia_transportista_file: file })
                      }
                      disabled={loading}
                      classNames={fieldClasses}
                    />
                    <ExistingFilePill
                      archivo={form.guia_despacho.guia_transportista_archivo}
                      onRemove={() =>
                        removeArchivoGuiaDespacho("guia_transportista")
                      }
                      disabled={loading}
                    />
                  </Grid.Col>
                </Grid>
              </Paper>
            </div>
          )}

          {/* Guía de Salida opcional para Recepción / Otros Servicios / sin tipo */}
          {form.tipo_ingreso !== "Despacho de Mineral" && (
            <div className="border-t border-zinc-800 pt-3 space-y-2.5">
              <Checkbox
                label="También registrar Guía de Salida (opcional)"
                checked={form.incluir_guia_salida}
                onChange={(e) =>
                  setField("incluir_guia_salida", e.currentTarget.checked)
                }
                disabled={loading}
                size="xs"
                color="indigo"
              />
              {form.incluir_guia_salida && (
                <Paper
                  p="sm"
                  radius="lg"
                  className="bg-zinc-900/30 border border-zinc-800/80 space-y-2"
                >
                  <Group gap="xs">
                    <IconFileText size={14} className="text-emerald-400" />
                    <Text size="xs" fw={600} c="zinc.2">
                      Guía de Salida
                    </Text>
                    <Badge size="xs" color="teal" variant="light">
                      Emisor: Empresa
                    </Badge>
                  </Group>

                  <Grid gutter="xs">
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                      <TextInput
                        label="Guía Remitente (Salida)"
                        placeholder="T001-000123"
                        size="xs"
                        radius="lg"
                        value={form.guia_despacho.guia_remitente}
                        onChange={(e) =>
                          updateGuiaDespacho({
                            guia_remitente:
                              e.currentTarget.value.toUpperCase(),
                          })
                        }
                        disabled={loading}
                        classNames={fieldClasses}
                      />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 6 }}>
                      <TextInput
                        label="Guía Transportista (Salida, opc.)"
                        placeholder="V001-000123"
                        size="xs"
                        radius="lg"
                        value={form.guia_despacho.guia_transportista}
                        onChange={(e) =>
                          updateGuiaDespacho({
                            guia_transportista:
                              e.currentTarget.value.toUpperCase(),
                          })
                        }
                        disabled={loading}
                        classNames={fieldClasses}
                      />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 6 }}>
                      <FileInput
                        label="Archivo Guía Remitente"
                        placeholder="PDF o imagen"
                        size="xs"
                        radius="lg"
                        clearable
                        accept="application/pdf,image/*"
                        leftSection={
                          <IconUpload size={13} className="text-zinc-500" />
                        }
                        value={form.guia_despacho.guia_remitente_file}
                        onChange={(file) =>
                          updateGuiaDespacho({ guia_remitente_file: file })
                        }
                        disabled={loading}
                        classNames={fieldClasses}
                      />
                      <ExistingFilePill
                        archivo={form.guia_despacho.guia_remitente_archivo}
                        onRemove={() =>
                          removeArchivoGuiaDespacho("guia_remitente")
                        }
                        disabled={loading}
                      />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 6 }}>
                      <FileInput
                        label="Archivo Guía Transportista"
                        placeholder="PDF o imagen"
                        size="xs"
                        radius="lg"
                        clearable
                        accept="application/pdf,image/*"
                        leftSection={
                          <IconUpload size={13} className="text-zinc-500" />
                        }
                        value={form.guia_despacho.guia_transportista_file}
                        onChange={(file) =>
                          updateGuiaDespacho({
                            guia_transportista_file: file,
                          })
                        }
                        disabled={loading}
                        classNames={fieldClasses}
                      />
                      <ExistingFilePill
                        archivo={form.guia_despacho.guia_transportista_archivo}
                        onRemove={() =>
                          removeArchivoGuiaDespacho("guia_transportista")
                        }
                        disabled={loading}
                      />
                    </Grid.Col>
                  </Grid>
                </Paper>
              )}
            </div>
          )}

          <Group justify="flex-end" gap="sm" mt="md">
            <Button
              variant="subtle"
              onClick={onClose}
              disabled={loading}
              radius="lg"
              size="xs"
              className="text-zinc-400 hover:text-white hover:bg-zinc-800/50"
            >
              Cancelar
            </Button>
            <Button
              loading={loading}
              onClick={submit}
              radius="lg"
              size="xs"
              leftSection={
                esEdicion ? (
                  <IconCheck size={14} />
                ) : (
                  <IconCalendarTime size={14} />
                )
              }
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 px-6"
            >
              {esEdicion ? "Guardar Cambios" : "Programar Unidad"}
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      <ModalEstandar
        opened={openEmpresaModal}
        close={() => setOpenEmpresaModal(false)}
        title="Nueva Empresa de Transporte"
        size="lg"
        validateClose
      >
        <RegistroEmpresaTransporte
          onCancel={() => setOpenEmpresaModal(false)}
          onSuccess={(nueva) => {
            handleEmpresaCreada(nueva);
            setOpenEmpresaModal(false);
          }}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openVehiculoModal}
        close={() => setOpenVehiculoModal(false)}
        title="Nuevo Vehículo"
        size="md"
        validateClose
      >
        <RegistroVehiculoSimple
          idEmpresaTransporte={form.id_empresa_transporte || null}
          idTipoVehiculo={null}
          onCancel={() => setOpenVehiculoModal(false)}
          onSuccess={(nuevo) => {
            handleVehiculoCreado(nuevo);
            setOpenVehiculoModal(false);
          }}
        />
      </ModalEstandar>

      <ModalRegistroProveedor
        opened={openProveedorModal}
        onClose={() => setOpenProveedorModal(false)}
        onSuccess={(nuevo) => {
          handleProveedorCreado(nuevo);
        }}
      />

      <ModalEstandar
        opened={openClienteModal}
        close={() => setOpenClienteModal(false)}
        title="Registrar Nuevo Cliente"
        size="lg"
        validateClose
      >
        <RegistroPlanta
          onCancel={() => setOpenClienteModal(false)}
          onSuccess={(nuevo) => {
            handleClienteCreado(nuevo);
            setOpenClienteModal(false);
          }}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openCarretaModal}
        close={() => setOpenCarretaModal(false)}
        title="Registrar Vehículo Carreta"
        size="md"
        validateClose
      >
        <RegistroVehiculoSimple
          idEmpresaTransporte={form.id_empresa_transporte || null}
          idTipoVehiculo={idTipoVehiculoCarreta}
          onCancel={() => setOpenCarretaModal(false)}
          onSuccess={(nuevo) => {
            handleCarretaCreada(nuevo);
            setOpenCarretaModal(false);
          }}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openTipoVehiculoModal}
        close={() => setOpenTipoVehiculoModal(false)}
        title="Registrar Tipo de Vehículo"
        size="md"
        validateClose
      >
        <RegistroTipoVehiculoSimple
          onCancel={() => setOpenTipoVehiculoModal(false)}
          onSuccess={(nuevo) => {
            handleTipoVehiculoCreado(nuevo);
            setOpenTipoVehiculoModal(false);
          }}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openConductorModal}
        close={() => setOpenConductorModal(false)}
        title="Registrar Conductor"
        size="md"
        validateClose
      >
        <RegistroConductor
          onCancel={() => setOpenConductorModal(false)}
          onSuccess={(nuevo) => {
            handleConductorCreado(nuevo);
            setOpenConductorModal(false);
          }}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={proveedorPuntoModal !== null}
        close={() => setProveedorPuntoModal(null)}
        title="Nuevo Punto de Origen"
        size="md"
        validateClose
      >
        {proveedorPuntoModal !== null && (
          <RegistroPuntoOrigenForm
            idProveedor={proveedorPuntoModal}
            onCancel={() => setProveedorPuntoModal(null)}
            onSuccess={(nuevo) => {
              handlePuntoOrigenCreado(proveedorPuntoModal, {
                id: nuevo.id,
                id_proveedor: nuevo.id_proveedor,
                id_cliente: null,
                id_departamento: nuevo.id_departamento,
                id_provincia: nuevo.id_provincia,
                id_distrito: nuevo.id_distrito,
                departamento: nuevo.departamento ?? null,
                provincia: nuevo.provincia ?? null,
                distrito: nuevo.distrito ?? null,
                ubigeo: [nuevo.departamento, nuevo.provincia, nuevo.distrito]
                  .filter(Boolean)
                  .join(" / "),
                tipo: "Partida",
                direccion: nuevo.direccion,
                estado: nuevo.estado,
              });
              setProveedorPuntoModal(null);
            }}
          />
        )}
      </ModalEstandar>

      <ModalEstandar
        opened={proveedorConcesionModal !== null}
        close={() => setProveedorConcesionModal(null)}
        title="Nueva Concesión"
        size="md"
        validateClose
      >
        {proveedorConcesionModal !== null && (
          <RegistroConcesion
            idProveedor={proveedorConcesionModal}
            onCancel={() => setProveedorConcesionModal(null)}
            onSuccess={(nueva) => {
              handleConcesionCreada(proveedorConcesionModal, {
                id: nueva.id_concesion,
                nombre: nueva.nombre,
                codigo_reinfo: nueva.codigo_reinfo ?? null,
                estado: nueva.estado,
                es_del_proveedor: true,
              });
              setProveedorConcesionModal(null);
            }}
          />
        )}
      </ModalEstandar>
    </>
  );
};
