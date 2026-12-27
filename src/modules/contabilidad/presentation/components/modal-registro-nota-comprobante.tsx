import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  NumberInput,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CustomDatePicker } from "../../../../presentation/utils/date-picker-input";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { useNotify } from "../../../../hooks/useNotify";
import {
  Schema_RegistrarNotaComprobante,
  type REQ_RegistrarNotaComprobante,
} from "../../service/contabilidad-compra.requests";
import type { RES_ComprobanteCompra } from "../../service/contabilidad-compra.responses";
import {
  TipoNotaComprobante,
  TIPO_NOTA_COLOR,
  TIPO_NOTA_DESCRIPCION,
  TIPO_NOTA_SERIES_REFERENCIA,
} from "../../../../shared/enums/contabilidad-compra/tipo-nota-comprobante";

const MOTIVO_NC_MONTO = "Modificación por monto";
const MOTIVO_NC_DATOS = "Modificación de datos";
const MOTIVO_NC_ANULACION = "Anulación de la operación";

const SENTIDO_ND_AUMENTO = "Aumento en el valor";
const SENTIDO_ND_DESCUENTO = "Descuento en el valor";

const OPCIONES_MOTIVO_NC = [
  { value: MOTIVO_NC_MONTO, label: "Modificación por monto (Dirimencia)" },
  { value: MOTIVO_NC_DATOS, label: "Modificación de datos (Solo documento)" },
  { value: MOTIVO_NC_ANULACION, label: "Anulación de la operación" },
];

const OPCIONES_SENTIDO_ND = [
  { value: SENTIDO_ND_AUMENTO, label: "Aumento en el valor (+)" },
  { value: SENTIDO_ND_DESCUENTO, label: "Descuento en el valor (−)" },
];

interface ModalRegistroNotaComprobanteProps {
  opened: boolean;
  close: () => void;
  comprobante: RES_ComprobanteCompra | null;
  tipo: TipoNotaComprobante;
  loading?: boolean;
  onSubmit: (payload: REQ_RegistrarNotaComprobante) => Promise<boolean>;
}

interface FormState {
  monto: number | string;
  codigo_nota: string;
  motivo: string;
  sentido: "Aumento en el valor" | "Descuento en el valor";
  fecha_emision: Date | null;
  refacturar: boolean;
  serie: string;
  numero: string;
  fecha_emision_comprobante: Date | null;
  tipo_cambio_venta: number | string;
  motivo_refacturacion: string;
}

const hoy = (): Date => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const EMPTY_FORM = (tipo: TipoNotaComprobante): FormState => ({
  monto: "",
  codigo_nota: "",
  motivo:
    tipo === TipoNotaComprobante.Credito ? MOTIVO_NC_MONTO : SENTIDO_ND_AUMENTO,
  sentido: SENTIDO_ND_AUMENTO,
  fecha_emision: hoy(),
  refacturar: false,
  serie: "",
  numero: "",
  fecha_emision_comprobante: null,
  tipo_cambio_venta: "",
  motivo_refacturacion: "",
});

const parseFechaISO = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const soloFecha = iso.slice(0, 10);
  const [anio, mes, dia] = soloFecha.split("-").map(Number);
  if (!anio || !mes || !dia) return null;
  return new Date(anio, mes - 1, dia);
};

const formatMoneda = (valor: number): string =>
  valor.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** Formatea una fecha local a YYYY-MM-DD sin pasar por UTC (evita el corrimiento de día). */
const toFechaISO = (fecha: Date): string => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white",
  label: "text-zinc-300 mb-1 font-medium text-xs",
  description: "text-zinc-500 text-[10px]",
};

/**
 * Modal de emisión de nota de crédito / débito sobre un comprobante de compra.
 *
 * - Nota de Crédito: soporta 3 motivos:
 *   1. Modificación por monto (dirimencia — recalcula montos finales).
 *   2. Modificación de datos (solo sube archivo/evidencia, no altera montos).
 *   3. Anulación de la operación (anula comprobante o refactura con nuevos datos).
 * - Nota de Débito: siempre por dirimencia, con sentido "Aumento en el valor" (+)
 *   o "Descuento en el valor" (−).
 */
export const ModalRegistroNotaComprobante = ({
  opened,
  close,
  comprobante,
  tipo,
  loading = false,
  onSubmit,
}: ModalRegistroNotaComprobanteProps) => {
  const { notifyError } = useNotify();
  const [form, setForm] = useState<FormState>(() => EMPTY_FORM(tipo));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    if (opened) {
      queueMicrotask(() => {
        setForm({
          ...EMPTY_FORM(tipo),
          serie: comprobante?.serie ?? "",
          numero: comprobante?.numero ?? "",
          fecha_emision_comprobante: parseFechaISO(comprobante?.fecha_emision),
          tipo_cambio_venta: comprobante
            ? Number(comprobante.tipo_cambio_venta ?? 0)
            : "",
        });
        setErrores({});
        setFiles([]);
      });
    }
  }, [opened, tipo, comprobante]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrores((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const esCredito = tipo === TipoNotaComprobante.Credito;
  const esNcMonto = esCredito && form.motivo === MOTIVO_NC_MONTO;
  const esNcDatos = esCredito && form.motivo === MOTIVO_NC_DATOS;
  const esNcAnulacion = esCredito && form.motivo === MOTIVO_NC_ANULACION;
  const esMonetaria = !esCredito || esNcMonto;

  const colorTipo = TIPO_NOTA_COLOR[tipo];
  const signo = esCredito
    ? esNcMonto
      ? -1
      : 0
    : form.sentido === SENTIDO_ND_DESCUENTO
      ? -1
      : 1;

  const montoNeto = comprobante?.monto_neto ?? 0;
  const montoDetraccionSoles = comprobante?.monto_detraccion_soles ?? 0;
  const deltaActual = comprobante?.delta_neto ?? 0;
  const avancePagoNeto = comprobante?.avance_pago_neto ?? 0;
  const avancePagoDetraccion = comprobante?.avance_pago_detraccion ?? 0;

  const montoNumerico = esMonetaria ? Number(form.monto) || 0 : 0;
  const netoProyectado = Math.max(
    0,
    montoNeto + deltaActual + signo * montoNumerico,
  );
  const detraccionProyectada =
    montoNeto > 0
      ? Math.max(0, (montoDetraccionSoles * netoProyectado) / montoNeto)
      : 0;
  const saldoProyectado = netoProyectado - avancePagoNeto;
  const saldoDetraccionProyectado = detraccionProyectada - avancePagoDetraccion;

  const handleClose = () => {
    if (loading) return;
    setForm(EMPTY_FORM(tipo));
    setErrores({});
    setFiles([]);
    close();
  };

  const handleSubmit = async () => {
    if (esMonetaria && montoNumerico <= 0) {
      setErrores({ monto: "El monto debe ser mayor a 0" });
      notifyError("Ingrese un monto mayor a 0 para la nota.");
      return;
    }

    const motivoFinal = esCredito ? form.motivo : form.sentido;

    const payloadBase: Record<string, unknown> = {
      tipo,
      monto: esMonetaria ? montoNumerico : 0,
      codigo_nota: form.codigo_nota.trim(),
      motivo: motivoFinal,
      fecha_emision: form.fecha_emision ? toFechaISO(form.fecha_emision) : "",
    };

    if (!esCredito) {
      payloadBase.sentido = form.sentido;
    }

    if (esNcAnulacion && form.refacturar) {
      const serieLimpia = form.serie.trim().toUpperCase();
      const numeroLimpio = form.numero.trim();
      const tcNum = Number(form.tipo_cambio_venta);
      if (
        !serieLimpia &&
        !numeroLimpio &&
        !form.fecha_emision_comprobante &&
        !(tcNum > 0)
      ) {
        notifyError("Ingrese al menos un dato de refacturación.");
        return;
      }
      if (serieLimpia) payloadBase.serie = serieLimpia;
      if (numeroLimpio) payloadBase.numero = numeroLimpio;
      if (form.fecha_emision_comprobante) {
        payloadBase.fecha_emision_comprobante = toFechaISO(
          form.fecha_emision_comprobante,
        );
      }
      if (tcNum > 0) payloadBase.tipo_cambio_venta = tcNum;
      if (form.motivo_refacturacion.trim()) {
        payloadBase.motivo_refacturacion = form.motivo_refacturacion.trim();
      }
    }

    const parsed = Schema_RegistrarNotaComprobante.safeParse(payloadBase);
    if (!parsed.success) {
      const mapa: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "");
        if (key && !mapa[key]) mapa[key] = issue.message;
      });
      setErrores(mapa);
      return;
    }

    const ok = await onSubmit({
      ...parsed.data,
      tipo,
      documentos: files.length > 0 ? files : undefined,
    });

    if (ok) {
      handleClose();
    }
  };

  return (
    <ModalEstandar
      opened={opened}
      close={handleClose}
      title={
        <Group gap="xs">
          <Text fw={800} fz="md" c="white">
            Emitir {TIPO_NOTA_DESCRIPCION[tipo]}
          </Text>
          <Badge variant="light" color={colorTipo} size="sm" radius="md">
            {comprobante?.codigo_completo ?? ""}
          </Badge>
          {!esCredito && (
            <Badge variant="outline" color="orange" size="xs" radius="md">
              Dirimencia
            </Badge>
          )}
        </Group>
      }
      rightSection={
        <CustomDatePicker
          value={form.fecha_emision}
          onChange={(value) => setField("fecha_emision", value)}
          error={errores.fecha_emision}
          placeholder="DD/MM/AAAA"
          size="xs"
          radius="lg"
          w={168}
        />
      }
      size="lg"
      validateClose
    >
      <Stack gap="md">
        {comprobante && esMonetaria && (
          <Group grow align="stretch">
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3">
              <Text fz={10} c="zinc.5" tt="uppercase" fw={700}>
                Neto del comprobante
              </Text>
              <Text fz="md" fw={800} c="white" className="font-mono">
                $ {formatMoneda(montoNeto)}
              </Text>
              {deltaActual !== 0 && (
                <Text
                  fz={10}
                  c={deltaActual < 0 ? "teal.4" : "orange.4"}
                  fw={700}
                >
                  Ajuste vigente: {deltaActual < 0 ? "−" : "+"}$
                  {formatMoneda(Math.abs(deltaActual))}
                </Text>
              )}
              <Text fz={10} c="zinc.5">
                Pagado: $ {formatMoneda(avancePagoNeto)}
              </Text>
            </div>
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-3">
              <Text fz={10} c="zinc.5" tt="uppercase" fw={700}>
                Resultado de la nota
              </Text>
              <Text
                fz="md"
                fw={800}
                c={signo < 0 ? "teal.4" : colorTipo}
                className="font-mono"
              >
                $ {formatMoneda(netoProyectado)}
              </Text>
              <Text fz={10} c="zinc.5">
                Detracción: S/ {formatMoneda(detraccionProyectada)}
              </Text>
              <Text
                fz={10}
                fw={700}
                c={saldoDetraccionProyectado < 0 ? "yellow.4" : "zinc.5"}
              >
                {saldoDetraccionProyectado < 0
                  ? `Saldo a favor: S/ ${formatMoneda(Math.abs(saldoDetraccionProyectado))}`
                  : `Detracción pendiente: S/ ${formatMoneda(saldoDetraccionProyectado)}`}
              </Text>
              <Text
                fz={10}
                fw={700}
                c={saldoProyectado < 0 ? "yellow.4" : "zinc.5"}
              >
                {saldoProyectado < 0
                  ? `Saldo a favor: $ ${formatMoneda(Math.abs(saldoProyectado))}`
                  : `Saldo pendiente: $ ${formatMoneda(saldoProyectado)}`}
              </Text>
            </div>
          </Group>
        )}

        <Group grow align="flex-start" gap="sm" wrap="nowrap">
          {esCredito ? (
            <Select
              label="Motivo de Nota de Crédito"
              placeholder="Seleccione motivo"
              size="xs"
              radius="lg"
              data={OPCIONES_MOTIVO_NC}
              value={form.motivo}
              onChange={(value) => {
                setField("motivo", value ?? MOTIVO_NC_MONTO);
                if (value !== MOTIVO_NC_ANULACION) {
                  setField("refacturar", false);
                }
              }}
              error={errores.motivo}
              comboboxProps={{ withinPortal: true }}
              classNames={fieldClasses}
            />
          ) : (
            <Select
              label="Sentido (Dirimencia)"
              placeholder="Seleccione sentido"
              size="xs"
              radius="lg"
              data={OPCIONES_SENTIDO_ND}
              value={form.sentido}
              onChange={(value) => {
                const next =
                  value === SENTIDO_ND_DESCUENTO
                    ? SENTIDO_ND_DESCUENTO
                    : SENTIDO_ND_AUMENTO;
                setField("sentido", next);
                setField("motivo", next);
              }}
              error={errores.motivo}
              comboboxProps={{ withinPortal: true }}
              classNames={fieldClasses}
            />
          )}

          {esMonetaria && (
            <NumberInput
              label="Monto (USD)"
              placeholder="0.00"
              size="xs"
              radius="lg"
              hideControls
              fixedDecimalScale
              min={0}
              value={form.monto}
              onChange={(value) => setField("monto", value)}
              error={errores.monto}
              classNames={fieldClasses}
            />
          )}

          <TextInput
            label="Código"
            placeholder={esCredito ? "FC01-00001" : "FD01-00001"}
            description={TIPO_NOTA_SERIES_REFERENCIA[tipo]}
            size="xs"
            radius="lg"
            value={form.codigo_nota}
            onChange={(event) =>
              setField("codigo_nota", event.currentTarget.value)
            }
            error={errores.codigo_nota}
            classNames={fieldClasses}
          />
        </Group>

        {esNcDatos && (
          <Alert
            variant="light"
            color="cyan"
            icon={<IconAlertCircle size={16} />}
            radius="lg"
            p="sm"
          >
            <Text fz="xs" lh={1.45}>
              Esta nota solo adjunta documentación de respaldo por corrección de
              datos. <strong>No altera los montos</strong> ni genera correlativo
              de dirimencia.
            </Text>
          </Alert>
        )}

        {esNcAnulacion && (
          <Stack
            gap="sm"
            className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3"
          >
            <Switch
              label="Refacturar comprobante (opcional)"
              description="Si está desactivado, el comprobante se marcará como Anulado."
              size="xs"
              color="indigo"
              checked={form.refacturar}
              onChange={(e) => setField("refacturar", e.currentTarget.checked)}
            />

            {form.refacturar ? (
              <Stack gap="xs">
                <Alert
                  variant="light"
                  color="yellow"
                  icon={<IconAlertCircle size={16} />}
                  radius="lg"
                  p="xs"
                >
                  <Text fz="xs" lh={1.4}>
                    Los datos ingresados actualizarán el comprobante y quedarán
                    registrados en su historial. Cambiar el TC solo afecta la{" "}
                    <strong>detracción en soles</strong>.
                  </Text>
                </Alert>

                <Group grow align="flex-start" gap="sm">
                  <TextInput
                    label="Nueva Serie"
                    placeholder="F001"
                    size="xs"
                    radius="lg"
                    value={form.serie}
                    onChange={(e) =>
                      setField("serie", e.currentTarget.value.toUpperCase())
                    }
                    error={errores.serie}
                    classNames={fieldClasses}
                  />
                  <TextInput
                    label="Nuevo Número"
                    placeholder="00001234"
                    size="xs"
                    radius="lg"
                    value={form.numero}
                    onChange={(e) => setField("numero", e.currentTarget.value)}
                    error={errores.numero}
                    classNames={fieldClasses}
                  />
                </Group>

                <Group grow align="flex-start" gap="sm">
                  <CustomDatePicker
                    label="Nueva Fecha Emisión"
                    placeholder="DD/MM/AAAA"
                    size="xs"
                    radius="lg"
                    value={form.fecha_emision_comprobante}
                    onChange={(val) =>
                      setField("fecha_emision_comprobante", val)
                    }
                    error={errores.fecha_emision_comprobante}
                  />
                  <NumberInput
                    label="Nuevo TC Venta"
                    placeholder="3.750"
                    size="xs"
                    radius="lg"
                    hideControls
                    min={0}
                    value={form.tipo_cambio_venta}
                    onChange={(val) => setField("tipo_cambio_venta", val)}
                    error={errores.tipo_cambio_venta}
                    classNames={fieldClasses}
                  />
                </Group>

                <Textarea
                  label="Observación / Motivo de refacturación (opcional)"
                  placeholder="Detalle de la refacturación..."
                  rows={2}
                  size="xs"
                  radius="lg"
                  value={form.motivo_refacturacion}
                  onChange={(e) =>
                    setField("motivo_refacturacion", e.currentTarget.value)
                  }
                  classNames={fieldClasses}
                />
              </Stack>
            ) : (
              <Alert
                variant="light"
                color="red"
                icon={<IconAlertCircle size={16} />}
                radius="lg"
                p="xs"
              >
                <Text fz="xs" lh={1.4}>
                  Al registrar sin datos de refacturación, el comprobante pasará
                  a estado <strong>Anulado</strong> y sus pagos y notas previas
                  se anularán en cascada.
                </Text>
              </Alert>
            )}
          </Stack>
        )}

        <MultiFilePicker
          files={files}
          onFilesChange={setFiles}
          label={
            esNcDatos
              ? "Documentos de respaldo"
              : "Documentos de la nota (opcional)"
          }
          description="PDF o imagen del documento emitido por SUNAT"
        />

        {esMonetaria && saldoProyectado < 0 && (
          <Alert
            variant="light"
            color="yellow"
            icon={<IconAlertCircle size={18} />}
            radius="lg"
            p="sm"
          >
            <Text fz="xs" lh={1.5}>
              El comprobante ya tiene pagado un monto mayor al neto ajustado:
              quedaría un{" "}
              <strong>
                saldo a favor de ${formatMoneda(Math.abs(saldoProyectado))}
              </strong>{" "}
              a recuperar del proveedor. La nota se puede emitir igual.
            </Text>
          </Alert>
        )}

        <Group justify="flex-end" mt="xs">
          <Tooltip label="Cerrar sin emitir la nota">
            <Button
              variant="subtle"
              color="gray"
              radius="xl"
              size="xs"
              onClick={handleClose}
            >
              Cancelar
            </Button>
          </Tooltip>
          <Button
            radius="xl"
            size="xs"
            color={esNcAnulacion && !form.refacturar ? "red" : colorTipo}
            loading={loading}
            disabled={loading}
            onClick={() => void handleSubmit()}
          >
            {esNcAnulacion && !form.refacturar
              ? "Emitir NC y Anular"
              : esNcAnulacion && form.refacturar
                ? "Emitir NC y Refacturar"
                : `Emitir ${TIPO_NOTA_DESCRIPCION[tipo]}`}
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
