import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { AuxService } from "../../../../service/auxiliar.service";
import type { RES_Cliente } from "../../../../service/responses/cliente";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import { useNotify } from "../../../../hooks/useNotify";
import { RecepcionMineralService } from "../../service/recepcion-mineral.service";
import type {
  DTO_ActualizarTipoIngreso,
  DTO_AsignacionLoteCambioTipo,
} from "../../service/recepcion-mineral.requests";
import type {
  LoteOParticionEnUnidad,
  RES_DespachoDisponible,
  RecepcionMineralResponse,
} from "../../service/recepcion-mineral.responses";

type TipoIngresoValue = DTO_ActualizarTipoIngreso["tipo_ingreso"];

interface LoteUnicoItem {
  id_lote_mineral: number;
  correlativo: string;
  esParticion: boolean;
  id_proveedor_actual: number | null;
  id_cliente_actual: number | null;
}

interface ModalCambiarTipoIngresoProps {
  opened: boolean;
  onClose: () => void;
  ru: RecepcionMineralResponse;
  tipoDestinoInicial: TipoIngresoValue;
  /** Permite elegir otro tipo de destino dentro del modal (ej. desde tarjeta de despacho). */
  permitirCambiarTipoDestino?: boolean;
  /** Lotes y particiones actualmente mostrados en la unidad. */
  itemsUnidad?: LoteOParticionEnUnidad[];
  onConfirm: (
    idRecepcion: number,
    tipoIngreso: TipoIngresoValue,
    idDespacho: number | null,
    asignacionesLotes?: DTO_AsignacionLoteCambioTipo[],
  ) => Promise<boolean>;
}

const formatPlaca = (val: string): string => {
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
};

const deduplicarLotes = (items: LoteOParticionEnUnidad[]): LoteUnicoItem[] => {
  const mapa = new Map<number, LoteUnicoItem>();

  for (const item of items) {
    if (item.tipo === "LOTE") {
      const id = item.lote.id;
      if (!mapa.has(id)) {
        mapa.set(id, {
          id_lote_mineral: id,
          correlativo: item.lote.correlativo,
          esParticion: false,
          id_proveedor_actual: item.lote.id_proveedor_minero ?? null,
          id_cliente_actual: item.lote.id_cliente ?? null,
        });
      }
    } else {
      const id = item.particion.id_lote_mineral;
      if (!mapa.has(id)) {
        mapa.set(id, {
          id_lote_mineral: id,
          correlativo:
            item.particion.lote_correlativo ?? item.particion.correlativo,
          esParticion: true,
          id_proveedor_actual: item.particion.id_proveedor_minero ?? null,
          id_cliente_actual: null,
        });
      }
    }
  }

  return Array.from(mapa.values());
};

export const ModalCambiarTipoIngreso = ({
  opened,
  onClose,
  ru,
  tipoDestinoInicial,
  permitirCambiarTipoDestino = false,
  itemsUnidad = [],
  onConfirm,
}: ModalCambiarTipoIngresoProps) => {
  const { notifyError } = useNotify();

  const [tipoDestino, setTipoDestino] =
    useState<TipoIngresoValue>(tipoDestinoInicial);
  const [idDespachoSel, setIdDespachoSel] = useState<string | null>(
    ru.id_despacho ? String(ru.id_despacho) : null,
  );
  const [asignaciones, setAsignaciones] = useState<
    Record<number, string | null>
  >({});
  const [entidadMasiva, setEntidadMasiva] = useState<string | null>(null);

  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [clientes, setClientes] = useState<RES_Cliente[]>([]);
  const [despachos, setDespachos] = useState<RES_DespachoDisponible[]>([]);

  const [loadingProveedores, setLoadingProveedores] = useState(false);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [loadingDespachos, setLoadingDespachos] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const lotesUnicos = useMemo(
    () => deduplicarLotes(itemsUnidad),
    [itemsUnidad],
  );
  const tieneLotes = lotesUnicos.length > 0;
  const cambiaTipo = (ru.tipo_ingreso || "") !== tipoDestino;

  const requiereReasignarProveedores =
    tieneLotes && cambiaTipo && tipoDestino === "Recepción de Mineral";
  const requiereReasignarClientes =
    tieneLotes && cambiaTipo && tipoDestino === "Otros Servicios";
  const requiereDespacho = tipoDestino === "Despacho de Mineral";

  useEffect(() => {
    if (!opened) return;
    setTipoDestino(tipoDestinoInicial);
    setIdDespachoSel(ru.id_despacho ? String(ru.id_despacho) : null);
    setEntidadMasiva(null);
    setAsignaciones({});
  }, [opened, tipoDestinoInicial, ru.id_despacho]);

  useEffect(() => {
    if (!opened) return;
    setEntidadMasiva(null);

    if (tipoDestino === "Recepción de Mineral" && tieneLotes) {
      const init: Record<number, string | null> = {};
      for (const l of lotesUnicos) {
        init[l.id_lote_mineral] = l.id_proveedor_actual
          ? String(l.id_proveedor_actual)
          : null;
      }
      setAsignaciones(init);
    } else if (tipoDestino === "Otros Servicios" && tieneLotes) {
      const init: Record<number, string | null> = {};
      for (const l of lotesUnicos) {
        init[l.id_lote_mineral] = l.id_cliente_actual
          ? String(l.id_cliente_actual)
          : null;
      }
      setAsignaciones(init);
    } else {
      setAsignaciones({});
    }
  }, [opened, tipoDestino, tieneLotes, lotesUnicos]);

  useEffect(() => {
    if (!opened || !requiereReasignarProveedores) return;
    let cancelado = false;
    setLoadingProveedores(true);
    void AuxService.get_proveedores()
      .then((res) => {
        if (!cancelado) setProveedores(res.data ?? []);
      })
      .catch(() => {
        if (!cancelado) notifyError("No se pudieron cargar los proveedores.");
      })
      .finally(() => {
        if (!cancelado) setLoadingProveedores(false);
      });
    return () => {
      cancelado = true;
    };
  }, [opened, requiereReasignarProveedores, notifyError]);

  useEffect(() => {
    if (!opened || !requiereReasignarClientes) return;
    let cancelado = false;
    setLoadingClientes(true);
    void AuxService.get_clientes()
      .then((res) => {
        if (!cancelado) setClientes(res.data ?? []);
      })
      .catch(() => {
        if (!cancelado) notifyError("No se pudieron cargar los clientes.");
      })
      .finally(() => {
        if (!cancelado) setLoadingClientes(false);
      });
    return () => {
      cancelado = true;
    };
  }, [opened, requiereReasignarClientes, notifyError]);

  useEffect(() => {
    if (!opened || !requiereDespacho) return;
    let cancelado = false;
    setLoadingDespachos(true);
    void RecepcionMineralService.get_despachos_disponibles()
      .then((data) => {
        if (!cancelado) setDespachos(data ?? []);
      })
      .catch(() => {
        if (!cancelado) {
          notifyError("No se pudieron cargar los despachos disponibles.");
        }
      })
      .finally(() => {
        if (!cancelado) setLoadingDespachos(false);
      });
    return () => {
      cancelado = true;
    };
  }, [opened, requiereDespacho, notifyError]);

  const opcionesProveedores = useMemo(
    () =>
      proveedores.map((p) => ({
        value: String(p.id_proveedor),
        label: p.documento
          ? `${p.razon_social} (${p.documento})`
          : p.razon_social,
      })),
    [proveedores],
  );

  const opcionesClientesAgrupadas = useMemo(() => {
    const soloServicios = clientes
      .filter((c) => !c.para_venta_mineral)
      .map((c) => ({
        value: String(c.id_cliente),
        label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
      }));
    const ventaMineral = clientes
      .filter((c) => c.para_venta_mineral)
      .map((c) => ({
        value: String(c.id_cliente),
        label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
      }));

    const grupos: {
      group: string;
      items: { value: string; label: string }[];
    }[] = [];
    if (soloServicios.length > 0) {
      grupos.push({
        group: "Clientes de servicios",
        items: soloServicios,
      });
    }
    if (ventaMineral.length > 0) {
      grupos.push({
        group: "Clientes (también venta de mineral)",
        items: ventaMineral,
      });
    }
    return grupos;
  }, [clientes]);

  const opcionesDespachos = useMemo(
    () =>
      despachos.map((d) => ({
        value: String(d.id),
        label: `${d.correlativo} · ${d.cliente_razon_social ?? "Sin cliente"}`,
      })),
    [despachos],
  );

  const handleAplicarATodos = () => {
    if (!entidadMasiva) return;
    const siguiente: Record<number, string | null> = {};
    for (const l of lotesUnicos) {
      siguiente[l.id_lote_mineral] = entidadMasiva;
    }
    setAsignaciones(siguiente);
  };

  const todosAsignados =
    (!requiereReasignarProveedores && !requiereReasignarClientes) ||
    lotesUnicos.every((l) => Boolean(asignaciones[l.id_lote_mineral]));

  const puedeConfirmar =
    !submitting &&
    (!requiereDespacho || Boolean(idDespachoSel)) &&
    todosAsignados &&
    !(
      (requiereReasignarProveedores && loadingProveedores) ||
      (requiereReasignarClientes && loadingClientes) ||
      (requiereDespacho && loadingDespachos)
    );

  const handleGuardar = async () => {
    if (requiereDespacho && !idDespachoSel) {
      notifyError("Debe seleccionar un despacho disponible.");
      return;
    }

    let payloadAsignaciones: DTO_AsignacionLoteCambioTipo[] | undefined;
    if (requiereReasignarProveedores) {
      if (!todosAsignados) {
        notifyError("Asigne un proveedor a cada lote antes de confirmar.");
        return;
      }
      payloadAsignaciones = lotesUnicos.map((l) => ({
        id_lote_mineral: l.id_lote_mineral,
        id_proveedor_minero: Number(asignaciones[l.id_lote_mineral]),
      }));
    } else if (requiereReasignarClientes) {
      if (!todosAsignados) {
        notifyError("Asigne un cliente a cada lote antes de confirmar.");
        return;
      }
      payloadAsignaciones = lotesUnicos.map((l) => ({
        id_lote_mineral: l.id_lote_mineral,
        id_cliente: Number(asignaciones[l.id_lote_mineral]),
      }));
    }

    setSubmitting(true);
    try {
      const ok = await onConfirm(
        ru.id,
        tipoDestino,
        requiereDespacho ? Number(idDespachoSel) : null,
        payloadAsignaciones,
      );
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const esProveedor = requiereReasignarProveedores;
  const etiquetaEntidad = esProveedor ? "Proveedor" : "Cliente";
  const cargandoCatalogo = esProveedor ? loadingProveedores : loadingClientes;

  return (
    <ModalEstandar
      opened={opened}
      close={() => {
        if (!submitting) onClose();
      }}
      closeOnClickOutside={!submitting}
      closeOnEscape={!submitting}
      withCloseButton={!submitting}
      title={`Cambiar tipo de ingreso — ${formatPlaca(ru.vehiculo_placa || "")}`}
      size={
        requiereReasignarProveedores || requiereReasignarClientes ? "lg" : "sm"
      }
    >
      <Stack gap="sm">
        <Group gap="xs" align="center">
          <Text size="xs" c="dimmed">
            Actual:
          </Text>
          <Badge size="xs" variant="light" color="gray">
            {ru.tipo_ingreso || "Sin asignar"}
          </Badge>
          <Text size="xs" c="dimmed">
            →
          </Text>
          <Badge size="xs" variant="filled" color="indigo">
            {tipoDestino}
          </Badge>
        </Group>

        {permitirCambiarTipoDestino && (
          <Select
            label="Nuevo tipo de ingreso"
            size="xs"
            radius="lg"
            allowDeselect={false}
            disabled={submitting}
            data={[
              "Recepción de Mineral",
              "Despacho de Mineral",
              "Otros Servicios",
            ]}
            value={tipoDestino}
            onChange={(val) => {
              if (val) setTipoDestino(val as TipoIngresoValue);
            }}
            comboboxProps={{ withinPortal: true }}
          />
        )}

        {cambiaTipo && (
          <Alert
            color="yellow"
            variant="light"
            radius="md"
            icon={<IconAlertTriangle size={16} />}
            title="Limpieza automática de vínculos y guías"
          >
            <Text size="xs">
              Al confirmar se eliminarán los registros previos de proveedores y
              clientes de esta recepción, y en sus guías se limpiarán el emisor,
              punto de origen/destino, concesión y motivo de traslado para que
              puedan completarse según el nuevo tipo de ingreso.
            </Text>
          </Alert>
        )}

        {requiereDespacho && (
          <Select
            label="Despacho disponible"
            placeholder={
              loadingDespachos
                ? "Cargando despachos..."
                : opcionesDespachos.length === 0
                  ? "Sin despachos disponibles"
                  : "Seleccione el despacho asociado"
            }
            searchable
            size="xs"
            radius="lg"
            disabled={loadingDespachos || submitting}
            rightSection={loadingDespachos ? <Loader size={14} /> : undefined}
            data={opcionesDespachos}
            value={idDespachoSel}
            onChange={setIdDespachoSel}
            comboboxProps={{ withinPortal: true }}
          />
        )}

        {(requiereReasignarProveedores || requiereReasignarClientes) && (
          <Stack gap="xs">
            <Paper withBorder p="xs" radius="md">
              <Group align="flex-end" gap="xs" wrap="nowrap">
                <Select
                  style={{ flex: 1 }}
                  label={`Aplicar mismo ${etiquetaEntidad.toLowerCase()} a todos los lotes`}
                  placeholder={
                    cargandoCatalogo
                      ? `Cargando ${etiquetaEntidad.toLowerCase()}s...`
                      : `Seleccione ${etiquetaEntidad.toLowerCase()}`
                  }
                  searchable
                  clearable
                  size="xs"
                  radius="lg"
                  disabled={cargandoCatalogo || submitting}
                  rightSection={
                    cargandoCatalogo ? <Loader size={14} /> : undefined
                  }
                  data={
                    esProveedor
                      ? opcionesProveedores
                      : opcionesClientesAgrupadas
                  }
                  value={entidadMasiva}
                  onChange={setEntidadMasiva}
                  comboboxProps={{ withinPortal: true }}
                />
                <Button
                  size="xs"
                  radius="lg"
                  variant="light"
                  color="indigo"
                  leftSection={<IconCheck size={14} />}
                  disabled={!entidadMasiva || cargandoCatalogo || submitting}
                  onClick={handleAplicarATodos}
                >
                  Aplicar a todos
                </Button>
              </Group>
            </Paper>

            <Divider
              label={`Asignación por lote (${lotesUnicos.length})`}
              labelPosition="left"
            />

            <ScrollArea.Autosize mah={280} offsetScrollbars>
              <Stack gap="xs">
                {lotesUnicos.map((lote) => (
                  <Paper key={lote.id_lote_mineral} withBorder p="xs" radius="md">
                    <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                      <Group gap={6} style={{ minWidth: 150 }}>
                        <Badge
                          size="xs"
                          variant="light"
                          color={lote.esParticion ? "violet" : "blue"}
                        >
                          {lote.esParticion ? "PARTICIÓN" : "LOTE"}
                        </Badge>
                        <Text size="xs" fw={600}>
                          {lote.correlativo}
                        </Text>
                      </Group>
                      <Select
                        style={{ flex: 1 }}
                        placeholder={`Seleccione ${etiquetaEntidad.toLowerCase()}`}
                        searchable
                        size="xs"
                        radius="lg"
                        disabled={cargandoCatalogo || submitting}
                        rightSection={
                          cargandoCatalogo ? <Loader size={14} /> : undefined
                        }
                        data={
                          esProveedor
                            ? opcionesProveedores
                            : opcionesClientesAgrupadas
                        }
                        value={asignaciones[lote.id_lote_mineral] ?? null}
                        onChange={(val) =>
                          setAsignaciones((prev) => ({
                            ...prev,
                            [lote.id_lote_mineral]: val,
                          }))
                        }
                        comboboxProps={{ withinPortal: true }}
                      />
                    </Group>
                  </Paper>
                ))}
              </Stack>
            </ScrollArea.Autosize>
          </Stack>
        )}

        <Group justify="flex-end" gap="xs" mt="xs">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            disabled={submitting}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            size="xs"
            radius="lg"
            color="indigo"
            loading={submitting}
            disabled={!puedeConfirmar}
            onClick={() => void handleGuardar()}
          >
            Confirmar cambio
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
