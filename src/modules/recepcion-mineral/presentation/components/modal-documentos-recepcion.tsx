import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Divider,
  FileInput,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { IconCheck, IconUpload } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { ArchivoCard } from "../../../../presentation/utils/archivo/archivo-card";
import { useNotify } from "../../../../hooks/useNotify";
import type { IArchivo } from "../../../../shared/interfaces/archivo";
import { RecepcionMineralService } from "../../service/recepcion-mineral.service";
import type { RecepcionMineralResponse } from "../../service/recepcion-mineral.responses";

interface ModalDocumentosRecepcionProps {
  opened: boolean;
  onClose: () => void;
  placaHeader: string;
  ru: RecepcionMineralResponse;
  onRecepcionUpdated?: (actualizada: RecepcionMineralResponse) => void;
}

interface GuiaDocCardItem {
  key: string;
  idGuia: number | null;
  titulo: string;
  emisorLabel: string | null;
  guiaRemitenteNum: string | null;
  guiaTransportistaNum: string | null;
  remitenteArchivo: IArchivo | null;
  transportistaArchivo: IArchivo | null;
}

export const ModalDocumentosRecepcion = ({
  opened,
  onClose,
  placaHeader,
  ru,
  onRecepcionUpdated,
}: ModalDocumentosRecepcionProps) => {
  const { notifySuccess, notifyError } = useNotify();

  const [archivosPendientes, setArchivosPendientes] = useState<
    Record<string, { remitente: File | null; transportista: File | null }>
  >({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    if (!opened) {
      setArchivosPendientes({});
      setSavingKey(null);
    }
  }, [opened]);

  const guiasEntrada = (ru.guias ?? []).filter(
    (g) => !g.momento || g.momento === "Entrada",
  );

  const items: GuiaDocCardItem[] =
    guiasEntrada.length > 0
      ? guiasEntrada.map((g, idx) => {
          const prov = ru.proveedores?.find(
            (p) => p.id_proveedor === (g.id_proveedor_emisor ?? g.id_proveedor),
          );
          const cli = ru.clientes?.find(
            (c) => c.id_cliente === g.id_cliente_emisor,
          );
          const entidad =
            prov?.razon_social ??
            cli?.razon_social ??
            (g.emisor === "Empresa" ? "Empresa" : `Guía ${idx + 1}`);
          return {
            key: g.id ? `guia-${g.id}` : `guia-idx-${idx}`,
            idGuia: g.id ?? null,
            titulo: entidad,
            emisorLabel: g.emisor ?? null,
            guiaRemitenteNum: g.guia_remitente || null,
            guiaTransportistaNum: g.guia_transportista || null,
            remitenteArchivo: g.guia_remitente_archivo ?? null,
            transportistaArchivo: g.guia_transportista_archivo ?? null,
          };
        })
      : [
          {
            key: "guia-base",
            idGuia: null,
            titulo: "Documentos de la recepción",
            emisorLabel: null,
            guiaRemitenteNum: ru.guia_remitente || null,
            guiaTransportistaNum: ru.guia_transportista || null,
            remitenteArchivo:
              ru.documentos_programacion?.guia_remitente ?? null,
            transportistaArchivo:
              ru.documentos_programacion?.guia_transportista ?? null,
          },
        ];

  const setArchivoPendiente = (
    key: string,
    campo: "remitente" | "transportista",
    file: File | null,
  ) => {
    setArchivosPendientes((prev) => ({
      ...prev,
      [key]: {
        remitente: prev[key]?.remitente ?? null,
        transportista: prev[key]?.transportista ?? null,
        [campo]: file,
      },
    }));
  };

  const handleGuardarArchivos = async (item: GuiaDocCardItem) => {
    const sel = archivosPendientes[item.key];
    if (!sel?.remitente && !sel?.transportista) {
      notifyError("Seleccione al menos un archivo para subir.");
      return;
    }

    setSavingKey(item.key);
    try {
      const actualizada =
        await RecepcionMineralService.actualizar_archivos_guia(ru.id, {
          id_guia: item.idGuia,
          guia_remitente_archivo: sel.remitente,
          guia_transportista_archivo: sel.transportista,
        });
      onRecepcionUpdated?.(actualizada);
      setArchivosPendientes((prev) => {
        const next = { ...prev };
        delete next[item.key];
        return next;
      });
      notifySuccess("Documentos de guía actualizados correctamente.");
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : "No se pudieron actualizar los documentos.";
      notifyError(msg);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <ModalEstandar
      opened={opened}
      close={() => {
        if (!savingKey) onClose();
      }}
      closeOnClickOutside={!savingKey}
      closeOnEscape={!savingKey}
      withCloseButton={!savingKey}
      title={`Documentos — ${placaHeader}`}
      size="lg"
      validateClose
    >
      <Stack gap="md">
        {items.map((item) => {
          const pend = archivosPendientes[item.key];
          const hayPendientes = Boolean(pend?.remitente || pend?.transportista);
          const guardandoEste = savingKey === item.key;

          return (
            <Paper
              key={item.key}
              withBorder
              radius="md"
              p="sm"
              className="bg-zinc-900"
            >
              <Stack gap="sm">
                <Group justify="space-between" align="center" gap="xs">
                  <Group gap="xs" align="center">
                    <Text size="xs" fw={700}>
                      {item.titulo}
                    </Text>
                    {item.emisorLabel && (
                      <Badge size="sm" variant="light" color="indigo">
                        {item.emisorLabel}
                      </Badge>
                    )}
                  </Group>
                  <Group gap={6}>
                    {item.guiaRemitenteNum && (
                      <Badge size="sm" variant="outline" color="gray">
                        GR: {item.guiaRemitenteNum}
                      </Badge>
                    )}
                    {item.guiaTransportistaNum && (
                      <Badge size="sm" variant="outline" color="gray">
                        GT: {item.guiaTransportistaNum}
                      </Badge>
                    )}
                  </Group>
                </Group>

                <Divider />

                <Grid gutter="sm">
                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Stack gap={3}>
                      <Text size="xs" fw={700} tt="uppercase" c="gray">
                        Guía Remitente
                      </Text>{" "}
                      <FileInput
                        size="xs"
                        radius="lg"
                        clearable
                        leftSection={<IconUpload size={14} />}
                        placeholder={
                          item.remitenteArchivo
                            ? "Reemplazar archivo..."
                            : "Subir archivo..."
                        }
                        accept="application/pdf,image/*"
                        value={pend?.remitente ?? null}
                        onChange={(file) =>
                          setArchivoPendiente(item.key, "remitente", file)
                        }
                        disabled={savingKey !== null}
                        className="mb-1"
                      />
                      {item.remitenteArchivo ? (
                        <ArchivoCard archivo={item.remitenteArchivo} />
                      ) : (
                        <Text size="xs" c="dimmed" fs="italic">
                          Sin archivo adjunto.
                        </Text>
                      )}
                    </Stack>
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Stack gap={3}>
                      <Text size="xs" fw={700} tt="uppercase" c="gray">
                        Guía Transportista
                      </Text>{" "}
                      <FileInput
                        size="xs"
                        radius="lg"
                        clearable
                        leftSection={<IconUpload size={14} />}
                        placeholder={
                          item.transportistaArchivo
                            ? "Reemplazar archivo..."
                            : "Subir archivo..."
                        }
                        accept="application/pdf,image/*"
                        value={pend?.transportista ?? null}
                        onChange={(file) =>
                          setArchivoPendiente(item.key, "transportista", file)
                        }
                        disabled={savingKey !== null}
                        className="mb-1"
                      />
                      {item.transportistaArchivo ? (
                        <ArchivoCard archivo={item.transportistaArchivo} />
                      ) : (
                        <Text size="xs" c="dimmed" fs="italic">
                          Sin archivo adjunto.
                        </Text>
                      )}
                    </Stack>
                  </Grid.Col>
                </Grid>

                <Group justify="flex-end">
                  <Button
                    size="xs"
                    radius="lg"
                    color="indigo"
                    leftSection={<IconCheck size={14} />}
                    loading={guardandoEste}
                    disabled={
                      !hayPendientes || (savingKey !== null && !guardandoEste)
                    }
                    onClick={() => void handleGuardarArchivos(item)}
                  >
                    Guardar archivos
                  </Button>
                </Group>
              </Stack>
            </Paper>
          );
        })}

        <Group justify="flex-end">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            disabled={savingKey !== null}
            onClick={onClose}
          >
            Cerrar
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
