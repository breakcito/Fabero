import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  List,
  NumberInput,
  Stack,
  Table,
  Text,
  Textarea,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowsSort,
  IconCircleCheck,
} from "@tabler/icons-react";
import { z } from "zod";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { ValidacionDistribucionService } from "../../service/validacion-distribucion.service";
import type {
  RES_BloqueoTicket,
  RES_CambioCorrelativoTicket,
} from "../../service/validacion-distribucion.responses";
import { useNotify } from "../../../../hooks/useNotify";

interface Props {
  opened: boolean;
  onClose: () => void;
  tipo: "lote" | "particion";
  idEntidad: number;
  etiquetaEntidad: string;
  ticketCorrelativoActual: string;
  ticketNumeroActual?: number | null;
  onChanged: () => void;
}

const Schema = z.object({
  nuevo_numero_correlativo: z
    .number({ message: "Ingresa un número entero válido." })
    .int("Debe ser un número entero.")
    .min(1, "Debe ser mayor o igual a 1."),
  motivo: z.string().max(500, "Máximo 500 caracteres."),
});

const parsearCorrelativo = (correlativo: string): { prefijo: string; numero: number | null } => {
  const idx = correlativo.lastIndexOf("-");
  if (idx <= 0) {
    return { prefijo: "", numero: null };
  }
  const prefijo = correlativo.slice(0, idx);
  const sufijo = correlativo.slice(idx + 1);
  if (!/^\d+$/.test(sufijo)) {
    return { prefijo, numero: null };
  }
  return { prefijo, numero: Number(sufijo) };
};

export const CambiarCorrelativoTicketModal = ({
  opened,
  onClose,
  tipo,
  idEntidad,
  etiquetaEntidad,
  ticketCorrelativoActual,
  ticketNumeroActual,
  onChanged,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();
  const parsedActual = useMemo(
    () => parsearCorrelativo(ticketCorrelativoActual),
    [ticketCorrelativoActual]
  );

  const [nuevoNumero, setNuevoNumero] = useState<number | string>(
    ticketNumeroActual ?? parsedActual.numero ?? ""
  );
  const [motivo, setMotivo] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [resultado, setResultado] =
    useState<RES_CambioCorrelativoTicket | null>(null);
  const [errorDetalle, setErrorDetalle] = useState<{
    message: string;
    bloqueos: RES_BloqueoTicket[];
  } | null>(null);

  useEffect(() => {
    if (!opened) return;
    setNuevoNumero(ticketNumeroActual ?? parsedActual.numero ?? "");
    setMotivo("");
    setFieldError(null);
    setResultado(null);
    setErrorDetalle(null);
  }, [opened, ticketCorrelativoActual, ticketNumeroActual, parsedActual.numero]);

  const nuevoCorrelativoPreview = useMemo(() => {
    if (!parsedActual.prefijo) return null;
    const n =
      typeof nuevoNumero === "number"
        ? nuevoNumero
        : Number.parseInt(String(nuevoNumero), 10);
    if (!Number.isInteger(n) || n < 1) return null;
    return `${parsedActual.prefijo}-${n}`;
  }, [parsedActual.prefijo, nuevoNumero]);

  const handleSubmit = async () => {
    setFieldError(null);
    setErrorDetalle(null);

    const numeroParseado =
      typeof nuevoNumero === "number"
        ? nuevoNumero
        : Number(String(nuevoNumero).trim());

    const validation = Schema.safeParse({
      nuevo_numero_correlativo: Number.isNaN(numeroParseado)
        ? undefined
        : numeroParseado,
      motivo,
    });

    if (!validation.success) {
      setFieldError(
        validation.error.issues[0]?.message ?? "Verifica el número ingresado."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        nuevo_numero_correlativo: validation.data.nuevo_numero_correlativo,
        motivo: validation.data.motivo.trim() || null,
      };
      const resp =
        tipo === "lote"
          ? await ValidacionDistribucionService.cambiarCorrelativoTicketLote(
              idEntidad,
              payload
            )
          : await ValidacionDistribucionService.cambiarCorrelativoTicketParticion(
              idEntidad,
              payload
            );

      setResultado(resp);
      notifySuccess(
        `Correlativo actualizado: ${resp.correlativo_anterior} → ${resp.correlativo_nuevo}.`
      );
      onChanged();
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          data?: {
            message?: string;
            errors?: { bloqueos?: RES_BloqueoTicket[] } | null;
          };
        };
      };
      const msg =
        axiosErr?.response?.data?.message ??
        "No se pudo reordenar el correlativo del ticket.";
      const bloqueos = Array.isArray(axiosErr?.response?.data?.errors?.bloqueos)
        ? (axiosErr.response?.data?.errors?.bloqueos ?? [])
        : [];
      setErrorDetalle({ message: msg, bloqueos });
      notifyError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalEstandar
      opened={opened}
      close={onClose}
      title={`Cambiar correlativo de ticket (${etiquetaEntidad})`}
      size="md"
      validateClose={!resultado}
    >
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            Correlativo actual:
          </Text>
          <Badge variant="light" color="indigo" size="md" ff="monospace">
            {ticketCorrelativoActual}
          </Badge>
        </Group>

        {!resultado ? (
          <>
            <Alert
              color="yellow"
              variant="light"
              icon={<IconAlertTriangle size={16} />}
              title="Reordenamiento automático"
            >
              Al cambiar el número correlativo del mismo prefijo, el sistema
              desplazará automáticamente los demás tickets del rango afectado
              (+1 o -1) en una transacción atómica. Si alguno pertenece a un
              lote o despacho valorizado, la operación se cancelará.
            </Alert>

            <NumberInput
              label="Nuevo número correlativo"
              description={
                nuevoCorrelativoPreview
                  ? `Correlativo resultante: ${nuevoCorrelativoPreview}`
                  : "Ingresa un número entero mayor o igual a 1"
              }
              placeholder="Ej. 3"
              value={nuevoNumero}
              onChange={(val) => {
                setNuevoNumero(val);
                if (fieldError) setFieldError(null);
              }}
              min={1}
              allowDecimal={false}
              allowNegative={false}
              hideControls
              error={fieldError}
              size="xs"
              radius="lg"
              disabled={submitting}
            />

            <Textarea
              label="Motivo (opcional)"
              placeholder="Motivo del reordenamiento para el historial de auditoría"
              value={motivo}
              onChange={(e) => setMotivo(e.currentTarget.value)}
              autosize
              minRows={2}
              maxRows={4}
              size="xs"
              radius="lg"
              disabled={submitting}
            />

            {errorDetalle && (
              <Alert
                color="red"
                variant="light"
                icon={<IconAlertCircle size={16} />}
                title="Operación bloqueada"
              >
                <Stack gap="xs">
                  <Text size="xs">{errorDetalle.message}</Text>
                  {errorDetalle.bloqueos.length > 0 && (
                    <List size="xs" spacing={4}>
                      {errorDetalle.bloqueos.map((b, idx) => (
                        <List.Item key={`${b.id_ticket_balanza}-${b.codigo}-${idx}`}>
                          <Text size="xs" span fw={600} ff="monospace">
                            {b.ticket_correlativo}
                          </Text>{" "}
                          — {b.tipo} <b>{b.codigo}</b>: {b.motivo}
                        </List.Item>
                      ))}
                    </List>
                  )}
                </Stack>
              </Alert>
            )}

            <Group justify="flex-end" mt="xs">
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
                leftSection={<IconArrowsSort size={14} />}
                onClick={() => void handleSubmit()}
                loading={submitting}
                size="xs"
                radius="lg"
              >
                Reordenar correlativo
              </Button>
            </Group>
          </>
        ) : (
          <>
            <Alert
              color="green"
              variant="light"
              icon={<IconCircleCheck size={16} />}
              title="Correlativo actualizado"
            >
              {resultado.reordenados.length === 0 ? (
                <Text size="xs">
                  El ticket ya tenía el correlativo{" "}
                  <b>{resultado.correlativo_nuevo}</b>. No se
                  realizaron cambios.
                </Text>
              ) : (
                <Text size="xs">
                  Se reordenaron <b>{resultado.reordenados.length}</b> ticket(s)
                  correctamente.
                </Text>
              )}
            </Alert>

            {resultado.reordenados.length > 0 && (
              <Table withTableBorder striped fz="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Anterior</Table.Th>
                    <Table.Th>Nuevo</Table.Th>
                    <Table.Th ta="center">Rol</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {resultado.reordenados.map((item) => (
                    <Table.Tr key={item.id_ticket_balanza}>
                      <Table.Td ff="monospace">
                        {item.correlativo_anterior}
                      </Table.Td>
                      <Table.Td ff="monospace" fw={600}>
                        {item.correlativo_nuevo}
                      </Table.Td>
                      <Table.Td ta="center">
                        <Badge
                          size="xs"
                          variant="light"
                          color={item.es_origen ? "indigo" : "gray"}
                        >
                          {item.es_origen ? "Origen" : "Desplazado"}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}

            <Group justify="flex-end" mt="xs">
              <Button color="indigo" onClick={onClose} size="xs" radius="lg">
                Cerrar
              </Button>
            </Group>
          </>
        )}
      </Stack>
    </ModalEstandar>
  );
};
