import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Grid,
  Group,
  Loader,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { IconInfoCircle } from "@tabler/icons-react";
import dayjs from "dayjs";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { AuxService } from "../../../../service/auxiliar.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import { ValidacionDistribucionService } from "../../service/validacion-distribucion.service";
import type { DTO_CrearParticion } from "../../service/validacion-distribucion.requests";
import type {
  RES_LotePendiente,
  RES_PuntoOrigen,
} from "../../service/validacion-distribucion.responses";
import type { RES_Vehiculo } from "../../../../service/responses/vehiculo";
import type { RES_Conductor } from "../../../../service/responses/conductor";
import type { RES_EmpresaTransporte } from "../../../../service/responses/empresa-transporte";
import type { RES_TipoVehiculo } from "../../../../service/responses/tipo-vehiculo";
import { useUIStore } from "../../../../stores/ui.store";
import { useParticionesLoteStore } from "../../../../stores/particiones-lote.store";
import { useNotify } from "../../../../hooks/useNotify";
import { formatDateTime } from "../utils/format-units";

interface Props {
  opened: boolean;
  onClose: () => void;
  lote: RES_LotePendiente;
  submitting: boolean;
  onConfirm: (payload: DTO_CrearParticion) => Promise<void>;
}

const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const d = dayjs(value);
  return d.isValid() ? d.toDate() : null;
};

const toDateTimeString = (d: Date | null): string | null =>
  d ? dayjs(d).format("YYYY-MM-DD HH:mm:ss") : null;

const letraPara = (n: number): string => {
  let letra = "";
  let m = n + 1;
  while (m > 0) {
    m -= 1;
    letra = String.fromCharCode(65 + (m % 26)) + letra;
    m = Math.floor(m / 26);
  }
  return letra;
};

const PreviewField = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start justify-between gap-2 text-[11px]">
    <span className="text-zinc-500 shrink-0">{label}</span>
    <span className="text-zinc-200 font-medium text-right truncate">
      {value || "—"}
    </span>
  </div>
);

export const CrearParticionModal = ({
  opened,
  onClose,
  lote,
  submitting,
  onConfirm,
}: Props) => {
  const { notifyError } = useNotify();

  const esOtrosServicios = lote.tipo_ingreso === "Otros Servicios";
  const esPrimeraParticion = !lote.tiene_particion;
  const heredaDelPadre = !lote.particionado_desde_balanza;

  const cantidadParticiones = useParticionesLoteStore(
    (s) => s.byLote[lote.id_lote_mineral]?.data?.length ?? 0,
  );
  const letraSiguiente = esPrimeraParticion
    ? "B"
    : cantidadParticiones > 0
      ? letraPara(cantidadParticiones)
      : "N";

  const [idVehiculo, setIdVehiculo] = useState<string | null>(null);
  const [idVehiculoCarreta, setIdVehiculoCarreta] = useState<string | null>(
    null,
  );
  const [idTipoVehiculo, setIdTipoVehiculo] = useState<string | null>(null);
  const [idEmpresaTransporte, setIdEmpresaTransporte] = useState<string | null>(
    null,
  );
  const [idConductor, setIdConductor] = useState<string | null>(null);
  const [fechaHoraIngreso, setFechaHoraIngreso] = useState<Date | null>(null);
  const [fechaHoraPesoInicial, setFechaHoraPesoInicial] =
    useState<Date | null>(null);
  const [fechaHoraPesoFinal, setFechaHoraPesoFinal] = useState<Date | null>(
    null,
  );

  const [idPuntoOrigen, setIdPuntoOrigen] = useState<string | null>(null);
  const [numeroContacto, setNumeroContacto] = useState("");
  const [guiaRemitente, setGuiaRemitente] = useState("");
  const [guiaTransportista, setGuiaTransportista] = useState("");

  const [vehiculos, setVehiculos] = useState<RES_Vehiculo[]>([]);
  const [tiposVehiculo, setTiposVehiculo] = useState<RES_TipoVehiculo[]>([]);
  const [empresasTransporte, setEmpresasTransporte] = useState<
    RES_EmpresaTransporte[]
  >([]);
  const [conductores, setConductores] = useState<RES_Conductor[]>([]);
  const [puntosOrigen, setPuntosOrigen] = useState<RES_PuntoOrigen[]>([]);

  const [loadingVehiculos, setLoadingVehiculos] = useState(false);
  const [loadingTipos, setLoadingTipos] = useState(false);
  const [loadingEmpresas, setLoadingEmpresas] = useState(false);
  const [loadingConductores, setLoadingConductores] = useState(false);
  const [loadingPuntos, setLoadingPuntos] = useState(false);

  useEffect(() => {
    if (!opened) return;

    setIdVehiculo(
      heredaDelPadre && lote.id_vehiculo != null
        ? String(lote.id_vehiculo)
        : null,
    );
    setIdVehiculoCarreta(
      heredaDelPadre && lote.id_vehiculo_carreta != null
        ? String(lote.id_vehiculo_carreta)
        : null,
    );
    setIdTipoVehiculo(null);
    setIdEmpresaTransporte(
      heredaDelPadre && lote.id_empresa_transporte != null
        ? String(lote.id_empresa_transporte)
        : null,
    );
    setIdConductor(
      heredaDelPadre && lote.id_conductor != null
        ? String(lote.id_conductor)
        : null,
    );
    setFechaHoraIngreso(
      heredaDelPadre ? parseDate(lote.fecha_hora_ingreso) : null,
    );
    setFechaHoraPesoInicial(parseDate(lote.lote_fecha_peso_inicial));
    setFechaHoraPesoFinal(parseDate(lote.lote_fecha_peso_final));
    setIdPuntoOrigen(
      heredaDelPadre && lote.id_punto_origen != null
        ? String(lote.id_punto_origen)
        : null,
    );
    setNumeroContacto(heredaDelPadre ? (lote.numero_contacto ?? "") : "");
    setGuiaRemitente("");
    setGuiaTransportista("");
  }, [
    opened,
    lote.id_lote_mineral,
    heredaDelPadre,
    lote.id_vehiculo,
    lote.id_vehiculo_carreta,
    lote.id_empresa_transporte,
    lote.id_conductor,
    lote.fecha_hora_ingreso,
    lote.lote_fecha_peso_inicial,
    lote.lote_fecha_peso_final,
    lote.id_punto_origen,
    lote.numero_contacto,
  ]);

  useEffect(() => {
    if (!opened) return;
    let active = true;

    setLoadingVehiculos(true);
    AuxService.get_vehiculos()
      .then((data) => {
        if (active) setVehiculos(data as RES_Vehiculo[]);
      })
      .catch(() => {
        if (active) notifyError("No se pudo cargar el catálogo de vehículos.");
      })
      .finally(() => {
        if (active) setLoadingVehiculos(false);
      });

    setLoadingTipos(true);
    AuxService.get_tipos_vehiculo()
      .then((data) => {
        if (active) setTiposVehiculo(data as RES_TipoVehiculo[]);
      })
      .catch(() => {
        if (active)
          notifyError("No se pudo cargar el catálogo de tipos de vehículo.");
      })
      .finally(() => {
        if (active) setLoadingTipos(false);
      });

    setLoadingEmpresas(true);
    AuxService.get_empresas_transporte()
      .then((data) => {
        if (active) setEmpresasTransporte(data as RES_EmpresaTransporte[]);
      })
      .catch(() => {
        if (active)
          notifyError(
            "No se pudo cargar el catálogo de empresas de transporte.",
          );
      })
      .finally(() => {
        if (active) setLoadingEmpresas(false);
      });

    setLoadingConductores(true);
    AuxService.get_conductores()
      .then((data) => {
        if (active) setConductores(data as RES_Conductor[]);
      })
      .catch(() => {
        if (active)
          notifyError("No se pudo cargar el catálogo de conductores.");
      })
      .finally(() => {
        if (active) setLoadingConductores(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  useEffect(() => {
    if (!opened) return;
    let active = true;

    if (esOtrosServicios) {
      if (!lote.id_cliente) {
        setPuntosOrigen([]);
        return;
      }
      setLoadingPuntos(true);
      PlantasDestinoService.getPuntosLlegada(lote.id_cliente)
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
      if (!lote.id_proveedor_minero) {
        setPuntosOrigen([]);
        return;
      }
      setLoadingPuntos(true);
      ValidacionDistribucionService.getPuntosOrigenProveedor(
        lote.id_proveedor_minero,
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
  }, [opened, esOtrosServicios, lote.id_cliente, lote.id_proveedor_minero]);

  const vehiculosData = useMemo(
    () =>
      vehiculos
        .filter((v) => !v.es_carreta || Number(v.es_carreta) === 0)
        .map((v) => ({ value: String(v.id_vehiculo), label: v.placa })),
    [vehiculos],
  );

  const carretasData = useMemo(
    () =>
      vehiculos
        .filter((v) => Number(v.es_carreta) === 1)
        .map((v) => ({ value: String(v.id_vehiculo), label: v.placa })),
    [vehiculos],
  );

  const tiposData = useMemo(
    () =>
      tiposVehiculo.map((t) => ({
        value: String(t.id_tipo_vehiculo),
        label: t.nombre,
      })),
    [tiposVehiculo],
  );

  const empresasData = useMemo(
    () =>
      empresasTransporte.map((e) => ({
        value: String(e.id_empresa_transporte),
        label: e.ruc ? `${e.razon_social} (${e.ruc})` : e.razon_social,
      })),
    [empresasTransporte],
  );

  const conductoresData = useMemo(
    () =>
      conductores.map((c) => ({
        value: String(c.id_conductor),
        label: `${c.nombre_completo} (${c.dni})`,
      })),
    [conductores],
  );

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
      lote.punto_origen_direccion
    ) {
      items.unshift({
        value: idPuntoOrigen,
        label: lote.punto_origen_direccion,
      });
    }

    return items;
  }, [puntosOrigen, idPuntoOrigen, lote.punto_origen_direccion]);

  const handleSubmit = async () => {
    const idSucursal =
      useUIStore.getState().sucursal_elegida?.id_sucursal ?? null;

    const payload: DTO_CrearParticion = {
      recepcion: {
        id_sucursal: idSucursal,
        id_vehiculo: idVehiculo ? Number(idVehiculo) : null,
        id_vehiculo_carreta: idVehiculoCarreta
          ? Number(idVehiculoCarreta)
          : null,
        id_tipo_vehiculo: idTipoVehiculo ? Number(idTipoVehiculo) : null,
        id_empresa_transporte: idEmpresaTransporte
          ? Number(idEmpresaTransporte)
          : null,
        id_conductor: idConductor ? Number(idConductor) : null,
        fecha_hora_ingreso: toDateTimeString(fechaHoraIngreso),
      },
      id_punto_origen: idPuntoOrigen ? Number(idPuntoOrigen) : null,
      numero_contacto: numeroContacto.trim() || null,
      guia_remitente: guiaRemitente.trim().toUpperCase() || null,
      guia_transportista: guiaTransportista.trim().toUpperCase() || null,
      fecha_hora_peso_inicial: toDateTimeString(fechaHoraPesoInicial),
      fecha_hora_peso_final: toDateTimeString(fechaHoraPesoFinal),
    };

    await onConfirm(payload);
  };

  const labelVehiculoForm =
    vehiculosData.find((v) => v.value === idVehiculo)?.label ?? "—";
  const labelCarretaForm =
    carretasData.find((v) => v.value === idVehiculoCarreta)?.label ?? "—";
  const labelEmpresaForm =
    empresasData.find((e) => e.value === idEmpresaTransporte)?.label ?? "—";
  const labelConductorForm =
    conductoresData.find((c) => c.value === idConductor)?.label ?? "—";
  const labelPuntoForm =
    puntosData.find((p) => p.value === idPuntoOrigen)?.label ?? "—";
  const guiasForm = [
    guiaRemitente.trim().toUpperCase(),
    guiaTransportista.trim().toUpperCase(),
  ]
    .filter(Boolean)
    .join(" / ");
  const guiasLote = [lote.guia_remitente, lote.guia_transportista]
    .filter(Boolean)
    .join(" / ");

  return (
    <ModalEstandar
      opened={opened}
      close={() => {
        if (!submitting) onClose();
      }}
      closeOnClickOutside={!submitting}
      closeOnEscape={!submitting}
      withCloseButton={!submitting}
      title={`Particionar lote ${lote.lote_correlativo}`}
      size="lg"
      validateClose
    >
      <Stack gap="sm">
        <Alert
          color="indigo"
          variant="light"
          icon={<IconInfoCircle size={16} />}
        >
          {esPrimeraParticion
            ? "Se crearán las particiones A (copia del ingreso original) y B (nuevo ingreso ficticio con los datos indicados abajo)."
            : "Se creará una nueva partición adicional con un ingreso ficticio y los datos del transporte indicados abajo."}
        </Alert>

        <Group gap="md" wrap="wrap">
          <Text size="xs" c="dimmed">
            {esOtrosServicios ? "Cliente" : "Proveedor"}:{" "}
            <Text span fw={600} c="gray.2">
              {esOtrosServicios
                ? (lote.cliente_razon_social ?? "—")
                : (lote.proveedor_razon_social ?? "—")}
            </Text>
          </Text>
          <Text size="xs" c="dimmed">
            Tipo de ingreso:{" "}
            <Text span fw={600} c="gray.2">
              {lote.tipo_ingreso ?? "Recepción de Mineral"}
            </Text>
          </Text>
        </Group>

        <Text size="xs" fw={800} className="uppercase" mt={4} mb={-6} c="teal">
          PARTICIÓN {letraSiguiente}:
        </Text>

        <Grid gutter="xs">
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              label="Vehículo (opc.)"
              placeholder={loadingVehiculos ? "Cargando..." : "Seleccione"}
              data={vehiculosData}
              value={idVehiculo}
              onChange={setIdVehiculo}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={submitting || loadingVehiculos}
              rightSection={loadingVehiculos ? <Loader size={14} /> : undefined}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              label="Carreta (opc.)"
              placeholder={loadingVehiculos ? "Cargando..." : "Seleccione"}
              data={carretasData}
              value={idVehiculoCarreta}
              onChange={setIdVehiculoCarreta}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={submitting || loadingVehiculos}
              rightSection={loadingVehiculos ? <Loader size={14} /> : undefined}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              label="Tipo de vehículo (opc.)"
              placeholder={loadingTipos ? "Cargando..." : "Seleccione"}
              data={tiposData}
              value={idTipoVehiculo}
              onChange={setIdTipoVehiculo}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={submitting || loadingTipos}
              rightSection={loadingTipos ? <Loader size={14} /> : undefined}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              label="Empresa de transporte (opc.)"
              placeholder={loadingEmpresas ? "Cargando..." : "Seleccione"}
              data={empresasData}
              value={idEmpresaTransporte}
              onChange={setIdEmpresaTransporte}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={submitting || loadingEmpresas}
              rightSection={loadingEmpresas ? <Loader size={14} /> : undefined}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              label="Conductor (opc.)"
              placeholder={loadingConductores ? "Cargando..." : "Seleccione"}
              data={conductoresData}
              value={idConductor}
              onChange={setIdConductor}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={submitting || loadingConductores}
              rightSection={
                loadingConductores ? <Loader size={14} /> : undefined
              }
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <DateTimePicker
              label="Fecha/hora ingreso (opc.)"
              placeholder="Seleccione"
              value={fechaHoraIngreso}
              onChange={(v) => setFechaHoraIngreso(v ? dayjs(v).toDate() : null)}
              valueFormat="DD/MM/YYYY HH:mm:ss"
              withSeconds
              clearable
              size="xs"
              radius="lg"
              disabled={submitting}
              popoverProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6 }}>
            <DateTimePicker
              label="Fecha/hora peso inicial (opc.)"
              placeholder="Seleccione"
              value={fechaHoraPesoInicial}
              onChange={(v) =>
                setFechaHoraPesoInicial(v ? dayjs(v).toDate() : null)
              }
              valueFormat="DD/MM/YYYY HH:mm:ss"
              withSeconds
              clearable
              size="xs"
              radius="lg"
              disabled={submitting}
              popoverProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6 }}>
            <DateTimePicker
              label="Fecha/hora peso final (opc.)"
              placeholder="Seleccione"
              value={fechaHoraPesoFinal}
              onChange={(v) =>
                setFechaHoraPesoFinal(v ? dayjs(v).toDate() : null)
              }
              valueFormat="DD/MM/YYYY HH:mm:ss"
              withSeconds
              clearable
              size="xs"
              radius="lg"
              disabled={submitting}
              popoverProps={{ withinPortal: true }}
            />
          </Grid.Col>
        </Grid>

        <Text size="xs" fw={800} className="uppercase" mt={4} mb={-6}>
          Guías de la partición
        </Text>

        <Grid gutter="xs">
          <Grid.Col span={{ base: 12, sm: 7 }}>
            <Select
              label="Punto de origen (opc.)"
              placeholder={loadingPuntos ? "Cargando..." : "Seleccione"}
              data={puntosData}
              value={idPuntoOrigen}
              onChange={setIdPuntoOrigen}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={submitting || loadingPuntos}
              rightSection={loadingPuntos ? <Loader size={14} /> : undefined}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 5 }}>
            <TextInput
              label="N° Contacto (opc.)"
              placeholder="Teléfono de referencia"
              value={numeroContacto}
              onChange={(e) => setNumeroContacto(e.currentTarget.value)}
              size="xs"
              radius="lg"
              disabled={submitting}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6 }}>
            <TextInput
              label="Guía Remitente (opc.)"
              placeholder="Ej: T001-000123"
              value={guiaRemitente}
              onChange={(e) =>
                setGuiaRemitente(e.currentTarget.value.toUpperCase())
              }
              size="xs"
              radius="lg"
              disabled={submitting}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6 }}>
            <TextInput
              label="Guía Transportista (opc.)"
              placeholder="Ej: V001-000123"
              value={guiaTransportista}
              onChange={(e) =>
                setGuiaTransportista(e.currentTarget.value.toUpperCase())
              }
              size="xs"
              radius="lg"
              disabled={submitting}
            />
          </Grid.Col>
        </Grid>

        <Text size="xs" fw={800} className="uppercase" mt={4} mb={-6}>
          Vista previa
        </Text>

        <Grid gutter="xs">
          {esPrimeraParticion && (
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3 flex flex-col gap-1.5 h-full">
                <Group justify="space-between" align="center" mb={2}>
                  <Badge color="indigo" variant="light" size="sm">
                    {lote.lote_correlativo}-A
                  </Badge>
                  <Text size="10px" c="dimmed" fw={600} className="uppercase">
                    Hereda del lote
                  </Text>
                </Group>
                <PreviewField
                  label="Vehículo / Carreta"
                  value={[lote.vehiculo_placa, lote.vehiculo_carreta_placa]
                    .filter(Boolean)
                    .join(" / ")}
                />
                <PreviewField
                  label="Empresa"
                  value={lote.empresa_transporte_nombre ?? "—"}
                />
                <PreviewField
                  label="Conductor"
                  value={lote.conductor_nombre ?? "—"}
                />
                <PreviewField
                  label="F. ingreso"
                  value={formatDateTime(lote.fecha_hora_ingreso)}
                />
                <PreviewField
                  label="F. peso inicial"
                  value={formatDateTime(lote.lote_fecha_peso_inicial)}
                />
                <PreviewField
                  label="F. peso final"
                  value={formatDateTime(lote.lote_fecha_peso_final)}
                />
                <PreviewField
                  label="Punto origen"
                  value={lote.punto_origen_direccion ?? "—"}
                />
                <PreviewField label="Guías" value={guiasLote || "—"} />
              </div>
            </Grid.Col>
          )}

          <Grid.Col span={{ base: 12, sm: esPrimeraParticion ? 6 : 12 }}>
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3 flex flex-col gap-1.5 h-full">
              <Group justify="space-between" align="center" mb={2}>
                <Badge color="teal" variant="light" size="sm">
                  {lote.lote_correlativo}-{letraSiguiente}
                </Badge>
                <Text size="10px" c="dimmed" fw={600} className="uppercase">
                  Ingreso ficticio
                </Text>
              </Group>
              <PreviewField
                label="Vehículo / Carreta"
                value={[
                  labelVehiculoForm !== "—" ? labelVehiculoForm : null,
                  labelCarretaForm !== "—" ? labelCarretaForm : null,
                ]
                  .filter(Boolean)
                  .join(" / ")}
              />
              <PreviewField label="Empresa" value={labelEmpresaForm} />
              <PreviewField label="Conductor" value={labelConductorForm} />
              <PreviewField
                label="F. ingreso"
                value={formatDateTime(toDateTimeString(fechaHoraIngreso))}
              />
              <PreviewField
                label="F. peso inicial"
                value={formatDateTime(toDateTimeString(fechaHoraPesoInicial))}
              />
              <PreviewField
                label="F. peso final"
                value={formatDateTime(toDateTimeString(fechaHoraPesoFinal))}
              />
              <PreviewField label="Punto origen" value={labelPuntoForm} />
              <PreviewField label="Guías" value={guiasForm || "—"} />
            </div>
          </Grid.Col>
        </Grid>

        <Group justify="flex-end" mt="sm">
          <Button
            variant="default"
            size="xs"
            radius="lg"
            disabled={submitting}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            color="indigo"
            size="xs"
            radius="lg"
            loading={submitting}
            onClick={() => void handleSubmit()}
          >
            {esPrimeraParticion ? "Crear particiones" : "Crear partición"}
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
