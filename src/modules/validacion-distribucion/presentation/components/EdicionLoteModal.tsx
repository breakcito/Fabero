import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Grid,
  Group,
  Loader,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { DatePickerInput, DateTimePicker } from "@mantine/dates";
import {
  IconAlertCircle,
  IconLock,
  IconPlus,
  IconUserPlus,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { z } from "zod";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { RegistroProveedorMineroSimple } from "../../../../presentation/utils/registro-proveedor-minero-simple";
import { RegistroPlanta } from "../../../plantas-destino/presentation/registro-planta/registro-planta";
import { RegistroPuntoOrigenForm } from "../../../programar-recepcion/presentation/components/registro-punto-origen-form";
import { AuxService } from "../../../../service/auxiliar.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import type {
  PlantaDestinoResponse,
  RES_PuntoLlegadaCliente,
} from "../../../plantas-destino/service/plantas-destino.responses";
import type { RES_PuntoPartidaProveedor } from "../../../proveedores-mineros/service/proveedores.responses";
import { ValidacionDistribucionService } from "../../service/validacion-distribucion.service";
import type { DTO_UpdateLote } from "../../service/validacion-distribucion.requests";
import type {
  RES_LotePendiente,
  RES_PuntoOrigen,
} from "../../service/validacion-distribucion.responses";
import type { RES_Cliente } from "../../../../service/responses/cliente";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import type { RES_Vehiculo } from "../../../../service/responses/vehiculo";
import type { RES_Conductor } from "../../../../service/responses/conductor";
import type { RES_EmpresaTransporte } from "../../../../service/responses/empresa-transporte";
import { TipoProducto } from "../../../../shared/enums/_generic/tipo-producto";
import { TipoMineral } from "../../../../shared/enums/_generic/tipo-mineral";
import { useNotify } from "../../../../hooks/useNotify";

interface Props {
  opened: boolean;
  onClose: () => void;
  lote: RES_LotePendiente;
  onSaved: (actualizado: RES_LotePendiente) => void;
}

const EdicionLoteSchema = z.object({
  id_proveedor_minero: z.string().nullable(),
  id_cliente: z.string().nullable(),
  id_punto_origen: z.string().nullable(),
  guia_remitente: z.string().max(100, "Máximo 100 caracteres."),
  guia_transportista: z.string().max(100, "Máximo 100 caracteres."),
  tipo_producto: z.string().nullable(),
  tipo_mineral: z.string().nullable(),
  numero_contacto: z.string().max(50, "Máximo 50 caracteres."),
  observaciones: z.string().max(2000, "Máximo 2000 caracteres."),
  motivo: z.string().max(500, "Máximo 500 caracteres."),
});

interface FormState {
  id_proveedor_minero: string | null;
  id_cliente: string | null;
  id_punto_origen: string | null;
  guia_remitente: string;
  guia_transportista: string;
  tipo_producto: string | null;
  tipo_mineral: string | null;
  numero_contacto: string;
  observaciones: string;
  fecha_muestreo: Date | null;
  fecha_hora_peso_inicial: Date | null;
  fecha_hora_peso_final: Date | null;
  id_empresa_transporte: string | null;
  id_vehiculo: string | null;
  id_vehiculo_carreta: string | null;
  id_conductor: string | null;
  fecha_hora_ingreso: Date | null;
  motivo: string;
}

const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const d = dayjs(value);
  return d.isValid() ? d.toDate() : null;
};

const toDateOnlyString = (d: Date | null): string | null =>
  d ? dayjs(d).format("YYYY-MM-DD") : null;

const toDateTimeString = (d: Date | null): string | null =>
  d ? dayjs(d).format("YYYY-MM-DD HH:mm:ss") : null;

const buildForm = (l: RES_LotePendiente): FormState => ({
  id_proveedor_minero:
    l.id_proveedor_minero != null ? String(l.id_proveedor_minero) : null,
  id_cliente: l.id_cliente != null ? String(l.id_cliente) : null,
  id_punto_origen: l.id_punto_origen != null ? String(l.id_punto_origen) : null,
  guia_remitente: l.guia_remitente ?? "",
  guia_transportista: l.guia_transportista ?? "",
  tipo_producto: l.tipo_producto ?? null,
  tipo_mineral: l.tipo_mineral ?? null,
  numero_contacto: l.numero_contacto ?? "",
  observaciones: l.observaciones ?? "",
  fecha_muestreo: parseDate(l.fecha_muestreo),
  fecha_hora_peso_inicial: parseDate(l.lote_fecha_peso_inicial),
  fecha_hora_peso_final: parseDate(l.lote_fecha_peso_final),
  id_empresa_transporte:
    l.id_empresa_transporte != null ? String(l.id_empresa_transporte) : null,
  id_vehiculo: l.id_vehiculo != null ? String(l.id_vehiculo) : null,
  id_vehiculo_carreta:
    l.id_vehiculo_carreta != null ? String(l.id_vehiculo_carreta) : null,
  id_conductor: l.id_conductor != null ? String(l.id_conductor) : null,
  fecha_hora_ingreso: parseDate(l.fecha_hora_ingreso),
  motivo: "",
});

export const EdicionLoteModal = ({ opened, onClose, lote, onSaved }: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  const [form, setForm] = useState<FormState>(() => buildForm(lote));
  const [detalle, setDetalle] = useState<RES_LotePendiente>(lote);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [clientes, setClientes] = useState<RES_Cliente[]>([]);
  const [puntosOrigen, setPuntosOrigen] = useState<RES_PuntoOrigen[]>([]);
  const [empresasTransporte, setEmpresasTransporte] = useState<
    RES_EmpresaTransporte[]
  >([]);
  const [vehiculos, setVehiculos] = useState<RES_Vehiculo[]>([]);
  const [conductores, setConductores] = useState<RES_Conductor[]>([]);

  const [loadingProveedores, setLoadingProveedores] = useState(false);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [loadingPuntos, setLoadingPuntos] = useState(false);
  const [loadingEmpresas, setLoadingEmpresas] = useState(false);
  const [loadingVehiculos, setLoadingVehiculos] = useState(false);
  const [loadingConductores, setLoadingConductores] = useState(false);

  const [openProveedorModal, setOpenProveedorModal] = useState(false);
  const [openClienteModal, setOpenClienteModal] = useState(false);
  const [openPuntoOrigenModal, setOpenPuntoOrigenModal] = useState(false);

  const bloqueadoPorValorizacion =
    detalle.esta_valorizado === true ||
    detalle.tiene_valorizacion_viva === true;
  const esParticionadoBalanza = detalle.particionado_desde_balanza === true;
  const esOtrosServicios = detalle.tipo_ingreso === "Otros Servicios";
  const puedeEditarIngresoYGuias =
    !esParticionadoBalanza && detalle.id_recepcion_unidad != null;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  useEffect(() => {
    if (!opened) return;
    setSubmitError(null);
    setErrors({});
    setDetalle(lote);
    setForm(buildForm(lote));

    let active = true;

    setLoadingDetalle(true);
    ValidacionDistribucionService.getLoteDetalle(lote.id_lote_mineral)
      .then((fresh) => {
        if (!active) return;
        setDetalle(fresh);
        setForm(buildForm(fresh));
      })
      .catch(() => {
        if (!active) return;
        notifyError("No se pudo refrescar el detalle del lote.");
      })
      .finally(() => {
        if (active) setLoadingDetalle(false);
      });

    setLoadingProveedores(true);
    AuxService.get_proveedores()
      .then((res) => {
        if (active) setProveedores(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active)
          notifyError("No se pudo cargar el catálogo de proveedores.");
      })
      .finally(() => {
        if (active) setLoadingProveedores(false);
      });

    setLoadingClientes(true);
    AuxService.get_clientes()
      .then((res) => {
        if (active) setClientes(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) notifyError("No se pudo cargar el catálogo de clientes.");
      })
      .finally(() => {
        if (active) setLoadingClientes(false);
      });

    setLoadingEmpresas(true);
    AuxService.get_empresas_transporte()
      .then((data) => {
        if (active) setEmpresasTransporte(data as RES_EmpresaTransporte[]);
      })
      .catch(() => {
        if (active) {
          notifyError(
            "No se pudo cargar el catálogo de empresas de transporte.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingEmpresas(false);
      });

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
  }, [opened, lote.id_lote_mineral]);

  useEffect(() => {
    if (!opened || !puedeEditarIngresoYGuias) {
      setPuntosOrigen([]);
      return;
    }

    let active = true;

    if (esOtrosServicios) {
      if (!form.id_cliente) {
        setPuntosOrigen([]);
        return;
      }
      setLoadingPuntos(true);
      PlantasDestinoService.getPuntosLlegada(Number(form.id_cliente))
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
      if (!form.id_proveedor_minero) {
        setPuntosOrigen([]);
        return;
      }
      const idProv = Number(form.id_proveedor_minero);
      setLoadingPuntos(true);
      ValidacionDistribucionService.getPuntosOrigenProveedor(idProv)
        .then((data) => {
          if (active) setPuntosOrigen(data);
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
    puedeEditarIngresoYGuias,
    esOtrosServicios,
    form.id_proveedor_minero,
    form.id_cliente,
  ]);

  const vehiculosData = useMemo(() => {
    const items = vehiculos
      .filter((v) => !v.es_carreta || Number(v.es_carreta) === 0)
      .map((v) => ({ value: String(v.id_vehiculo), label: v.placa }));

    if (
      form.id_vehiculo &&
      !items.some((i) => i.value === form.id_vehiculo) &&
      detalle.vehiculo_placa
    ) {
      items.unshift({
        value: form.id_vehiculo,
        label: detalle.vehiculo_placa,
      });
    }

    return items;
  }, [vehiculos, form.id_vehiculo, detalle.vehiculo_placa]);

  const carretasData = useMemo(() => {
    const items = vehiculos
      .filter((v) => Number(v.es_carreta) === 1)
      .map((v) => ({ value: String(v.id_vehiculo), label: v.placa }));

    if (
      form.id_vehiculo_carreta &&
      !items.some((i) => i.value === form.id_vehiculo_carreta) &&
      detalle.vehiculo_carreta_placa
    ) {
      items.unshift({
        value: form.id_vehiculo_carreta,
        label: detalle.vehiculo_carreta_placa,
      });
    }

    return items;
  }, [vehiculos, form.id_vehiculo_carreta, detalle.vehiculo_carreta_placa]);

  const proveedoresData = useMemo(() => {
    const items = proveedores.map((p) => ({
      value: String(p.id_proveedor),
      label: p.documento
        ? `${p.razon_social} (${p.documento})`
        : p.razon_social,
    }));

    if (
      form.id_proveedor_minero &&
      !items.some((i) => i.value === form.id_proveedor_minero) &&
      detalle.proveedor_razon_social
    ) {
      items.unshift({
        value: form.id_proveedor_minero,
        label: detalle.proveedor_razon_social,
      });
    }

    return items;
  }, [proveedores, form.id_proveedor_minero, detalle.proveedor_razon_social]);

  const clientesData = useMemo(() => {
    const items = clientes.map((c) => ({
      value: String(c.id_cliente),
      label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
    }));

    if (
      form.id_cliente &&
      !items.some((i) => i.value === form.id_cliente) &&
      detalle.cliente_razon_social
    ) {
      items.unshift({
        value: form.id_cliente,
        label: detalle.cliente_razon_social,
      });
    }

    return items;
  }, [clientes, form.id_cliente, detalle.cliente_razon_social]);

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
      form.id_punto_origen &&
      !items.some((i) => i.value === form.id_punto_origen) &&
      detalle.punto_origen_direccion
    ) {
      items.unshift({
        value: form.id_punto_origen,
        label: detalle.punto_origen_direccion,
      });
    }

    return items;
  }, [puntosOrigen, form.id_punto_origen, detalle.punto_origen_direccion]);

  const empresasData = useMemo(() => {
    const items = empresasTransporte.map((e) => ({
      value: String(e.id_empresa_transporte),
      label: e.ruc ? `${e.razon_social} (${e.ruc})` : e.razon_social,
    }));

    if (
      form.id_empresa_transporte &&
      !items.some((i) => i.value === form.id_empresa_transporte) &&
      detalle.empresa_transporte_nombre
    ) {
      items.unshift({
        value: form.id_empresa_transporte,
        label: detalle.empresa_transporte_nombre,
      });
    }

    return items;
  }, [
    empresasTransporte,
    form.id_empresa_transporte,
    detalle.empresa_transporte_nombre,
  ]);

  const conductoresData = useMemo(() => {
    const items = conductores.map((c) => ({
      value: String(c.id_conductor),
      label: `${c.nombre_completo} (${c.dni})`,
    }));

    if (
      form.id_conductor &&
      !items.some((i) => i.value === form.id_conductor) &&
      detalle.conductor_nombre
    ) {
      items.unshift({
        value: form.id_conductor,
        label: detalle.conductor_nombre,
      });
    }

    return items;
  }, [conductores, form.id_conductor, detalle.conductor_nombre]);

  const handleProveedorChange = (val: string | null) => {
    setForm((prev) => ({
      ...prev,
      id_proveedor_minero: val,
      id_punto_origen:
        val !== prev.id_proveedor_minero ? null : prev.id_punto_origen,
    }));
  };

  const handleClienteChange = (val: string | null) => {
    setForm((prev) => ({
      ...prev,
      id_cliente: val,
      id_punto_origen: val !== prev.id_cliente ? null : prev.id_punto_origen,
    }));
  };

  const handleCreatedProveedor = (nuevo: RES_Proveedor) => {
    setProveedores((prev) => [
      nuevo,
      ...prev.filter((p) => p.id_proveedor !== nuevo.id_proveedor),
    ]);
    handleProveedorChange(String(nuevo.id_proveedor));
    setOpenProveedorModal(false);
  };

  const handleCreatedCliente = (nuevo: PlantaDestinoResponse) => {
    const cliente: RES_Cliente = {
      id: nuevo.id,
      id_cliente: nuevo.id,
      ruc: nuevo.ruc,
      razon_social: nuevo.razon_social,
      direccion: nuevo.direccion,
      telefono: nuevo.telefono,
      correo: nuevo.correo,
      para_venta_mineral: nuevo.para_venta_mineral,
      estado: nuevo.estado,
    };
    setClientes((prev) => [
      cliente,
      ...prev.filter((c) => c.id_cliente !== cliente.id_cliente),
    ]);
    handleClienteChange(String(cliente.id_cliente));
    setOpenClienteModal(false);
  };

  const handlePuntoOrigenCreado = (
    nuevo: RES_PuntoPartidaProveedor | RES_PuntoLlegadaCliente,
  ) => {
    const normalizado: RES_PuntoOrigen = {
      id: nuevo.id,
      id_proveedor: "id_proveedor" in nuevo ? nuevo.id_proveedor : null,
      id_cliente: "id_cliente" in nuevo ? nuevo.id_cliente : null,
      tipo: nuevo.tipo,
      direccion: nuevo.direccion,
      departamento: nuevo.departamento,
      provincia: nuevo.provincia,
      distrito: nuevo.distrito,
      estado: nuevo.estado,
    };
    setPuntosOrigen((prev) => [
      normalizado,
      ...prev.filter((p) => p.id !== normalizado.id),
    ]);
    setField("id_punto_origen", String(normalizado.id));
    setOpenPuntoOrigenModal(false);
  };

  const handleSubmit = async () => {
    if (bloqueadoPorValorizacion) return;
    setSubmitError(null);

    const parsed = EdicionLoteSchema.safeParse({
      id_proveedor_minero: form.id_proveedor_minero,
      id_cliente: form.id_cliente,
      id_punto_origen: form.id_punto_origen,
      guia_remitente: form.guia_remitente,
      guia_transportista: form.guia_transportista,
      tipo_producto: form.tipo_producto,
      tipo_mineral: form.tipo_mineral,
      numero_contacto: form.numero_contacto,
      observaciones: form.observaciones,
      motivo: form.motivo,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    const payload: DTO_UpdateLote = {
      ...(esOtrosServicios
        ? { id_cliente: form.id_cliente ? Number(form.id_cliente) : null }
        : {
            id_proveedor_minero: form.id_proveedor_minero
              ? Number(form.id_proveedor_minero)
              : null,
          }),
      tipo_producto: form.tipo_producto,
      tipo_mineral: form.tipo_mineral,
      observaciones: form.observaciones.trim() || null,
      fecha_muestreo: toDateOnlyString(form.fecha_muestreo),
      fecha_hora_peso_inicial: toDateTimeString(form.fecha_hora_peso_inicial),
      fecha_hora_peso_final: toDateTimeString(form.fecha_hora_peso_final),
      motivo: form.motivo.trim() || null,
    };

    if (puedeEditarIngresoYGuias) {
      payload.id_punto_origen = form.id_punto_origen
        ? Number(form.id_punto_origen)
        : null;
      payload.numero_contacto = form.numero_contacto.trim() || null;
      payload.guia_remitente =
        form.guia_remitente.trim().toUpperCase() || null;
      payload.guia_transportista =
        form.guia_transportista.trim().toUpperCase() || null;
      payload.recepcion = {
        id_empresa_transporte: form.id_empresa_transporte
          ? Number(form.id_empresa_transporte)
          : null,
        id_vehiculo: form.id_vehiculo ? Number(form.id_vehiculo) : null,
        id_vehiculo_carreta: form.id_vehiculo_carreta
          ? Number(form.id_vehiculo_carreta)
          : null,
        id_conductor: form.id_conductor ? Number(form.id_conductor) : null,
        fecha_hora_ingreso: toDateTimeString(form.fecha_hora_ingreso),
      };
    }

    setSubmitting(true);
    try {
      const actualizado = await ValidacionDistribucionService.updateLote(
        lote.id_lote_mineral,
        payload,
      );
      notifySuccess("Lote actualizado correctamente.");
      onSaved(actualizado);
      onClose();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      const msg =
        axiosErr?.response?.data?.message ?? "No se pudo actualizar el lote.";
      setSubmitError(msg);
      notifyError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const disabledForm = bloqueadoPorValorizacion || loadingDetalle || submitting;

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={onClose}
        title={`Editar lote ${detalle.lote_correlativo}`}
        size="lg"
        validateClose
        rightSection={
          <Group gap="xs">
            <Text size="xs" fw={700} className="uppercase">
              Ticket: {detalle.ticket_correlativo ?? "—"}
            </Text>
          {loadingDetalle && <Loader size={12} />}
        </Group>
      }
    >
      <Stack gap="xs">
        {bloqueadoPorValorizacion && (
          <Alert
            color="yellow"
            variant="light"
            icon={<IconLock size={16} />}
            title="Edición bloqueada"
          >
            Este lote está valorizado o tiene una propuesta de valorización
            activa, por lo que no se puede editar.
          </Alert>
        )}

        {submitError && (
          <Alert
            color="red"
            variant="light"
            icon={<IconAlertCircle size={16} />}
          >
            {submitError}
          </Alert>
        )}

        <Grid gutter="xs">
          <Grid.Col span={{ base: 12, sm: 6 }}>
            {esOtrosServicios ? (
              <Group align="flex-end" gap="xs" wrap="nowrap">
                <Select
                  style={{ flex: 1 }}
                  label="Cliente"
                  placeholder={loadingClientes ? "Cargando..." : "Seleccione"}
                  data={clientesData}
                  value={form.id_cliente}
                  onChange={handleClienteChange}
                  searchable
                  clearable
                  size="xs"
                  radius="lg"
                  disabled={disabledForm || loadingClientes}
                  rightSection={
                    loadingClientes ? <Loader size={16} /> : undefined
                  }
                  comboboxProps={{ withinPortal: true }}
                />
                <Tooltip label="Nuevo cliente" withArrow>
                  <ActionIcon
                    color="indigo"
                    size="input-xs"
                    radius="lg"
                    onClick={() => setOpenClienteModal(true)}
                    disabled={disabledForm}
                  >
                    <IconUserPlus size={14} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            ) : (
              <Group align="flex-end" gap="xs" wrap="nowrap">
                <Select
                  style={{ flex: 1 }}
                  label="Proveedor minero"
                  placeholder={
                    loadingProveedores ? "Cargando..." : "Seleccione"
                  }
                  data={proveedoresData}
                  value={form.id_proveedor_minero}
                  onChange={handleProveedorChange}
                  searchable
                  clearable
                  size="xs"
                  radius="lg"
                  disabled={disabledForm || loadingProveedores}
                  rightSection={
                    loadingProveedores ? <Loader size={16} /> : undefined
                  }
                  comboboxProps={{ withinPortal: true }}
                />
                <Tooltip label="Nuevo proveedor" withArrow>
                  <ActionIcon
                    color="indigo"
                    size="input-xs"
                    radius="lg"
                    onClick={() => setOpenProveedorModal(true)}
                    disabled={disabledForm}
                  >
                    <IconUserPlus size={14} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            )}
          </Grid.Col>

          {puedeEditarIngresoYGuias && (
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Group align="flex-end" gap="xs" wrap="nowrap">
                <Select
                  style={{ flex: 1 }}
                  label="Punto de origen"
                  placeholder={
                    loadingPuntos
                      ? "Cargando..."
                      : esOtrosServicios
                        ? !form.id_cliente
                          ? "Seleccione un cliente primero"
                          : "Seleccione"
                        : !form.id_proveedor_minero
                          ? "Seleccione un proveedor primero"
                          : "Seleccione"
                  }
                  data={puntosData}
                  value={form.id_punto_origen}
                  onChange={(v) => setField("id_punto_origen", v)}
                  searchable
                  clearable
                  size="xs"
                  radius="lg"
                  disabled={
                    disabledForm ||
                    loadingPuntos ||
                    (esOtrosServicios
                      ? !form.id_cliente
                      : !form.id_proveedor_minero)
                  }
                  rightSection={loadingPuntos ? <Loader size={16} /> : undefined}
                  comboboxProps={{ withinPortal: true }}
                />
                {((esOtrosServicios && form.id_cliente) ||
                  (!esOtrosServicios && form.id_proveedor_minero)) && (
                  <Tooltip label="Nuevo punto de origen" withArrow>
                    <ActionIcon
                      color="indigo"
                      variant="light"
                      size="input-xs"
                      radius="lg"
                      onClick={() => setOpenPuntoOrigenModal(true)}
                      disabled={disabledForm}
                    >
                      <IconPlus size={14} />
                    </ActionIcon>
                  </Tooltip>
                )}
              </Group>
            </Grid.Col>
          )}

          <Grid.Col span={{ base: 12, sm: puedeEditarIngresoYGuias ? 4 : 6 }}>
            <Select
              label="Tipo de producto"
              placeholder="Seleccione"
              data={Object.values(TipoProducto)}
              value={form.tipo_producto}
              onChange={(v) => setField("tipo_producto", v)}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={disabledForm}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: puedeEditarIngresoYGuias ? 4 : 6 }}>
            <Select
              label="Tipo de mineral"
              placeholder="Seleccione"
              data={Object.values(TipoMineral)}
              value={form.tipo_mineral}
              onChange={(v) => setField("tipo_mineral", v)}
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={disabledForm}
              comboboxProps={{ withinPortal: true }}
            />
          </Grid.Col>

          {puedeEditarIngresoYGuias && (
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput
                label="Número de contacto"
                placeholder="Ej. 999888777"
                value={form.numero_contacto}
                onChange={(e) =>
                  setField("numero_contacto", e.currentTarget.value)
                }
                error={errors.numero_contacto}
                size="xs"
                radius="lg"
                disabled={disabledForm}
              />
            </Grid.Col>
          )}

          {puedeEditarIngresoYGuias && (
            <>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput
                  label="Guía remitente"
                  placeholder="Ej: T001-000123"
                  value={form.guia_remitente}
                  onChange={(e) =>
                    setField(
                      "guia_remitente",
                      e.currentTarget.value.toUpperCase(),
                    )
                  }
                  error={errors.guia_remitente}
                  size="xs"
                  radius="lg"
                  disabled={disabledForm}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput
                  label="Guía transportista"
                  placeholder="Ej: V001-000123"
                  value={form.guia_transportista}
                  onChange={(e) =>
                    setField(
                      "guia_transportista",
                      e.currentTarget.value.toUpperCase(),
                    )
                  }
                  error={errors.guia_transportista}
                  size="xs"
                  radius="lg"
                  disabled={disabledForm}
                />
              </Grid.Col>
            </>
          )}

          <Grid.Col span={{ base: 12, sm: 4 }}>
            <DatePickerInput
              label="Fecha de muestreo"
              placeholder="Seleccione fecha"
              value={form.fecha_muestreo}
              onChange={(v) =>
                setField("fecha_muestreo", v ? new Date(v) : null)
              }
              valueFormat="DD/MM/YYYY"
              clearable
              size="xs"
              radius="lg"
              disabled={disabledForm}
              popoverProps={{ withinPortal: true }}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 4 }}>
            <DateTimePicker
              label="Fecha/hora peso inicial"
              value={form.fecha_hora_peso_inicial}
              onChange={(v) =>
                setField("fecha_hora_peso_inicial", v ? new Date(v) : null)
              }
              valueFormat="DD/MM/YYYY HH:mm:ss"
              withSeconds
              clearable
              size="xs"
              radius="lg"
              disabled={disabledForm}
              popoverProps={{ withinPortal: true }}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 4 }}>
            <DateTimePicker
              label="Fecha/hora peso final"
              value={form.fecha_hora_peso_final}
              onChange={(v) =>
                setField("fecha_hora_peso_final", v ? new Date(v) : null)
              }
              valueFormat="DD/MM/YYYY HH:mm:ss"
              withSeconds
              clearable
              size="xs"
              radius="lg"
              disabled={disabledForm}
              popoverProps={{ withinPortal: true }}
            />
          </Grid.Col>

          <Grid.Col span={12}>
            <Textarea
              label="Observaciones"
              placeholder="Observaciones del lote"
              value={form.observaciones}
              onChange={(e) => setField("observaciones", e.currentTarget.value)}
              error={errors.observaciones}
              autosize
              minRows={2}
              maxRows={4}
              size="xs"
              radius="lg"
              disabled={disabledForm}
            />
          </Grid.Col>
        </Grid>

        <Text size="xs" fw={800} className="uppercase relative" mt={8} mb={-4}>
          Datos de transporte
        </Text>

        {!puedeEditarIngresoYGuias ? (
          <Text size="xs" c="dimmed">
            Este lote fue particionado desde balanza. Los datos de vehículo y
            guías se editan en cada partición.
          </Text>
        ) : (
          <Grid gutter="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Empresa de transporte"
                placeholder={loadingEmpresas ? "Cargando..." : "Seleccione"}
                data={empresasData}
                value={form.id_empresa_transporte}
                onChange={(v) => setField("id_empresa_transporte", v)}
                searchable
                clearable
                size="xs"
                radius="lg"
                disabled={disabledForm || loadingEmpresas}
                rightSection={
                  loadingEmpresas ? <Loader size={16} /> : undefined
                }
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Conductor"
                placeholder={loadingConductores ? "Cargando..." : "Seleccione"}
                data={conductoresData}
                value={form.id_conductor}
                onChange={(v) => setField("id_conductor", v)}
                searchable
                clearable
                size="xs"
                radius="lg"
                disabled={disabledForm || loadingConductores}
                rightSection={
                  loadingConductores ? <Loader size={16} /> : undefined
                }
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, sm: 4 }}>
              <Select
                label="Vehículo"
                placeholder={loadingVehiculos ? "Cargando..." : "Seleccione"}
                data={vehiculosData}
                value={form.id_vehiculo}
                onChange={(v) => setField("id_vehiculo", v)}
                searchable
                clearable
                size="xs"
                radius="lg"
                disabled={disabledForm || loadingVehiculos}
                rightSection={
                  loadingVehiculos ? <Loader size={16} /> : undefined
                }
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, sm: 4 }}>
              <Select
                label="Carreta (opcional)"
                placeholder={loadingVehiculos ? "Cargando..." : "Seleccione"}
                data={carretasData}
                value={form.id_vehiculo_carreta}
                onChange={(v) => setField("id_vehiculo_carreta", v)}
                searchable
                clearable
                size="xs"
                radius="lg"
                disabled={disabledForm || loadingVehiculos}
                rightSection={
                  loadingVehiculos ? <Loader size={16} /> : undefined
                }
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, sm: 4 }}>
              <DateTimePicker
                label="Fecha/hora ingreso"
                value={form.fecha_hora_ingreso}
                onChange={(v) =>
                  setField("fecha_hora_ingreso", v ? new Date(v) : null)
                }
                valueFormat="DD/MM/YYYY HH:mm:ss"
                withSeconds
                clearable
                size="xs"
                radius="lg"
                disabled={disabledForm}
                popoverProps={{ withinPortal: true }}
              />
            </Grid.Col>
          </Grid>
        )}

        <Textarea
          label="Motivo de edición (opcional)"
          placeholder="Describe brevemente el motivo del cambio para auditoría"
          value={form.motivo}
          onChange={(e) => setField("motivo", e.currentTarget.value)}
          error={errors.motivo}
          autosize
          minRows={1}
          maxRows={3}
          size="xs"
          radius="lg"
          disabled={disabledForm}
        />

        <Group justify="flex-end" mt="sm">
          <Button
            variant="default"
            onClick={onClose}
            size="xs"
            radius="lg"
            disabled={submitting}
          >
            Cancelar
          </Button>
          <Button
            color="indigo"
            onClick={() => void handleSubmit()}
            loading={submitting}
            disabled={disabledForm}
            size="xs"
            radius="lg"
          >
            Guardar cambios
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>

      <ModalEstandar
        opened={openProveedorModal}
        close={() => setOpenProveedorModal(false)}
        title="Registrar proveedor minero"
        size="lg"
        zIndex={1200}
      >
        <RegistroProveedorMineroSimple
          onCancel={() => setOpenProveedorModal(false)}
          onSuccess={handleCreatedProveedor}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openClienteModal}
        close={() => setOpenClienteModal(false)}
        title="Registrar nuevo cliente"
        size="lg"
        zIndex={1200}
      >
        <RegistroPlanta
          onCancel={() => setOpenClienteModal(false)}
          onSuccess={handleCreatedCliente}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openPuntoOrigenModal}
        close={() => setOpenPuntoOrigenModal(false)}
        title="Registrar punto de origen"
        size="md"
        zIndex={1200}
      >
        {!esOtrosServicios && form.id_proveedor_minero && (
          <RegistroPuntoOrigenForm
            idProveedor={Number(form.id_proveedor_minero)}
            onCancel={() => setOpenPuntoOrigenModal(false)}
            onSuccess={handlePuntoOrigenCreado}
          />
        )}
        {esOtrosServicios && form.id_cliente && (
          <RegistroPuntoOrigenForm
            idCliente={Number(form.id_cliente)}
            onCancel={() => setOpenPuntoOrigenModal(false)}
            onSuccess={handlePuntoOrigenCreado}
          />
        )}
      </ModalEstandar>
    </>
  );
};
