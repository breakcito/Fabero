import { useEffect, useState } from "react";
import {
  Stack,
  Textarea,
  TextInput,
  Group,
  Button,
  Text,
  Badge,
  Alert,
  Divider,
} from "@mantine/core";
import { IconAlertTriangle, IconBan } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CustomDatePicker } from "../../../../presentation/utils/date-picker-input";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { useNotify } from "../../../../hooks/useNotify";
import type { RES_ComprobanteCompra } from "../../service/contabilidad-compra.responses";
import type { RES_ComprobanteVenta } from "../../service/contabilidad-venta.responses";

export interface NotaAnulacionData {
  codigo_nota?: string;
  fecha_emision_nota?: string;
  documentos_nota?: File[];
}

interface ModalAnularComprobanteProps {
  opened: boolean;
  onClose: () => void;
  comprobante: RES_ComprobanteCompra | RES_ComprobanteVenta | null;
  onConfirm: (motivo: string, notaAnulacion?: NotaAnulacionData) => Promise<void> | void;
  loading: boolean;
}

const formatFecha = (iso: string): string => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
};

const toFechaISO = (fecha: Date): string => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

export const ModalAnularComprobante = ({
  opened,
  onClose,
  comprobante,
  onConfirm,
  loading,
}: ModalAnularComprobanteProps) => {
  const { notifyError } = useNotify();
  const [motivo, setMotivo] = useState<string>("");
  const [codigoNota, setCodigoNota] = useState<string>("");
  const [fechaEmisionNota, setFechaEmisionNota] = useState<Date | null>(null);
  const [documentosNota, setDocumentosNota] = useState<File[]>([]);

  useEffect(() => {
    if (!opened) {
      queueMicrotask(() => {
        setMotivo("");
        setCodigoNota("");
        setFechaEmisionNota(null);
        setDocumentosNota([]);
      });
    }
  }, [opened]);

  const handleClose = () => {
    if (loading) return;
    setMotivo("");
    setCodigoNota("");
    setFechaEmisionNota(null);
    setDocumentosNota([]);
    onClose();
  };

  if (!comprobante) return null;

  const isVenta = "id_planta_destino" in comprobante;

  const handleSubmit = async () => {
    const trimmed = motivo.trim();
    if (!trimmed || trimmed.length < 3) {
      notifyError("Debe ingresar un motivo válido de anulación (mínimo 3 caracteres).");
      return;
    }

    if (!isVenta) {
      const notaData: NotaAnulacionData = {};
      if (codigoNota.trim()) notaData.codigo_nota = codigoNota.trim();
      if (fechaEmisionNota) notaData.fecha_emision_nota = toFechaISO(fechaEmisionNota);
      if (documentosNota.length > 0) notaData.documentos_nota = documentosNota;

      const tieneNota =
        Boolean(notaData.codigo_nota) ||
        Boolean(notaData.fecha_emision_nota) ||
        Boolean(notaData.documentos_nota?.length);

      await onConfirm(trimmed, tieneNota ? notaData : undefined);
      return;
    }

    await onConfirm(trimmed);
  };

  /** Total del comprobante: compra usa `total`, venta usa `total_dolares`. */
  const totalComprobante =
    "total" in comprobante
      ? Number(comprobante.total ?? 0)
      : Number(comprobante.total_dolares ?? 0);
  const entidadNombre = isVenta
    ? (comprobante as RES_ComprobanteVenta).planta_nombre
    : (comprobante as RES_ComprobanteCompra).proveedor_nombre;

  return (
    <ModalEstandar
      opened={opened}
      close={handleClose}
      title={
        <Group gap={6}>
          <IconBan size={20} className="text-red-400" />
          <Text fw={700} fz="sm" c="white">
            Anular Comprobante de {isVenta ? "Venta" : "Compra"}
          </Text>
        </Group>
      }
      size="md"
      validateClose
    >
      <Stack gap="md">
        <Alert
          variant="light"
          color="red"
          title="Atención: Acción irreversible"
          icon={<IconAlertTriangle size={16} />}
        >
          {isVenta && (comprobante as RES_ComprobanteVenta).monto_pagado_anticipos > 0
            ? "Al anular, los lotes quedarán liberados, los anticipos se reintegrarán a la planta y los pagos quedarán anulados."
            : "Al anular este comprobante, también se anularán automáticamente todos sus pagos registrados en cascada."}
        </Alert>

        <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/40 text-xs space-y-2">
          <Group justify="space-between" gap="xs">
            <Text size="xs" c="dimmed">
              Comprobante
            </Text>
            <Badge color="red" variant="filled" size="xs">
              {comprobante.estado}
            </Badge>
          </Group>
          <Text size="sm" c="cyan.4" fw={800} className="font-mono">
            {comprobante.codigo_completo}
          </Text>
          <Group justify="space-between" gap="xs">
            <Text size="xs" c="dimmed">
              {isVenta ? "Cliente" : "Proveedor"}
            </Text>
            <Text size="xs" c="white" fw={600}>
              {entidadNombre}
            </Text>
          </Group>
          <Group justify="space-between" gap="xs">
            <Text size="xs" c="dimmed">
              Fecha Emisión
            </Text>
            <Text size="xs" c="white" fw={600}>
              {formatFecha(comprobante.fecha_emision)}
            </Text>
          </Group>
          <Group justify="space-between" gap="xs">
            <Text size="xs" c="dimmed">
              Total ($)
            </Text>
            <Text size="sm" fw={800} c="white" className="font-mono">
              $ {totalComprobante.toFixed(2)}
            </Text>
          </Group>
        </div>

        <Textarea
          label="Motivo de Anulación:"
          placeholder="Escriba la razón de la anulación del comprobante..."
          value={motivo}
          onChange={(e) => setMotivo(e.currentTarget.value)}
          rows={3}
          size="xs"
          radius="lg"
          required
          disabled={loading}
          classNames={{
            input:
              "bg-zinc-900/50 border-zinc-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 text-white placeholder:text-zinc-500 transition-all",
            label: "text-zinc-300 mb-1 font-medium text-xs",
          }}
        />

        {!isVenta && (
          <>
            <Divider
              label={
                <Text fz={11} c="zinc.4" fw={600}>
                  Nota de Crédito de Anulación (opcional)
                </Text>
              }
              labelPosition="left"
              color="dark.5"
            />
            <Group grow align="flex-start" gap="sm">
              <TextInput
                label="Código de Nota"
                placeholder="FC01-00001"
                size="xs"
                radius="lg"
                maxLength={50}
                value={codigoNota}
                onChange={(e) => setCodigoNota(e.currentTarget.value)}
                disabled={loading}
                classNames={{
                  input:
                    "bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-zinc-500 transition-all",
                  label: "text-zinc-300 mb-1 font-medium text-xs",
                }}
              />
              <CustomDatePicker
                label="Fecha de Emisión Nota"
                placeholder="DD/MM/AAAA"
                value={fechaEmisionNota}
                onChange={setFechaEmisionNota}
                size="xs"
                radius="lg"
                disabled={loading}
              />
            </Group>
            <MultiFilePicker
              files={documentosNota}
              onFilesChange={setDocumentosNota}
              label="Documentos de la Nota (opcional)"
              description="PDF o imagen de la Nota de Crédito emitida"
            />
          </>
        )}

        <Group justify="end" mt="xs" gap="xs">
          <Button
            variant="default"
            color="gray"
            size="xs"
            radius="lg"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            color="red"
            size="xs"
            radius="lg"
            leftSection={<IconBan size={14} />}
            onClick={() => void handleSubmit()}
            loading={loading}
          >
            Confirmar Anulación
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
