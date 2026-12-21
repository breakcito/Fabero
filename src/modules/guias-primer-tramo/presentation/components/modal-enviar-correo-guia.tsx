import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  FileButton,
  Group,
  Stack,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import {
  IconExternalLink,
  IconPaperclip,
  IconSend,
  IconTicket,
  IconUpload,
  IconX,
} from "@tabler/icons-react";
import { pdf } from "@react-pdf/renderer";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { TicketBalanzaPdf } from "../../../../presentation/utils/ticket-balanza-pdf";
import { useNotify } from "../../../../hooks/useNotify";
import { RecepcionMineralService } from "../../../recepcion-mineral/service/recepcion-mineral.service";
import { GuiasPrimerTramoService } from "../../service/guias-primer-tramo.service";
import type {
  RES_GuiaPrimerTramo,
  RES_LoteGuia,
} from "../../service/guias-primer-tramo.responses";

interface ModalEnviarCorreoGuiaProps {
  opened: boolean;
  guia: RES_GuiaPrimerTramo | null;
  onClose: () => void;
  onGuiaActualizada?: (guia: RES_GuiaPrimerTramo) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCorreoSugerido = (guia: RES_GuiaPrimerTramo | null): string => {
  if (!guia) return "";
  if (guia.emisor === "Cliente" && guia.cliente_correo) {
    return guia.cliente_correo;
  }
  if (guia.proveedor_correo) {
    return guia.proveedor_correo;
  }
  return guia.cliente_correo ?? "";
};

const sanitizarNombreArchivo = (texto: string): string =>
  texto.replace(/[^a-zA-Z0-9_-]/g, "_");

export const ModalEnviarCorreoGuia = ({
  opened,
  guia,
  onClose,
  onGuiaActualizada,
}: ModalEnviarCorreoGuiaProps) => {
  const { notifySuccess, notifyError } = useNotify();

  const [correo, setCorreo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [archivoRemitente, setArchivoRemitente] = useState<File | null>(null);
  const [archivoTransportista, setArchivoTransportista] = useState<File | null>(
    null,
  );
  const [loading, setLoading] = useState(false);

  const correoSugerido = useMemo(() => getCorreoSugerido(guia), [guia]);

  const itemsConTicket = useMemo<RES_LoteGuia[]>(
    () => (guia?.lotes ?? []).filter((l) => Boolean(l.id_ticket_balanza)),
    [guia],
  );

  const docRemitenteActual = guia?.documentos?.guia_remitente ?? null;
  const docTransportistaActual = guia?.documentos?.guia_transportista ?? null;

  useEffect(() => {
    if (opened) {
      setCorreo(correoSugerido);
      setMensaje("");
      setArchivoRemitente(null);
      setArchivoTransportista(null);
    }
  }, [opened, correoSugerido]);

  const correoTrim = correo.trim();
  const correoInvalido = correoTrim !== "" && !EMAIL_REGEX.test(correoTrim);
  const puedeEnviar =
    Boolean(guia) &&
    itemsConTicket.length > 0 &&
    EMAIL_REGEX.test(correoTrim) &&
    !loading;
  const tieneCambios =
    correo !== correoSugerido ||
    mensaje.trim() !== "" ||
    archivoRemitente !== null ||
    archivoTransportista !== null;

  const generarTicketsPdf = async (): Promise<File[]> => {
    const archivos: File[] = [];
    for (const item of itemsConTicket) {
      const ticketData =
        item.tipo_item === "PARTICION" && item.id_particion_lote_mineral
          ? await RecepcionMineralService.obtener_ticket_balanza_particion(
              item.id_particion_lote_mineral,
            )
          : item.id_lote_mineral
            ? await RecepcionMineralService.obtener_ticket_balanza(
                item.id_lote_mineral,
              )
            : null;

      if (!ticketData) continue;

      const blob = await pdf(<TicketBalanzaPdf data={ticketData} />).toBlob();
      const etiqueta = sanitizarNombreArchivo(
        item.ticket_correlativo || item.correlativo || String(item.id),
      );
      archivos.push(
        new File([blob], `ticket-${etiqueta}.pdf`, { type: "application/pdf" }),
      );
    }
    return archivos;
  };

  const handleEnviar = async () => {
    if (!guia || !puedeEnviar) return;
    setLoading(true);
    try {
      const ticketsPdf = await generarTicketsPdf();
      if (ticketsPdf.length === 0) {
        notifyError(
          "No se pudieron generar los tickets de balanza para adjuntar.",
        );
        return;
      }

      const res = await GuiasPrimerTramoService.enviarCorreo(guia.id, {
        correo: correoTrim,
        mensaje: mensaje.trim() || null,
        documento_guia_remitente: archivoRemitente,
        documento_guia_transportista: guia.sin_guia_transportista
          ? null
          : archivoTransportista,
        tickets_pdf: ticketsPdf,
      });

      if (res.guia) {
        onGuiaActualizada?.(res.guia);
      }

      notifySuccess("Guía y tickets de balanza enviados por correo.");
      onClose();
    } catch (e: unknown) {
      const axiosErr = e as { response?: { data?: { message?: string } } };
      const msg =
        axiosErr?.response?.data?.message ||
        "No se pudo enviar la guía por correo.";
      notifyError(msg);
    } finally {
      setLoading(false);
    }
  };

  const numeroGuia =
    guia?.guia_remitente ||
    guia?.guia_transportista ||
    (guia ? `#${guia.id}` : "");

  return (
    <ModalEstandar
      opened={opened}
      close={onClose}
      validateClose={tieneCambios && !loading}
      size="lg"
      title="Enviar Correo"
      rightSection={
        numeroGuia ? (
          <Text size="xs" c="white" fw={600} className="font-mono">
            {numeroGuia}
          </Text>
        ) : undefined
      }
    >
      <Stack gap="sm">
        {/* Tickets de balanza que se adjuntarán automáticamente */}
        <Group gap={6}>
          <Group gap={6}>
            <IconTicket size={14} className="text-teal-400" />
            <Text size="xs" fw={600} c="gray.2">
              Tickets ({itemsConTicket.length}):
            </Text>
          </Group>
          <Group gap={6} wrap="wrap">
            {itemsConTicket.map((item) => (
              <Badge
                key={item.id}
                size="md"
                radius="md"
                variant="light"
                color={item.tipo_item === "PARTICION" ? "violet" : "teal"}
              >
                {item.ticket_correlativo || "S/T"}
              </Badge>
            ))}
          </Group>
        </Group>

        {/* Ver / subir / actualizar documentos de la guía */}
        <Stack
          gap="xs"
          className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2.5"
        >
          <Group gap={6}>
            <IconPaperclip size={14} className="text-indigo-400" />
            <Text size="xs" fw={600} c="gray.2">
              Documentos de la guía
            </Text>
          </Group>

          {/* Guía Remitente */}
          <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
            <Stack gap={1} className="min-w-0 flex-1">
              <Text size="xs" fw={500} c="gray.3">
                Guía Remitente{" "}
                {guia?.guia_remitente ? `(${guia.guia_remitente})` : ""}
              </Text>
              <Text
                size="xs"
                c={archivoRemitente ? "teal.4" : "dimmed"}
                truncate
              >
                {archivoRemitente
                  ? `Nuevo: ${archivoRemitente.name}`
                  : docRemitenteActual?.nombre_original ||
                    "Sin archivo registrado"}
              </Text>
            </Stack>
            <Group gap={6} wrap="nowrap">
              {docRemitenteActual?.url && (
                <Button
                  size="xs"
                  radius="lg"
                  variant="subtle"
                  color="blue"
                  leftSection={<IconExternalLink size={13} />}
                  onClick={() => window.open(docRemitenteActual.url, "_blank")}
                  disabled={loading}
                >
                  Ver
                </Button>
              )}
              <FileButton
                accept="application/pdf,image/*"
                onChange={setArchivoRemitente}
                disabled={loading}
              >
                {(props) => (
                  <Button
                    {...props}
                    size="xs"
                    radius="lg"
                    variant="light"
                    color="indigo"
                    leftSection={<IconUpload size={13} />}
                  >
                    {docRemitenteActual?.url || archivoRemitente
                      ? "Actualizar"
                      : "Subir"}
                  </Button>
                )}
              </FileButton>
              {archivoRemitente && (
                <Tooltip label="Quitar archivo seleccionado" withArrow>
                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    color="red"
                    onClick={() => setArchivoRemitente(null)}
                    disabled={loading}
                  >
                    <IconX size={14} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          </Group>

          {/* Guía Transportista */}
          {!guia?.sin_guia_transportista && (
            <Group
              justify="space-between"
              align="center"
              wrap="nowrap"
              gap="xs"
            >
              <Stack gap={1} className="min-w-0 flex-1">
                <Text size="xs" fw={500} c="gray.3">
                  Guía Transportista{" "}
                  {guia?.guia_transportista
                    ? `(${guia.guia_transportista})`
                    : ""}
                </Text>
                <Text
                  size="xs"
                  c={archivoTransportista ? "teal.4" : "dimmed"}
                  truncate
                >
                  {archivoTransportista
                    ? `Nuevo: ${archivoTransportista.name}`
                    : docTransportistaActual?.nombre_original ||
                      "Sin archivo registrado"}
                </Text>
              </Stack>
              <Group gap={6} wrap="nowrap">
                {docTransportistaActual?.url && (
                  <Button
                    size="xs"
                    radius="lg"
                    variant="subtle"
                    color="blue"
                    leftSection={<IconExternalLink size={13} />}
                    onClick={() =>
                      window.open(docTransportistaActual.url, "_blank")
                    }
                    disabled={loading}
                  >
                    Ver
                  </Button>
                )}
                <FileButton
                  accept="application/pdf,image/*"
                  onChange={setArchivoTransportista}
                  disabled={loading}
                >
                  {(props) => (
                    <Button
                      {...props}
                      size="xs"
                      radius="lg"
                      variant="light"
                      color="indigo"
                      leftSection={<IconUpload size={13} />}
                    >
                      {docTransportistaActual?.url || archivoTransportista
                        ? "Actualizar"
                        : "Subir"}
                    </Button>
                  )}
                </FileButton>
                {archivoTransportista && (
                  <Tooltip label="Quitar archivo seleccionado" withArrow>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="red"
                      onClick={() => setArchivoTransportista(null)}
                      disabled={loading}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </Tooltip>
                )}
              </Group>
            </Group>
          )}
        </Stack>

        <TextInput
          label="Correo destinatario"
          placeholder="correo@empresa.com"
          value={correo}
          onChange={(e) => setCorreo(e.currentTarget.value)}
          error={
            correoInvalido ? "Ingrese un correo electrónico válido." : undefined
          }
          size="sm"
          radius="lg"
          required
          disabled={loading}
          autoComplete="email"
        />

        <Textarea
          label="Mensaje adicional (opcional)"
          placeholder="Agregue un comentario para el destinatario..."
          value={mensaje}
          onChange={(e) => setMensaje(e.currentTarget.value)}
          minRows={3}
          maxRows={5}
          maxLength={1000}
          size="sm"
          radius="lg"
          disabled={loading}
        />

        <Group justify="space-between" gap="xs">
          {guia?.correo_enviado ? (
            <Badge color="teal" variant="light" size="sm" radius="md">
              Último envío: {guia.fecha_hora_correo_enviado || "Enviado"}
            </Badge>
          ) : (
            <span />
          )}
          <Group justify="flex-end" gap="xs">
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              radius="lg"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              color="indigo"
              size="xs"
              radius="lg"
              leftSection={<IconSend size={14} />}
              loading={loading}
              disabled={!puedeEnviar}
              onClick={() => void handleEnviar()}
            >
              {guia?.correo_enviado ? "Reenviar correo" : "Enviar correo"}
            </Button>
          </Group>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
