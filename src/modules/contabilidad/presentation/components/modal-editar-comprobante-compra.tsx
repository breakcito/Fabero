import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  NumberInput,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { IconAlertCircle, IconEdit } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CustomDatePicker } from "../../../../presentation/utils/date-picker-input";
import { useNotify } from "../../../../hooks/useNotify";
import {
  Schema_EditarComprobanteCompra,
  type REQ_EditarComprobanteCompra,
} from "../../service/contabilidad-compra.requests";
import type { RES_ComprobanteCompra } from "../../service/contabilidad-compra.responses";

interface ModalEditarComprobanteCompraProps {
  opened: boolean;
  onClose: () => void;
  comprobante: RES_ComprobanteCompra | null;
  loading?: boolean;
  onSubmit: (
    id: number,
    payload: REQ_EditarComprobanteCompra,
  ) => Promise<boolean>;
}

interface FormState {
  serie: string;
  numero: string;
  fecha_emision: Date | null;
  tipo_cambio_venta: number | string;
  motivo: string;
}

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-zinc-500 transition-all",
  label: "text-zinc-300 mb-1 font-medium text-xs",
};

const parseFechaISO = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const soloFecha = iso.slice(0, 10);
  const [anio, mes, dia] = soloFecha.split("-").map(Number);
  if (!anio || !mes || !dia) return null;
  return new Date(anio, mes - 1, dia);
};

const toFechaISO = (fecha: Date): string => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

const formatMoneda = (valor: number): string =>
  valor.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const ModalEditarComprobanteCompra = ({
  opened,
  onClose,
  comprobante,
  loading = false,
  onSubmit,
}: ModalEditarComprobanteCompraProps) => {
  const { notifyError } = useNotify();
  const [form, setForm] = useState<FormState>({
    serie: "",
    numero: "",
    fecha_emision: null,
    tipo_cambio_venta: "",
    motivo: "",
  });
  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (opened && comprobante) {
      queueMicrotask(() => {
        setForm({
          serie: comprobante.serie ?? "",
          numero: comprobante.numero ?? "",
          fecha_emision: parseFechaISO(comprobante.fecha_emision),
          tipo_cambio_venta: Number(comprobante.tipo_cambio_venta ?? 0),
          motivo: "",
        });
        setErrores({});
      });
    }
  }, [opened, comprobante]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrores((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const handleClose = () => {
    if (loading) return;
    setErrores({});
    onClose();
  };

  const tcActual = Number(comprobante?.tipo_cambio_venta ?? 0);
  const tcNuevo = Number(form.tipo_cambio_venta) || 0;
  const tcCambio = tcNuevo > 0 && Math.abs(tcNuevo - tcActual) > 0.000001;

  const montoDetraccionUsd = Number(comprobante?.monto_detraccion ?? 0);
  const montoNeto = Number(comprobante?.monto_neto ?? 0);
  const montoNetoFinal = Number(comprobante?.monto_neto_final ?? montoNeto);
  const detraccionSolesNueva = tcCambio
    ? Math.round(montoDetraccionUsd * tcNuevo * 100) / 100
    : Number(comprobante?.monto_detraccion_soles ?? 0);
  const detraccionSolesFinalNueva = tcCambio
    ? montoNeto > 0
      ? Math.max(
          0,
          Math.round(
            detraccionSolesNueva * (montoNetoFinal / montoNeto) * 100,
          ) / 100,
        )
      : 0
    : Number(comprobante?.monto_detraccion_soles_final ?? 0);

  const handleSubmit = async () => {
    if (!comprobante) return;

    const parsed = Schema_EditarComprobanteCompra.safeParse({
      serie: form.serie.trim().toUpperCase(),
      numero: form.numero.trim(),
      fecha_emision: form.fecha_emision ? toFechaISO(form.fecha_emision) : "",
      tipo_cambio_venta: tcNuevo,
      motivo: form.motivo.trim(),
    });

    if (!parsed.success) {
      const mapa: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "");
        if (key && !mapa[key]) mapa[key] = issue.message;
      });
      setErrores(mapa);
      notifyError("Revise los campos del formulario antes de guardar.");
      return;
    }

    const ok = await onSubmit(comprobante.id, {
      serie: parsed.data.serie,
      numero: parsed.data.numero,
      fecha_emision: parsed.data.fecha_emision,
      tipo_cambio_venta: parsed.data.tipo_cambio_venta,
      motivo: parsed.data.motivo || undefined,
    });

    if (ok) {
      onClose();
    }
  };

  if (!comprobante) return null;

  return (
    <ModalEstandar
      opened={opened}
      close={handleClose}
      title={
        <Group gap="xs">
          <IconEdit size={18} className="text-indigo-400" />
          <Text fw={700} fz="sm" c="white">
            Editar Comprobante de Compra
          </Text>
          <Badge variant="light" color="cyan" size="sm" radius="md">
            {comprobante.codigo_completo}
          </Badge>
        </Group>
      }
      size="md"
      validateClose
    >
      <Stack gap="md">
        <Alert
          variant="light"
          color="yellow"
          radius="lg"
          icon={<IconAlertCircle size={16} />}
        >
          <Text fz="xs" lh={1.45}>
            Cambiar el <strong>tipo de cambio</strong> solo recalcula la{" "}
            <strong>detracción en soles</strong>. Los montos en USD (valor
            venta, IGV, total y neto) no se modifican.
          </Text>
        </Alert>

        <Group grow align="flex-start" gap="sm">
          <TextInput
            label="Serie"
            placeholder="F001"
            size="xs"
            radius="lg"
            maxLength={10}
            value={form.serie}
            onChange={(e) =>
              setField("serie", e.currentTarget.value.toUpperCase())
            }
            error={errores.serie}
            disabled={loading}
            classNames={fieldClasses}
          />
          <TextInput
            label="Número"
            placeholder="00001234"
            size="xs"
            radius="lg"
            maxLength={20}
            value={form.numero}
            onChange={(e) => setField("numero", e.currentTarget.value)}
            error={errores.numero}
            disabled={loading}
            classNames={fieldClasses}
          />
        </Group>

        <Group grow align="flex-start" gap="sm">
          <CustomDatePicker
            label="Fecha de Emisión"
            placeholder="DD/MM/AAAA"
            value={form.fecha_emision}
            onChange={(val) => setField("fecha_emision", val)}
            error={errores.fecha_emision}
            size="xs"
            radius="lg"
            disabled={loading}
          />
          <NumberInput
            label="Tipo de Cambio Venta"
            placeholder="3.750"
            size="xs"
            radius="lg"
            hideControls
            min={0}
            value={form.tipo_cambio_venta}
            onChange={(val) => setField("tipo_cambio_venta", val)}
            error={errores.tipo_cambio_venta}
            disabled={loading}
            classNames={fieldClasses}
          />
        </Group>

        {tcCambio && (
          <div className="bg-zinc-900/50 border border-yellow-500/30 rounded-lg p-3">
            <Group justify="space-between" gap="xs">
              <Text fz={11} c="yellow.4" fw={600}>
                Nueva detracción (S/)
              </Text>
              <Text fz="xs" fw={800} c="white" className="font-mono">
                S/ {formatMoneda(detraccionSolesNueva)}
              </Text>
            </Group>
            <Group justify="space-between" gap="xs" mt={4}>
              <Text fz={11} c="zinc.4">
                Detracción final ajustada (S/)
              </Text>
              <Text fz="xs" fw={700} c="yellow.3" className="font-mono">
                S/ {formatMoneda(detraccionSolesFinalNueva)}
              </Text>
            </Group>
          </div>
        )}

        <Textarea
          label="Motivo del cambio (opcional)"
          placeholder="Ej. Corrección de serie o ajuste de tipo de cambio según factura física..."
          rows={2}
          size="xs"
          radius="lg"
          value={form.motivo}
          onChange={(e) => setField("motivo", e.currentTarget.value)}
          error={errores.motivo}
          disabled={loading}
          classNames={fieldClasses}
        />

        <Group justify="flex-end" gap="xs" mt="xs">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            color="indigo"
            size="xs"
            radius="lg"
            leftSection={<IconEdit size={14} />}
            loading={loading}
            disabled={loading}
            onClick={() => void handleSubmit()}
          >
            Guardar Cambios
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
