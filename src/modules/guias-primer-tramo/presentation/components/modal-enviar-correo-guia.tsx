import { useEffect, useMemo, useState } from "react";
import { Button, Group, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { IconMail, IconPaperclip, IconSend } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { useNotify } from "../../../../hooks/useNotify";
import { GuiasPrimerTramoService } from "../../service/guias-primer-tramo.service";
import type { RES_GuiaPrimerTramo } from "../../service/guias-primer-tramo.responses";

interface ModalEnviarCorreoGuiaProps {
  opened: boolean;
  guia: RES_GuiaPrimerTramo | null;
  onClose: () => void;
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

const contarAdjuntos = (guia: RES_GuiaPrimerTramo | null): number => {
  if (!guia?.documentos) return 0;
  return [
    guia.documentos.guia_remitente,
    guia.documentos.guia_transportista,
    guia.documentos.nota_no_conformidad,
  ].filter((doc) => Boolean(doc?.path_relativo || doc?.url)).length;
};

export const ModalEnviarCorreoGuia = ({
  opened,
  guia,
  onClose,
}: ModalEnviarCorreoGuiaProps) => {
  const { notifySuccess, notifyError } = useNotify();

  const [correo, setCorreo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(false);

  const correoSugerido = useMemo(() => getCorreoSugerido(guia), [guia]);
  const totalAdjuntos = useMemo(() => contarAdjuntos(guia), [guia]);

  useEffect(() => {
    if (opened) {
      setCorreo(correoSugerido);
      setMensaje("");
    }
  }, [opened, correoSugerido]);

  const correoTrim = correo.trim();
  const correoInvalido = correoTrim !== "" && !EMAIL_REGEX.test(correoTrim);
  const puedeEnviar = Boolean(guia) && EMAIL_REGEX.test(correoTrim) && !loading;
  const tieneCambios = correo !== correoSugerido || mensaje.trim() !== "";

  const handleEnviar = async () => {
    if (!guia || !puedeEnviar) return;
    setLoading(true);
    try {
      await GuiasPrimerTramoService.enviarCorreo(guia.id, {
        correo: correoTrim,
        mensaje: mensaje.trim() || null,
      });
      notifySuccess("Guía enviada por correo correctamente.");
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
    guia?.guia_remitente || guia?.guia_transportista || (guia ? `#${guia.id}` : "");

  return (
    <ModalEstandar
      opened={opened}
      close={onClose}
      validateClose={tieneCambios && !loading}
      size="md"
      title={
        <Group gap={6}>
          <IconMail size={18} className="text-indigo-400" />
          <span>Enviar Guía por Correo</span>
        </Group>
      }
      rightSection={
        numeroGuia ? (
          <Text size="xs" c="dimmed" fw={600} className="font-mono">
            {numeroGuia}
          </Text>
        ) : undefined
      }
    >
      <Stack gap="sm">
        <Group
          gap={6}
          className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2"
        >
          <IconPaperclip size={14} className="text-zinc-400" />
          <Text size="xs" c="dimmed">
            {totalAdjuntos > 0
              ? `Se adjuntarán ${totalAdjuntos} documento(s) registrado(s) en la guía.`
              : "Esta guía no tiene archivos adjuntos; se enviarán los datos de cabecera."}
          </Text>
        </Group>

        <TextInput
          label="Correo destinatario"
          placeholder="correo@empresa.com"
          value={correo}
          onChange={(e) => setCorreo(e.currentTarget.value)}
          error={
            correoInvalido ? "Ingrese un correo electrónico válido." : undefined
          }
          size="xs"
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
          size="xs"
          radius="lg"
          disabled={loading}
        />

        <Group justify="flex-end" gap="xs" mt="xs">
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
            Enviar correo
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
