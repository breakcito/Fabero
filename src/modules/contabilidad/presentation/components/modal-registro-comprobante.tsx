import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Alert,
  Button,
  Grid,
  Group,
  Loader,
  NumberInput,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { IconAlertCircle } from "@tabler/icons-react";
import dayjs from "dayjs";
import { z } from "zod";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { AuxService } from "../../../../service/auxiliar.service";
import { useNotify } from "../../../../hooks/useNotify";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import type { REQ_CrearComprobante } from "../../service/contabilidad-compra.requests";

const comprobanteSchema = z.object({
  id_valorizacion_compra: z
    .number({ message: "Seleccione una valorización." })
    .min(1),
  serie: z.string().trim().min(1, "La serie es obligatoria."),
  numero: z.string().trim().min(1, "El número es obligatorio."),
  fecha_emision: z.string().min(10, "La fecha de emisión es obligatoria."),
  porcentaje_igv: z.number().min(0).max(1),
  porcentaje_detraccion: z.number().min(0).max(1),
});

/**
 * Serializa la fecha de emisión usando dayjs (la misma lib que usa internamente
 * el DateInput de Mantine v8), evitando los desfases de zona horaria que se
 * producen al extraer año/mes/día con los getters nativos del Date.
 */
const toDateString = (value: unknown): string => {
  if (!value) return "";
  const d = dayjs(value as Date | string);
  if (!d.isValid()) return "";
  return d.format("YYYY-MM-DD");
};

/**
 * Formatea un importe en moneda operativa (USD) con separador de miles.
 */
const formatMoneda = (valor: number): string =>
  Number(valor || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

interface ModalRegistroComprobanteProps {
  opened: boolean;
  onClose: () => void;
  proveedores: RES_Proveedor[];
  loadingProveedores: boolean;
  submitting: boolean;
  onSubmit: (payload: REQ_CrearComprobante) => Promise<boolean>;
}

export const ModalRegistroComprobante = ({
  opened,
  onClose,
  proveedores,
  loadingProveedores,
  submitting,
  onSubmit,
}: ModalRegistroComprobanteProps) => {
  const { notifyError } = useNotify();

  const [idProveedor, setIdProveedor] = useState<string | null>(null);
  const [valorizaciones, setValorizaciones] = useState<
    Array<{
      id: number;
      numero_correlativo: string;
      correlativo: string;
      id_cuenta_bancaria: number | null;
      monto_penalidad: number;
      monto_flete: number;
      total_dolares: number;
      total_dolares_sin_descuento?: number;
      monto_anticipos: number;
    }>
  >([]);
  const [loadingValorizaciones, setLoadingValorizaciones] = useState(false);
  const [idValorizacion, setIdValorizacion] = useState<string | null>(null);

  const [serie, setSerie] = useState("");
  const [numero, setNumero] = useState("");
  const [fechaEmision, setFechaEmision] = useState<Date | null>(new Date());
  const [porcentajeIgv, setPorcentajeIgv] = useState<number | string>(18);
  const [porcentajeDetraccion, setPorcentajeDetraccion] = useState<
    number | string
  >(10);
  const [metodoPago, setMetodoPago] = useState<string>("Transferencia");
  const [condicionPago, setCondicionPago] = useState<"contado" | "credito">(
    "credito",
  );
  const [plazoCredito, setPlazoCredito] = useState<number | string>(15);
  const [plazoCreditoPeriodo, setPlazoCreditoPeriodo] =
    useState<string>("Días");
  const [totalCuotas, setTotalCuotas] = useState<number | string>(1);
  const [evidencias, setEvidencias] = useState<File[]>([]);

  /** Tipo de cambio REGISTRADO para la fecha de emisión (trazabilidad). */
  const [tipoCambio, setTipoCambio] = useState<{
    id: number;
    valor_venta: number;
  } | null>(null);
  /** Valor del tipo de cambio APLICADO al comprobante (editable por el operador). */
  const [valorTipoCambio, setValorTipoCambio] = useState<number | string>("");
  const [loadingTipoCambio, setLoadingTipoCambio] = useState(false);

  const fechaEmisionStr = toDateString(fechaEmision);

  useEffect(() => {
    if (!opened) return;
    queueMicrotask(() => {
      setIdProveedor(null);
      setIdValorizacion(null);
      setValorizaciones([]);
      setSerie("");
      setNumero("");
      setFechaEmision(new Date());
      setPorcentajeIgv(18);
      setPorcentajeDetraccion(10);
      setMetodoPago("Transferencia");
      setCondicionPago("credito");
      setPlazoCredito(15);
      setPlazoCreditoPeriodo("Días");
      setTotalCuotas(1);
      setEvidencias([]);
      setTipoCambio(null);
      setValorTipoCambio("");
    });
  }, [opened]);

  useEffect(() => {
    if (idProveedor) {
      queueMicrotask(() => setLoadingValorizaciones(true));
      AuxService.get_valorizaciones_aprobadas_por_proveedor(Number(idProveedor))
        .then((res) => {
          if (res.success && res.data) {
            setValorizaciones(res.data);
          } else {
            setValorizaciones([]);
          }
        })
        .catch((e) => console.error("Error valorizaciones:", e))
        .finally(() => setLoadingValorizaciones(false));
    } else {
      queueMicrotask(() => {
        setValorizaciones([]);
        setIdValorizacion(null);
      });
    }
  }, [idProveedor]);

  /**
   * Lookup del Tipo de Cambio por la fecha_emision.
   * - Se dispara al abrir el modal (opened=true) o al cambiar la fecha.
   * - Usa un token de cancelación para evitar race conditions al cambiar rápido la fecha.
   * - El TC registrado se conserva para trazabilidad; el valor aplicado al
   *   comprobante se autocompleta y puede ser ajustado por el operador.
   */
  const consultarTipoCambio = useCallback((fechaStr: string) => {
    if (!fechaStr) {
      queueMicrotask(() => {
        setTipoCambio(null);
        setValorTipoCambio("");
      });
      return;
    }
    queueMicrotask(() => setLoadingTipoCambio(true));
    let cancelled = false;
    AuxService.get_tipo_cambio_por_fecha(fechaStr)
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.data) {
          const valor = Number(res.data.valor_venta);
          const valorValido = Number.isFinite(valor) ? valor : null;
          setTipoCambio({
            id: res.data.id,
            valor_venta: valorValido ?? 0,
          });
          setValorTipoCambio(valorValido ?? "");
        } else {
          setTipoCambio(null);
          setValorTipoCambio("");
        }
      })
      .catch((e) => console.error("Error tipo cambio:", e))
      .finally(() => {
        if (!cancelled) setLoadingTipoCambio(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!opened) return;
    if (!fechaEmisionStr) {
      queueMicrotask(() => {
        setTipoCambio(null);
        setValorTipoCambio("");
      });
      return;
    }
    const cancel = consultarTipoCambio(fechaEmisionStr);
    return () => {
      if (typeof cancel === "function") cancel();
    };
  }, [opened, fechaEmisionStr, consultarTipoCambio]);

  const valorizacionSeleccionada = useMemo(
    () => valorizaciones.find((v) => String(v.id) === idValorizacion),
    [valorizaciones, idValorizacion],
  );

  /** Valor del tipo de cambio que se aplicara al comprobante (editable). */
  const tipoCambioAplicado = useMemo(() => {
    if (
      valorTipoCambio === "" ||
      valorTipoCambio === null ||
      valorTipoCambio === undefined
    ) {
      return null;
    }
    const n = Number(valorTipoCambio);
    return Number.isFinite(n) ? n : null;
  }, [valorTipoCambio]);

  const tieneTipoCambio = tipoCambioAplicado !== null && tipoCambioAplicado > 0;

  const resumenCalcs = useMemo(() => {
    if (
      !valorizacionSeleccionada ||
      !tieneTipoCambio ||
      tipoCambioAplicado === null
    ) {
      return null;
    }
    const subtotalSinDescuento = Number(
      valorizacionSeleccionada.total_dolares_sin_descuento ??
        valorizacionSeleccionada.total_dolares ??
        0,
    );
    const descuento =
      Number(valorizacionSeleccionada.monto_penalidad ?? 0) +
      Number(valorizacionSeleccionada.monto_flete ?? 0);
    const totalAnticipos = Number(
      valorizacionSeleccionada.monto_anticipos ?? 0,
    );
    const tcVenta = tipoCambioAplicado;

    // Formulas:
    // valor_venta: subtotal_sin_descuento - descuento - monto_pagado_anticipos
    const valorVenta = Math.max(
      0,
      subtotalSinDescuento - descuento - totalAnticipos,
    );
    const pctIgv =
      Number(porcentajeIgv) > 1
        ? Number(porcentajeIgv) / 100
        : Number(porcentajeIgv);
    const montoIgv = valorVenta * pctIgv;
    // total: valor_venta + monto_igv
    const total = valorVenta + montoIgv;
    const pctDetraccion =
      Number(porcentajeDetraccion) > 1
        ? Number(porcentajeDetraccion) / 100
        : Number(porcentajeDetraccion);
    const montoDetraccion = total * pctDetraccion;
    const montoDetraccionSoles = montoDetraccion * tcVenta;
    const montoNeto = total - montoDetraccion;

    return {
      subtotalSinDescuento,
      descuento,
      totalAnticipos,
      valorVenta,
      montoIgv,
      total,
      montoDetraccion,
      montoDetraccionSoles,
      montoNeto,
      tcVenta,
    };
  }, [
    valorizacionSeleccionada,
    tieneTipoCambio,
    tipoCambioAplicado,
    porcentajeIgv,
    porcentajeDetraccion,
  ]);

  const handleClose = () => {
    onClose();
  };

  const handleSubmit = async () => {
    if (!idValorizacion || !fechaEmisionStr) {
      notifyError("Complete todos los campos requeridos.");
      return;
    }
    if (!tieneTipoCambio || tipoCambioAplicado === null) {
      notifyError(
        "Ingrese un tipo de cambio de venta válido para la fecha de emisión.",
      );
      return;
    }

    const parsed = comprobanteSchema.safeParse({
      id_valorizacion_compra: Number(idValorizacion),
      serie: serie.trim(),
      numero: numero.trim(),
      fecha_emision: fechaEmisionStr,
      porcentaje_igv: Number(porcentajeIgv) / 100,
      porcentaje_detraccion: Number(porcentajeDetraccion) / 100,
    });

    if (!parsed.success) {
      notifyError(parsed.error.issues[0]?.message || "Datos inválidos");
      return;
    }

    if (condicionPago === "credito") {
      if (!plazoCredito || Number(plazoCredito) <= 0) {
        notifyError("Indique una cantidad válida para el plazo de crédito.");
        return;
      }
      if (!totalCuotas || Number(totalCuotas) < 1) {
        notifyError("Indique un número válido de cuotas (mínimo 1).");
        return;
      }
    }

    const ok = await onSubmit({
      ...parsed.data,
      es_al_contado: condicionPago === "contado",
      es_al_credito: condicionPago === "credito",
      plazo_credito: condicionPago === "credito" ? Number(plazoCredito) : null,
      plazo_credito_periodo:
        condicionPago === "credito" ? plazoCreditoPeriodo : null,
      total_cuotas: condicionPago === "credito" ? Number(totalCuotas) : null,
      metodo_pago: metodoPago,
      tipo_cambio_venta: tipoCambioAplicado,
      evidencias: evidencias.length > 0 ? evidencias : undefined,
    });

    if (ok) {
      handleClose();
    }
  };

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={handleClose}
        title="Generar Comprobante"
        size="xl"
        validateClose
      >
        <Stack gap="md">
          <Group grow align="end">
            <DateInput
              label="Fecha Emisión"
              value={fechaEmision}
              onChange={(v) => setFechaEmision(v as Date | null)}
              valueFormat="DD/MM/YYYY"
              size="xs"
              radius="lg"
              required
              maxDate={new Date()}
            />
            <TextInput
              label="Serie"
              placeholder="N° SERIE"
              value={serie}
              onChange={(e) => setSerie(e.currentTarget.value.toUpperCase())}
              size="xs"
              radius="lg"
              required
            />
            <TextInput
              label="Número"
              placeholder="N° COMPROBANTE"
              value={numero}
              onChange={(e) => setNumero(e.currentTarget.value)}
              size="xs"
              radius="lg"
              required
            />
          </Group>

          <Grid gutter="sm">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Proveedor"
                placeholder={
                  loadingProveedores ? "Cargando..." : "Elija una opción..."
                }
                data={proveedores.map((p) => ({
                  value: String(p.id_proveedor),
                  label: p.razon_social,
                }))}
                value={idProveedor}
                onChange={setIdProveedor}
                disabled={loadingProveedores}
                rightSection={
                  loadingProveedores ? <Loader size={16} /> : undefined
                }
                searchable
                clearable
                size="xs"
                radius="lg"
                comboboxProps={{ withinPortal: true }}
                required
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Valorización"
                placeholder={
                  !idProveedor
                    ? "Seleccione un proveedor primero"
                    : loadingValorizaciones
                      ? "Cargando..."
                      : "Elija opciones..."
                }
                data={valorizaciones.map((v) => ({
                  value: String(v.id),
                  label: `${v.correlativo?.trim() || v.numero_correlativo} — Total a pagar $ ${formatMoneda(v.total_dolares)}`,
                }))}
                value={idValorizacion}
                onChange={setIdValorizacion}
                disabled={!idProveedor || loadingValorizaciones}
                rightSection={
                  loadingValorizaciones ? <Loader size={16} /> : undefined
                }
                searchable
                clearable
                size="xs"
                radius="lg"
                comboboxProps={{ withinPortal: true }}
                required
              />
            </Grid.Col>
          </Grid>

          <Group grow align="end" wrap="nowrap">
            <NumberInput
              label="% IGV"
              suffix=" %"
              min={0}
              max={100}
              value={porcentajeIgv}
              onChange={setPorcentajeIgv}
              size="xs"
              radius="lg"
            />
            <NumberInput
              label="% Detracción"
              suffix=" %"
              min={0}
              max={100}
              value={porcentajeDetraccion}
              onChange={setPorcentajeDetraccion}
              size="xs"
              radius="lg"
            />
            <NumberInput
              label="Tipo de Cambio (Venta)"
              value={valorTipoCambio}
              onChange={setValorTipoCambio}
              fixedDecimalScale
              min={0.001}
              step={0.001}
              size="xs"
              radius="lg"
              rightSection={
                loadingTipoCambio ? <Loader size={16} /> : undefined
              }
              placeholder={
                loadingTipoCambio ? "Buscando..." : "Ingrese el tipo de cambio"
              }
            />
          </Group>

          <Text fz={11} c="dimmed">
            {tipoCambio
              ? `Autocompletado con el tipo de cambio registrado (TC ${tipoCambio.id}). Puedes ajustarlo para este comprobante.`
              : "No hay tipo de cambio registrado para la fecha: ingresa el valor que se aplicará a este comprobante."}
          </Text>

          {/* Método de Pago y Condición de Pago */}
          <Grid gutter="sm">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Método de Pago"
                data={["Transferencia", "Depósito", "Efectivo"]}
                value={metodoPago}
                onChange={(val) => setMetodoPago(val || "Transferencia")}
                size="xs"
                radius="lg"
                required
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Condición de Pago"
                data={[
                  { value: "contado", label: "Al Contado" },
                  { value: "credito", label: "Al Crédito" },
                ]}
                value={condicionPago}
                onChange={(val) =>
                  setCondicionPago(val === "credito" ? "credito" : "contado")
                }
                size="xs"
                radius="lg"
                required
                comboboxProps={{ withinPortal: true }}
              />
            </Grid.Col>
          </Grid>

          {/* Si es Al Crédito: Plazo, Periodo y Cuotas */}
          {condicionPago === "credito" && (
            <Grid
              gutter="sm"
              p="xs"
              bg="#18181b"
              className="rounded-lg border border-zinc-800"
            >
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <NumberInput
                  label="Plazo Crédito"
                  placeholder="Ej: 15"
                  min={1}
                  step={1}
                  value={plazoCredito}
                  onChange={setPlazoCredito}
                  size="xs"
                  radius="lg"
                  required
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <Select
                  label="Periodo Plazo"
                  data={["Días", "Semanas", "Meses"]}
                  value={plazoCreditoPeriodo}
                  onChange={(val) => setPlazoCreditoPeriodo(val || "Días")}
                  size="xs"
                  radius="lg"
                  required
                  comboboxProps={{ withinPortal: true }}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <NumberInput
                  label="Total Cuotas"
                  placeholder="Ej: 1"
                  min={1}
                  step={1}
                  value={totalCuotas}
                  onChange={setTotalCuotas}
                  size="xs"
                  radius="lg"
                  required
                />
              </Grid.Col>
            </Grid>
          )}

          {!tipoCambio && fechaEmisionStr && (
            <Alert
              color="yellow"
              variant="light"
              icon={<IconAlertCircle size={16} />}
            >
              No existe tipo de cambio registrado para la fecha (
              {fechaEmisionStr}). Verifique el registro global en el encabezado:
              sin ese registro, el comprobante quedará sin referencia de
              trazabilidad.
            </Alert>
          )}

          {resumenCalcs && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-zinc-900/40 border border-zinc-800 rounded-lg">
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Subtotal
                </Text>
                <Text fz="sm" fw={700} c="zinc.3">
                  $ {resumenCalcs.subtotalSinDescuento.toFixed(2)}
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Descuento
                </Text>
                <Text
                  fz="sm"
                  fw={700}
                  c={resumenCalcs.descuento > 0 ? "red.4" : "dimmed"}
                >
                  {resumenCalcs.descuento > 0
                    ? `- $ ${resumenCalcs.descuento.toFixed(2)}`
                    : "$ 0.00"}
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Anticipos
                </Text>
                <Text
                  fz="sm"
                  fw={700}
                  c={resumenCalcs.totalAnticipos > 0 ? "indigo.4" : "dimmed"}
                >
                  {resumenCalcs.totalAnticipos > 0
                    ? `- $ ${resumenCalcs.totalAnticipos.toFixed(2)}`
                    : "$ 0.00"}
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Valor Venta
                </Text>
                <Text fz="sm" fw={700} c="cyan.4">
                  $ {resumenCalcs.valorVenta.toFixed(2)}
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  IGV
                </Text>
                <Text fz="sm" fw={700} c="amber.4">
                  $ {resumenCalcs.montoIgv.toFixed(2)}
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Total
                </Text>
                <Text fz="sm" fw={700} c="emerald.4">
                  $ {resumenCalcs.total.toFixed(2)}
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Detracción
                </Text>
                <Text fz="sm" fw={700} c="yellow.4">
                  $ {resumenCalcs.montoDetraccion.toFixed(2)} (S/{" "}
                  {resumenCalcs.montoDetraccionSoles.toFixed(2)})
                </Text>
              </div>
              <div>
                <Text fz={10} c="dimmed" tt="uppercase" fw={700}>
                  Neto a Pagar
                </Text>
                <Text fz="sm" fw={700} c="teal.4">
                  $ {resumenCalcs.montoNeto.toFixed(2)}
                </Text>
              </div>
            </div>
          )}

          <MultiFilePicker
            label="Evidencias"
            files={evidencias}
            onFilesChange={setEvidencias}
          />

          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              onClick={handleClose}
              radius="lg"
              size="xs"
              disabled={submitting}
            >
              Cerrar
            </Button>
            <Button
              color="indigo"
              onClick={handleSubmit}
              loading={submitting}
              radius="lg"
              size="xs"
              disabled={!idProveedor || !idValorizacion || !tieneTipoCambio}
            >
              Grabar Comprobante
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>
    </>
  );
};
