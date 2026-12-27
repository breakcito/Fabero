import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Grid,
  Group,
  Loader,
  NumberInput,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
  ActionIcon,
} from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { IconLock, IconPlus } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { AuxService } from "../../../../service/auxiliar.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import { ValidacionDistribucionService } from "../../service/validacion-distribucion.service";
import type { DTO_UpdateParticion } from "../../service/validacion-distribucion.requests";
import type {
  RES_Particion,
  RES_PuntoOrigen,
} from "../../service/validacion-distribucion.responses";
import type { RES_Vehiculo } from "../../../../service/responses/vehiculo";
import type { RES_Conductor } from "../../../../service/responses/conductor";
import type { RES_EmpresaTransporte } from "../../../../service/responses/empresa-transporte";
import type { RES_TipoVehiculo } from "../../../../service/responses/tipo-vehiculo";
import { useNotify } from "../../../../hooks/useNotify";
import { RegistroConductor } from "../../../../presentation/utils/registro-conductor";
import { RegistroVehiculoSimple } from "../../../../presentation/utils/registro-vehiculo-simple";
import { RegistroEmpresaTransporte } from "../../../../presentation/utils/registro-empresa-transporte";
import { RegistroTipoVehiculoSimple } from "../../../../presentation/utils/registro-tipo-vehiculo-simple";

interface Props {
  opened: boolean;
  onClose: () => void;
  particion: RES_Particion;
  onSaved: (actualizadas: RES_Particion[]) => void;
}

type SubModal =
  | null
  | "vehiculo"
  | "vehiculo_carreta"
  | "conductor"
  | "empresa"
  | "tipo_vehiculo";

export const EdicionParticionModal = ({
  opened,
  onClose,
  particion,
  onSaved,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  const [idVehiculo, setIdVehiculo] = useState<string | null>(
    particion.id_vehiculo != null ? String(particion.id_vehiculo) : null,
  );
  const [idConductor, setIdConductor] = useState<string | null>(
    particion.id_conductor != null ? String(particion.id_conductor) : null,
  );
  const [idEmpresaTransporte, setIdEmpresaTransporte] = useState<string | null>(
    particion.id_empresa_transporte != null
      ? String(particion.id_empresa_transporte)
      : null,
  );
  const [idTipoVehiculo, setIdTipoVehiculo] = useState<string | null>(
    particion.id_tipo_vehiculo != null
      ? String(particion.id_tipo_vehiculo)
      : null,
  );
  const [idVehiculoCarreta, setIdVehiculoCarreta] = useState<string | null>(
    particion.id_vehiculo_carreta != null
      ? String(particion.id_vehiculo_carreta)
      : null,
  );
  const [fechaHoraIngreso, setFechaHoraIngreso] = useState<Date | null>(() =>
    particion.fecha_hora_ingreso
      ? new Date(particion.fecha_hora_ingreso)
      : new Date(),
  );
  const [fechaHoraSalida, setFechaHoraSalida] = useState<Date | null>(() => {
    if (particion.fecha_hora_salida)
      return new Date(particion.fecha_hora_salida);
    const base = particion.fecha_hora_ingreso
      ? new Date(particion.fecha_hora_ingreso)
      : new Date();
    return new Date(base.getTime() + 2 * 60 * 60 * 1000);
  });

  const [capacidadVehiculo, setCapacidadVehiculo] = useState<
    number | string | null
  >(particion.vehiculo_capacidad ?? null);

  const [idPuntoOrigen, setIdPuntoOrigen] = useState<string | null>(
    particion.id_punto_origen != null
      ? String(particion.id_punto_origen)
      : null,
  );
  const [numeroContacto, setNumeroContacto] = useState(
    particion.numero_contacto ?? "",
  );
  const [guiaRemitente, setGuiaRemitente] = useState(
    particion.guia_remitente ?? "",
  );
  const [guiaTransportista, setGuiaTransportista] = useState(
    particion.guia_transportista ?? "",
  );

  const [puntosOrigen, setPuntosOrigen] = useState<RES_PuntoOrigen[]>([]);
  const [loadingPuntos, setLoadingPuntos] = useState(false);

  const esOtrosServicios = particion.tipo_ingreso === "Otros Servicios";

  const [vehiculos, setVehiculos] = useState<RES_Vehiculo[]>([]);
  const [conductores, setConductores] = useState<RES_Conductor[]>([]);
  const [empresasTransporte, setEmpresasTransporte] = useState<
    RES_EmpresaTransporte[]
  >([]);
  const [tiposVehiculo, setTiposVehiculo] = useState<RES_TipoVehiculo[]>([]);

  const [loadingVehiculos, setLoadingVehiculos] = useState(false);
  const [loadingConductores, setLoadingConductores] = useState(false);
  const [loadingEmpresasTransporte, setLoadingEmpresasTransporte] =
    useState(false);
  const [loadingTiposVehiculo, setLoadingTiposVehiculo] = useState(false);

  const catalogsLoading =
    loadingVehiculos ||
    loadingConductores ||
    loadingEmpresasTransporte ||
    loadingTiposVehiculo;

  const [subModal, setSubModal] = useState<SubModal>(null);
  const [submitting, setSubmitting] = useState(false);

  const catalogKey = `edicion-particion-${particion.id}`;

  /**
   * Reinicio del formulario al abrir el modal o al cambiar de partición.
   *
   * Se ajusta DURANTE el render (comparando con el valor previo) y no
   * dentro de un efecto: depender del objeto `particion` en el array de
   * dependencias reiniciaba TODOS los campos en cada render del padre (el
   * objeto llega con nueva identidad en cada render), borrando lo que el
   * operador acababa de elegir. Por eso el proveedor se volvía al del lote
   * padre y no se podía cambiar.
   */
  const [prevAbierto, setPrevAbierto] = useState(opened);
  const [prevParticionId, setPrevParticionId] = useState(particion.id);

  const seAbrio = opened !== prevAbierto;
  const cambioParticion = particion.id !== prevParticionId;

  if (seAbrio || cambioParticion) {
    setPrevAbierto(opened);
    setPrevParticionId(particion.id);

    if (opened) {
      setIdVehiculo(
        particion.id_vehiculo != null ? String(particion.id_vehiculo) : null,
      );
      setCapacidadVehiculo(particion.vehiculo_capacidad ?? null);
      setIdConductor(
        particion.id_conductor != null ? String(particion.id_conductor) : null,
      );
      setIdEmpresaTransporte(
        particion.id_empresa_transporte != null
          ? String(particion.id_empresa_transporte)
          : null,
      );
      setIdTipoVehiculo(
        particion.id_tipo_vehiculo != null
          ? String(particion.id_tipo_vehiculo)
          : null,
      );
      setIdVehiculoCarreta(
        particion.id_vehiculo_carreta != null
          ? String(particion.id_vehiculo_carreta)
          : null,
      );
      setFechaHoraIngreso(
        particion.fecha_hora_ingreso
          ? new Date(particion.fecha_hora_ingreso)
          : new Date(),
      );
      setFechaHoraSalida(() => {
        if (particion.fecha_hora_salida)
          return new Date(particion.fecha_hora_salida);
        const base = particion.fecha_hora_ingreso
          ? new Date(particion.fecha_hora_ingreso)
          : new Date();
        return new Date(base.getTime() + 2 * 60 * 60 * 1000);
      });
      setIdPuntoOrigen(
        particion.id_punto_origen != null
          ? String(particion.id_punto_origen)
          : null,
      );
      setNumeroContacto(particion.numero_contacto ?? "");
      setGuiaRemitente(particion.guia_remitente ?? "");
      setGuiaTransportista(particion.guia_transportista ?? "");
    }
  }

  /**
   * Catálogos: se cargan al abrir el modal (o al cambiar de partición).
   * NO reinician el formulario (eso va arriba, en el ajuste durante render).
   */
  useEffect(() => {
    if (!opened) return;

    setLoadingVehiculos(true);
    setLoadingConductores(true);
    setLoadingEmpresasTransporte(true);
    setLoadingTiposVehiculo(true);

    AuxService.get_vehiculos()
      .then((data) => {
        setVehiculos(data as RES_Vehiculo[]);
      })
      .catch(() => notifyError("No se pudo cargar el catálogo de vehículos."))
      .finally(() => setLoadingVehiculos(false));

    AuxService.get_conductores()
      .then((data) => {
        setConductores(data as RES_Conductor[]);
      })
      .catch(() => notifyError("No se pudo cargar el catálogo de conductores."))
      .finally(() => setLoadingConductores(false));

    AuxService.get_empresas_transporte()
      .then((data) => {
        setEmpresasTransporte(data as RES_EmpresaTransporte[]);
      })
      .catch(() =>
        notifyError("No se pudo cargar el catálogo de empresas de transporte."),
      )
      .finally(() => setLoadingEmpresasTransporte(false));

    AuxService.get_tipos_vehiculo()
      .then((data) => {
        setTiposVehiculo(data as RES_TipoVehiculo[]);
      })
      .catch(() =>
        notifyError("No se pudo cargar el catálogo de tipos de vehículo."),
      )
      .finally(() => setLoadingTiposVehiculo(false));
  }, [opened, catalogKey, notifyError]);

  useEffect(() => {
    if (!opened) return;
    let active = true;

    if (esOtrosServicios) {
      if (!particion.id_cliente) {
        setPuntosOrigen([]);
        return;
      }
      setLoadingPuntos(true);
      PlantasDestinoService.getPuntosLlegada(particion.id_cliente)
        .then((pts) => {
          if (!active) return;
          setPuntosOrigen(
            (pts ?? [])
              .filter(
                (pt) => pt.estado !== "Eliminado" && pt.estado !== "Inactivo",
              )
              .map((pt) => ({
                id: pt.id,
                id_proveedor: null,
                id_cliente: pt.id_cliente,
                tipo: pt.tipo,
                direccion: pt.direccion,
                departamento: pt.departamento,
                provincia: pt.provincia,
                distrito: pt.distrito,
                estado: pt.estado,
              })),
          );
        })
        .catch(() => {
          if (active) setPuntosOrigen([]);
        })
        .finally(() => {
          if (active) setLoadingPuntos(false);
        });
    } else {
      if (!particion.id_proveedor_minero) {
        setPuntosOrigen([]);
        return;
      }
      setLoadingPuntos(true);
      ValidacionDistribucionService.getPuntosOrigenProveedor(
        particion.id_proveedor_minero,
      )
        .then((pts) => {
          if (active) setPuntosOrigen(pts);
        })
        .catch(() => {
          if (active) setPuntosOrigen([]);
        })
        .finally(() => {
          if (active) setLoadingPuntos(false);
        });
    }

    return () => {
      active = false;
    };
  }, [
    opened,
    esOtrosServicios,
    particion.id_cliente,
    particion.id_proveedor_minero,
  ]);

  const puntosData = useMemo(() => {
    const items = puntosOrigen.map((pg) => {
      const ubigeo = [pg.distrito, pg.provincia, pg.departamento]
        .filter(Boolean)
        .join(", ");
      return {
        value: String(pg.id),
        label: ubigeo ? `${pg.direccion} (${ubigeo})` : pg.direccion,
      };
    });

    if (
      idPuntoOrigen &&
      !items.some((i) => i.value === idPuntoOrigen) &&
      particion.punto_origen_direccion
    ) {
      items.unshift({
        value: idPuntoOrigen,
        label: particion.punto_origen_direccion,
      });
    }

    return items;
  }, [puntosOrigen, idPuntoOrigen, particion.punto_origen_direccion]);

  const refreshCatalog = async (kind: SubModal) => {
    const setLoading = (val: boolean) => {
      if (kind === "vehiculo") setLoadingVehiculos(val);
      else if (kind === "conductor") setLoadingConductores(val);
      else if (kind === "empresa") setLoadingEmpresasTransporte(val);
      else if (kind === "tipo_vehiculo") setLoadingTiposVehiculo(val);
    };

    setLoading(true);
    try {
      if (kind === "vehiculo") {
        const data = await AuxService.get_vehiculos();
        setVehiculos(data as RES_Vehiculo[]);
      } else if (kind === "conductor") {
        const data = await AuxService.get_conductores();
        setConductores(data as RES_Conductor[]);
      } else if (kind === "empresa") {
        const data = await AuxService.get_empresas_transporte();
        setEmpresasTransporte(data as RES_EmpresaTransporte[]);
      } else if (kind === "tipo_vehiculo") {
        const data = await AuxService.get_tipos_vehiculo();
        setTiposVehiculo(data as RES_TipoVehiculo[]);
      }
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  const handleVehiculoChange = (val: string | null) => {
    setIdVehiculo(val);
    if (val) {
      const vehiculo = vehiculos.find((v) => String(v.id_vehiculo) === val);
      if (vehiculo?.capacidad != null) {
        setCapacidadVehiculo(vehiculo.capacidad);
      }
    }
  };

  const handleGuardar = async () => {
    setSubmitting(true);
    try {
      if (idVehiculo && capacidadVehiculo != null) {
        const capNum =
          typeof capacidadVehiculo === "number"
            ? capacidadVehiculo
            : parseFloat(String(capacidadVehiculo));
        if (Number.isFinite(capNum)) {
          await ValidacionDistribucionService.updateCapacidadVehiculo(
            Number(idVehiculo),
            { capacidad: capNum },
          );
        }
      }

      const payload: DTO_UpdateParticion = {
        id_punto_origen: idPuntoOrigen ? Number(idPuntoOrigen) : null,
        numero_contacto: numeroContacto.trim() || null,
        guia_remitente: guiaRemitente.trim().toUpperCase() || null,
        guia_transportista: guiaTransportista.trim().toUpperCase() || null,
        recepcion: {
          id_vehiculo: idVehiculo ? Number(idVehiculo) : null,
          id_vehiculo_carreta: idVehiculoCarreta
            ? Number(idVehiculoCarreta)
            : null,
          id_conductor: idConductor ? Number(idConductor) : null,
          id_empresa_transporte: idEmpresaTransporte
            ? Number(idEmpresaTransporte)
            : null,
          id_tipo_vehiculo: idTipoVehiculo ? Number(idTipoVehiculo) : null,
          // El proveedor NO se envía: la partición lo hereda del lote padre
          // y el backend lo resuelve al leer.
          fecha_hora_ingreso: fechaHoraIngreso
            ? fechaHoraIngreso.toISOString()
            : null,
          fecha_hora_salida: fechaHoraSalida
            ? fechaHoraSalida.toISOString()
            : null,
        },
      };

      const actualizadas = await ValidacionDistribucionService.updateParticion(
        particion.id,
        payload,
      );
      notifySuccess("Recepción actualizada correctamente.");
      onSaved(actualizadas);
      onClose();
    } catch {
      notifyError("No se pudo actualizar la recepción.");
    } finally {
      setSubmitting(false);
    }
  };

  // Vehículos no-carreta para el dropdown "Vehículo".
  // El backend serializa es_carreta como TINYINT (0/1); normalizamos a booleano.
  const vehiculosData = vehiculos
    .filter((v) => !v.es_carreta || Number(v.es_carreta) === 0)
    .map((v) => ({
      value: String(v.id_vehiculo),
      label: v.placa,
    }));

  // Vehículos carreta para el dropdown opcional "Vehículo Carreta".
  const carretasData = vehiculos
    .filter((v) => Number(v.es_carreta) === 1)
    .map((v) => ({
      value: String(v.id_vehiculo),
      label: v.placa,
    }));

  // Tipo de vehículo marcado como carreta, para pre-asignar al sub-modal de registro.
  const idTipoVehiculoCarreta =
    tiposVehiculo.find((t) => Number(t.es_carreta) === 1)?.id_tipo_vehiculo ??
    null;

  const placeholderVehiculoCarreta = loadingVehiculos
    ? "Cargando..."
    : carretasData.length === 0
      ? "Sin vehículos carreta registrados"
      : "Seleccione (opcional)";

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={onClose}
        title={`Recepción de la partición ${particion.particion}`}
        size="lg"
        validateClose
      >
        <Stack gap="sm">
          <Group gap="xs" c="dimmed">
            <Text size="xs">Correlativo: {particion.correlativo}</Text>
            <Text size="xs">
              · Ticket: {particion.ticket_correlativo ?? "—"}
            </Text>
          </Group>

          <Grid gutter="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <SelectField
                label="Vehículo"
                data={vehiculosData}
                value={idVehiculo}
                onChange={handleVehiculoChange}
                onPlus={() => setSubModal("vehiculo")}
                loading={loadingVehiculos}
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  Capacidad del Vehículo (KG)
                </Text>
                <NumberInput
                  placeholder="0.00"
                  value={capacidadVehiculo ?? 0}
                  onChange={setCapacidadVehiculo}
                  min={0}
                  fixedDecimalScale
                  hideControls
                  radius="lg"
                  size="xs"
                  disabled={!idVehiculo}
                />
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <SelectField
                label="Tipo de vehículo"
                data={tiposVehiculo.map((t) => ({
                  value: String(t.id_tipo_vehiculo),
                  label: t.nombre,
                }))}
                value={idTipoVehiculo}
                onChange={setIdTipoVehiculo}
                onPlus={() => setSubModal("tipo_vehiculo")}
                loading={loadingTiposVehiculo}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <SelectField
                label="Vehículo Carreta (opcional)"
                data={carretasData}
                value={idVehiculoCarreta}
                onChange={setIdVehiculoCarreta}
                onPlus={() => setSubModal("vehiculo_carreta")}
                loading={loadingVehiculos}
                placeholder={placeholderVehiculoCarreta}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <SelectField
                label="Conductor"
                data={conductores.map((c) => ({
                  value: String(c.id_conductor),
                  label: `${c.nombre_completo} (${c.dni})`,
                }))}
                value={idConductor}
                onChange={setIdConductor}
                onPlus={() => setSubModal("conductor")}
                loading={loadingConductores}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <SelectField
                label="Empresa de transporte"
                data={empresasTransporte.map((e) => ({
                  value: String(e.id_empresa_transporte),
                  label: `${e.razon_social}${e.ruc ? ` (${e.ruc})` : ""}`,
                }))}
                value={idEmpresaTransporte}
                onChange={setIdEmpresaTransporte}
                onPlus={() => setSubModal("empresa")}
                loading={loadingEmpresasTransporte}
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  {esOtrosServicios ? "Cliente" : "Proveedor minero"}
                </Text>
                <Group gap={4} align="center">
                  <Text size="xs" c="zinc-200">
                    {esOtrosServicios
                      ? (particion.cliente_razon_social ?? "—")
                      : (particion.proveedor_razon_social ?? "—")}
                  </Text>
                  <Tooltip
                    label="Heredado del lote padre. No se puede modificar."
                    withArrow
                  >
                    <IconLock size={13} className="text-zinc-500" />
                  </Tooltip>
                </Group>
                <Text size="10px" c="dimmed">
                  Heredado del lote padre. No se puede modificar.
                </Text>
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Punto de origen (opc.)"
                placeholder={loadingPuntos ? "Cargando..." : "Seleccione"}
                data={puntosData}
                value={idPuntoOrigen}
                onChange={setIdPuntoOrigen}
                searchable
                clearable
                radius="lg"
                size="xs"
                disabled={loadingPuntos}
                rightSection={loadingPuntos ? <Loader size={14} /> : undefined}
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput
                label="N° Contacto (opc.)"
                placeholder="Teléfono de referencia"
                value={numeroContacto}
                onChange={(e) => setNumeroContacto(e.currentTarget.value)}
                radius="lg"
                size="xs"
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput
                label="Guía Remitente (opc.)"
                placeholder="Ej: T001-000123"
                value={guiaRemitente}
                onChange={(e) =>
                  setGuiaRemitente(e.currentTarget.value.toUpperCase())
                }
                radius="lg"
                size="xs"
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput
                label="Guía Transportista (opc.)"
                placeholder="Ej: V001-000123"
                value={guiaTransportista}
                onChange={(e) =>
                  setGuiaTransportista(e.currentTarget.value.toUpperCase())
                }
                radius="lg"
                size="xs"
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  Fecha y hora de ingreso
                </Text>
                <DateTimePicker
                  value={fechaHoraIngreso}
                  onChange={(v) => setFechaHoraIngreso(v ? new Date(v) : null)}
                  valueFormat="DD/MM/YYYY HH:mm:ss"
                  withSeconds
                  radius="lg"
                  size="sm"
                  popoverProps={{ withinPortal: true }}
                />
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Stack gap={4}>
                <Text size="xs" c="dimmed">
                  Fecha y hora de salida
                </Text>
                <DateTimePicker
                  value={fechaHoraSalida}
                  onChange={(v) => setFechaHoraSalida(v ? new Date(v) : null)}
                  valueFormat="DD/MM/YYYY HH:mm:ss"
                  withSeconds
                  radius="lg"
                  size="sm"
                  popoverProps={{ withinPortal: true }}
                />
              </Stack>
            </Grid.Col>
          </Grid>

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose} radius="lg" size="sm">
              Cancelar
            </Button>
            <Button
              onClick={handleGuardar}
              loading={submitting}
              disabled={catalogsLoading || submitting}
              radius="lg"
              size="sm"
            >
              Guardar
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      {subModal === "vehiculo" && (
        <ModalEstandar
          opened
          close={() => setSubModal(null)}
          title="Registrar vehículo"
          size="sm"
          validateClose
        >
          <RegistroVehiculoSimple
            idEmpresaTransporte={
              idEmpresaTransporte ? Number(idEmpresaTransporte) : null
            }
            idTipoVehiculo={idTipoVehiculo ? Number(idTipoVehiculo) : null}
            onCancel={() => setSubModal(null)}
            onSuccess={(v) => {
              setIdVehiculo(String(v.id_vehiculo));
              void refreshCatalog("vehiculo");
              setSubModal(null);
            }}
          />
        </ModalEstandar>
      )}

      {subModal === "vehiculo_carreta" && (
        <ModalEstandar
          opened
          close={() => setSubModal(null)}
          title="Registrar vehículo carreta"
          size="sm"
          validateClose
        >
          <RegistroVehiculoSimple
            idEmpresaTransporte={
              idEmpresaTransporte ? Number(idEmpresaTransporte) : null
            }
            idTipoVehiculo={idTipoVehiculoCarreta}
            onCancel={() => setSubModal(null)}
            onSuccess={(v) => {
              setIdVehiculoCarreta(String(v.id_vehiculo));
              void refreshCatalog("vehiculo");
              setSubModal(null);
            }}
          />
        </ModalEstandar>
      )}

      {subModal === "conductor" && (
        <ModalEstandar
          opened
          close={() => setSubModal(null)}
          title="Registrar conductor"
          size="sm"
          validateClose
        >
          <RegistroConductor
            onCancel={() => setSubModal(null)}
            onSuccess={(c) => {
              setIdConductor(String(c.id_conductor));
              void refreshCatalog("conductor");
              setSubModal(null);
            }}
          />
        </ModalEstandar>
      )}

      {subModal === "empresa" && (
        <ModalEstandar
          opened
          close={() => setSubModal(null)}
          title="Registrar empresa de transporte"
          size="md"
          validateClose
        >
          <RegistroEmpresaTransporte
            onCancel={() => setSubModal(null)}
            onSuccess={(e) => {
              setIdEmpresaTransporte(String(e.id));
              void refreshCatalog("empresa");
              setSubModal(null);
            }}
          />
        </ModalEstandar>
      )}

      {subModal === "tipo_vehiculo" && (
        <ModalEstandar
          opened
          close={() => setSubModal(null)}
          title="Registrar tipo de vehículo"
          size="sm"
          validateClose
        >
          <RegistroTipoVehiculoSimple
            onCancel={() => setSubModal(null)}
            onSuccess={(t) => {
              setIdTipoVehiculo(String(t.id_tipo_vehiculo));
              void refreshCatalog("tipo_vehiculo");
              setSubModal(null);
            }}
          />
        </ModalEstandar>
      )}
    </>
  );
};

interface SelectFieldProps {
  label: string;
  data: Array<{ value: string; label: string }>;
  value: string | null;
  onChange: (v: string | null) => void;
  onPlus: () => void;
  loading: boolean;
  placeholder?: string;
}

const SelectField = ({
  label,
  data,
  value,
  onChange,
  onPlus,
  loading,
  placeholder,
}: SelectFieldProps) => {
  return (
    <Stack gap={4}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Group gap={4} align="center">
        <Select
          placeholder={placeholder ?? (loading ? "Cargando..." : "Seleccione")}
          data={data}
          value={value}
          onChange={onChange}
          searchable
          clearable
          radius="lg"
          size="xs"
          style={{ flex: 1 }}
          disabled={loading}
          comboboxProps={{ withinPortal: true }}
        />
        <Tooltip label={`Registrar ${label.toLowerCase()}`} withArrow>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            onClick={onPlus}
            disabled={loading}
            aria-label={`Agregar ${label}`}
          >
            <IconPlus size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>
    </Stack>
  );
};
