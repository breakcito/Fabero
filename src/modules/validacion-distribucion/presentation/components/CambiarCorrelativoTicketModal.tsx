import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Grid,
  Group,
  List,
  Loader,
  NumberInput,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowRight,
  IconCircleCheck,
  IconInfoCircle,
  IconTicket,
} from "@tabler/icons-react";
import { z } from "zod";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { ValidacionDistribucionService } from "../../service/validacion-distribucion.service";
import type {
  RES_CambioCorrelativoTicket,
  RES_DisponibilidadTicket,
} from "../../service/validacion-distribucion.responses";
import { useNotify } from "../../../../hooks/useNotify";

interface Props {
  opened: boolean;
  onClose: () => void;
  tipo: "lote" | "particion";
  idEntidad: number;
  etiquetaEntidad: string;
  ticketIdActual?: number | null;
  ticketCorrelativoActual: string;
  ticketNumeroActual?: number | null;
  onChanged: () => void;
}

const Schema = z.object({
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida."),
  nuevo_numero_correlativo: z
    .number({ message: "Ingresa un número entero válido." })
    .int("Debe ser un número entero.")
    .min(1, "Debe ser mayor o igual a 1."),
  motivo: z.string().max(500, "Máximo 500 caracteres."),
});

const hoyIsoLocal = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const parsearCorrelativo = (
  correlativo: string,
): { fecha: string; numero: number | null } => {
  const match = /^(\d{2})(\d{2})(\d{2})-(\d+)$/.exec(correlativo.trim());
  if (match) {
    const [, dd, mm, yy, num] = match;
    const dia = Number(dd);
    const mes = Number(mm);
    if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12) {
      return {
        fecha: `20${yy}-${mm}-${dd}`,
        numero: Number(num),
      };
    }
  }

  const idx = correlativo.lastIndexOf("-");
  const sufijo = idx >= 0 ? correlativo.slice(idx + 1) : "";
  return {
    fecha: hoyIsoLocal(),
    numero: /^\d+$/.test(sufijo) ? Number(sufijo) : null,
  };
};

const formatearPrefijoDmy = (fechaIso: string): string | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso);
  if (!match) return null;
  const [, yyyy, mm, dd] = match;
  return `${dd}${mm}${yyyy.slice(-2)}`;
};

export const CambiarCorrelativoTicketModal = ({
  opened,
  onClose,
  tipo,
  idEntidad,
  etiquetaEntidad,
  ticketIdActual,
  ticketCorrelativoActual,
  ticketNumeroActual,
  onChanged,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();
  const parsedActual = useMemo(
    () => parsearCorrelativo(ticketCorrelativoActual),
    [ticketCorrelativoActual],
  );

  const [fecha, setFecha] = useState<string>(parsedActual.fecha);
  const [nuevoNumero, setNuevoNumero] = useState<number | string>(
    ticketNumeroActual ?? parsedActual.numero ?? "",
  );
  const [motivo, setMotivo] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [verificando, setVerificando] = useState(false);
  const [disponibilidad, setDisponibilidad] =
    useState<RES_DisponibilidadTicket | null>(null);

  const [resultado, setResultado] =
    useState<RES_CambioCorrelativoTicket | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!opened) return;
    setFecha(parsedActual.fecha);
    setNuevoNumero(ticketNumeroActual ?? parsedActual.numero ?? "");
    setMotivo("");
    setFieldError(null);
    setDisponibilidad(null);
    setResultado(null);
    setErrorMsg(null);
  }, [
    opened,
    ticketCorrelativoActual,
    ticketNumeroActual,
    parsedActual.fecha,
    parsedActual.numero,
  ]);

  const numeroValido = useMemo(() => {
    const n =
      typeof nuevoNumero === "number"
        ? nuevoNumero
        : Number.parseInt(String(nuevoNumero), 10);
    return Number.isInteger(n) && n >= 1 ? n : null;
  }, [nuevoNumero]);

  const nuevoCorrelativoPreview = useMemo(() => {
    const prefijo = formatearPrefijoDmy(fecha);
    if (!prefijo || numeroValido === null) return null;
    return `${prefijo}-${numeroValido}`;
  }, [fecha, numeroValido]);

  const sinCambios =
    nuevoCorrelativoPreview !== null &&
    nuevoCorrelativoPreview === ticketCorrelativoActual.trim();

  const usosExternos = useMemo(() => {
    if (!disponibilidad?.en_uso) return [];
    return disponibilidad.usos.filter(
      (u) => ticketIdActual == null || u.id_ticket_balanza !== ticketIdActual,
    );
  }, [disponibilidad, ticketIdActual]);

  useEffect(() => {
    if (!opened || resultado) return;
    if (
      sinCambios ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
      numeroValido === null
    ) {
      setDisponibilidad(null);
      setVerificando(false);
      return;
    }

    let cancelado = false;
    setVerificando(true);
    const timer = setTimeout(() => {
      void ValidacionDistribucionService.verificarDisponibilidadTicket({
        fecha,
        numero_correlativo: numeroValido,
        excluir_ticket_id: ticketIdActual ?? null,
      })
        .then((res) => {
          if (!cancelado) setDisponibilidad(res);
        })
        .catch(() => {
          if (!cancelado) setDisponibilidad(null);
        })
        .finally(() => {
          if (!cancelado) setVerificando(false);
        });
    }, 300);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [opened, resultado, sinCambios, fecha, numeroValido, ticketIdActual]);

  const handleSubmit = async () => {
    setFieldError(null);
    setErrorMsg(null);

    const numeroParseado =
      typeof nuevoNumero === "number"
        ? nuevoNumero
        : Number(String(nuevoNumero).trim());

    const validation = Schema.safeParse({
      fecha,
      nuevo_numero_correlativo: Number.isNaN(numeroParseado)
        ? undefined
        : numeroParseado,
      motivo,
    });

    if (!validation.success) {
      setFieldError(
        validation.error.issues[0]?.message ?? "Verifica los datos ingresados.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fecha: validation.data.fecha,
        nuevo_numero_correlativo: validation.data.nuevo_numero_correlativo,
        motivo: validation.data.motivo.trim() || null,
      };
      const resp =
        tipo === "lote"
          ? await ValidacionDistribucionService.cambiarCorrelativoTicketLote(
              idEntidad,
              payload,
            )
          : await ValidacionDistribucionService.cambiarCorrelativoTicketParticion(
              idEntidad,
              payload,
            );

      setResultado(resp);
      notifySuccess(
        resp.sin_cambios
          ? `El ticket ya tiene el código ${resp.correlativo_nuevo}.`
          : `Ticket actualizado: ${resp.correlativo_anterior} (anulado) → ${resp.correlativo_nuevo}.`,
      );
      onChanged();
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { message?: string } };
      };
      const msg =
        axiosErr?.response?.data?.message ??
        "No se pudo actualizar el ticket de balanza.";
      setErrorMsg(msg);
      notifyError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalEstandar
      opened={opened}
      close={onClose}
      title={`Cambiar ticket (${etiquetaEntidad})`}
      size="md"
      validateClose={!resultado}
    >
      <Stack gap="sm">
        <Group align="center" gap={3}>
          <Text size="xs">Ticket actual:</Text>
          <Badge variant="light" color="lime" size="md">
            {ticketCorrelativoActual}
          </Badge>
        </Group>

        {!resultado ? (
          <>
            <Alert
              color="blue"
              variant="light"
              icon={<IconInfoCircle size={16} />}
            >
              El ticket anterior quedará <b>anulado</b> para auditoría y se
              emitirá uno nuevo con la fecha y número que elijas, sin alterar
              otros tickets.
            </Alert>

            <Grid gutter="xs">
              <Grid.Col span={{ base: 12, sm: 7 }}>
                <TextInput
                  type="date"
                  label="Fecha del ticket"
                  value={fecha}
                  onChange={(e) => {
                    setFecha(e.currentTarget.value);
                    if (fieldError) setFieldError(null);
                  }}
                  size="xs"
                  radius="lg"
                  disabled={submitting}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 5 }}>
                <NumberInput
                  label="Número"
                  placeholder="Ej. 9"
                  value={nuevoNumero}
                  onChange={(val) => {
                    setNuevoNumero(val);
                    if (fieldError) setFieldError(null);
                  }}
                  min={1}
                  allowDecimal={false}
                  allowNegative={false}
                  hideControls
                  size="xs"
                  radius="lg"
                  disabled={submitting}
                />
              </Grid.Col>
            </Grid>

            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Group gap="xs" align="center">
                <Text size="xs">Nuevo código:</Text>
                <Badge variant="filled" color="indigo" size="md">
                  {nuevoCorrelativoPreview ?? "—"}
                </Badge>
                {verificando && <Loader size={12} />}
              </Group>

              {/* {disponibilidad &&
                disponibilidad.siguiente_disponible !== numeroValido && (
                  <Button
                    variant="subtle"
                    color="indigo"
                    size="compact-xs"
                    onClick={() =>
                      setNuevoNumero(disponibilidad.siguiente_disponible)
                    }
                    disabled={submitting}
                  >
                    Usar código nuevo: {disponibilidad.siguiente_disponible}
                  </Button>
                )} */}
            </Group>

            {fieldError && (
              <Text size="xs" c="red">
                {fieldError}
              </Text>
            )}

            {!sinCambios && usosExternos.length > 0 && (
                <Alert
                  color="yellow"
                  variant="light"
                  icon={<IconAlertTriangle size={16} />}
                  title={`Ese código ya está en uso en:  `}
                >
                  <Stack gap={4}>
                    <div>
                      <List className="absolute top-9">
                        {usosExternos.map((u, idx) => (
                          <List.Item key={`${u.id_ticket_balanza}-${idx}`}>
                            <Badge size="sm" variant="filled" c={""}>
                              {u.tipo} <b>{u.codigo}</b>
                            </Badge>
                          </List.Item>
                        ))}
                      </List>
                    </div>
                    <Text size="xs" mt={12}>
                      Puedes continuar si necesitas asignar este mismo código
                      (advertencia no bloqueante).
                    </Text>
                  </Stack>
                </Alert>
              )}

            <Textarea
              label="Motivo (opcional)"
              placeholder="Ej. Corrección de fecha de pesaje para el historial"
              value={motivo}
              onChange={(e) => setMotivo(e.currentTarget.value)}
              autosize
              minRows={2}
              maxRows={4}
              size="xs"
              radius="lg"
              disabled={submitting}
            />

            {errorMsg && (
              <Alert
                color="red"
                variant="light"
                icon={<IconAlertCircle size={16} />}
                title="No se pudo completar"
              >
                <Text size="xs">{errorMsg}</Text>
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
                leftSection={<IconTicket size={14} />}
                onClick={() => void handleSubmit()}
                loading={submitting}
                size="xs"
                radius="lg"
              >
                Guardar ticket
              </Button>
            </Group>
          </>
        ) : (
          <>
            <Alert
              color="green"
              variant="light"
              icon={<IconCircleCheck size={16} />}
              title={
                resultado.sin_cambios
                  ? "Sin cambios"
                  : "Ticket actualizado correctamente"
              }
            >
              {resultado.sin_cambios ? (
                <Text size="xs">
                  El ticket ya tenía el código{" "}
                  <b>{resultado.correlativo_nuevo}</b>.
                </Text>
              ) : (
                <Stack gap="xs">
                  <Group gap="xs" align="center" wrap="wrap">
                    <Badge color="gray" variant="light" size="sm">
                      {resultado.correlativo_anterior} · Anulado
                    </Badge>
                    <IconArrowRight size={14} />
                    <Badge color="green" variant="filled" size="sm">
                      {resultado.correlativo_nuevo} · Activo
                    </Badge>
                  </Group>
                  {resultado.duplicados.length > 0 && (
                    <Text size="xs" c="dimmed">
                      Guardado compartiendo código con:{" "}
                      {resultado.duplicados
                        .map((d) => `${d.tipo} ${d.codigo}`)
                        .join(", ")}
                      .
                    </Text>
                  )}
                </Stack>
              )}
            </Alert>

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
