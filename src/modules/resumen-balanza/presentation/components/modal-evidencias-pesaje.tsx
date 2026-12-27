import { useEffect, useState } from "react";
import {
  Button,
  FileButton,
  Group,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { IconTrash, IconUpload } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { ArchivoCard } from "../../../../presentation/utils/archivo/archivo-card";
import { useNotify } from "../../../../hooks/useNotify";
import { RecepcionMineralService } from "../../../recepcion-mineral/service/recepcion-mineral.service";
import { TipoIngreso } from "../../../../shared/enums/_generic/tipo-ingreso";
import {
  normalizarEvidenciasPesaje,
  type EvidenciasPesajeData,
  type RES_ResumenBalanzaItem,
} from "../../service/resumen-balanza.responses";

interface Props {
  opened: boolean;
  item: RES_ResumenBalanzaItem | null;
  onClose: () => void;
  onEvidenciasActualizadas: (
    idRow: string,
    nuevas: EvidenciasPesajeData,
  ) => void;
}

type Etapa = "peso_inicial" | "peso_final";

export const ModalEvidenciasPesaje = ({
  opened,
  item,
  onClose,
  onEvidenciasActualizadas,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();
  const [evidenciasActuales, setEvidenciasActuales] =
    useState<EvidenciasPesajeData>(null);
  const [loadingEtapa, setLoadingEtapa] = useState<Etapa | null>(null);

  const esParticion = item?.tipo_pesaje === "PARTICION";
  const esDespacho =
    item?.tipo_pesaje === "DISTRIBUCION_DETALLE" ||
    item?.tipo_ingreso === TipoIngreso.DespachoMineral;

  useEffect(() => {
    if (!opened || !item) return;
    setEvidenciasActuales(
      item.tipo_pesaje === "PARTICION"
        ? (item.particion_evidencias ?? null)
        : (item.lote_evidencias ?? null),
    );
  }, [opened, item]);

  const { peso_inicial, peso_final, extras } =
    normalizarEvidenciasPesaje(evidenciasActuales);

  const handleSubir = async (etapa: Etapa, file: File | null) => {
    if (!item || !file) return;
    setLoadingEtapa(etapa);
    try {
      if (esParticion && item.id_particion) {
        const res = await RecepcionMineralService.guardar_evidencia_peso_particion(
          item.id_particion,
          etapa,
          file,
        );
        const nuevas = (res.evidencias ?? null) as EvidenciasPesajeData;
        setEvidenciasActuales(nuevas);
        onEvidenciasActualizadas(item.id_row, nuevas);
      } else if (item.id_lote) {
        const res = await RecepcionMineralService.guardar_evidencia_peso_lote(
          item.id_lote,
          etapa,
          file,
        );
        const nuevas = (res.evidencias ?? null) as EvidenciasPesajeData;
        setEvidenciasActuales(nuevas);
        onEvidenciasActualizadas(item.id_row, nuevas);
      }
      notifySuccess("Evidencia guardada correctamente.");
    } catch {
      notifyError("No se pudo subir la evidencia.");
    } finally {
      setLoadingEtapa(null);
    }
  };

  const handleEliminar = async (etapa: Etapa) => {
    if (!item) return;
    setLoadingEtapa(etapa);
    try {
      if (esParticion && item.id_particion) {
        const res =
          await RecepcionMineralService.eliminar_evidencia_peso_particion(
            item.id_particion,
            etapa,
          );
        const nuevas = (res.evidencias ?? null) as EvidenciasPesajeData;
        setEvidenciasActuales(nuevas);
        onEvidenciasActualizadas(item.id_row, nuevas);
      } else if (item.id_lote) {
        const res = await RecepcionMineralService.eliminar_evidencia_peso_lote(
          item.id_lote,
          etapa,
        );
        const nuevas = (res.evidencias ?? null) as EvidenciasPesajeData;
        setEvidenciasActuales(nuevas);
        onEvidenciasActualizadas(item.id_row, nuevas);
      }
      notifySuccess("Evidencia eliminada correctamente.");
    } catch {
      notifyError("No se pudo eliminar la evidencia.");
    } finally {
      setLoadingEtapa(null);
    }
  };

  const correlativo = esParticion
    ? item?.particion_correlativo || item?.lote_correlativo || ""
    : item?.lote_correlativo || "";

  const renderSlot = (
    etapa: Etapa,
    titulo: string,
    archivo: typeof peso_inicial,
  ) => {
    const busy = loadingEtapa === etapa;
    const disabled = loadingEtapa !== null;

    return (
      <Paper withBorder radius="md" p="sm">
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Text size="xs" fw={700} tt="uppercase" c="dimmed">
              {titulo}
            </Text>
            <Group gap="xs">
              <FileButton
                accept="image/*,application/pdf"
                disabled={disabled}
                onChange={(file) => void handleSubir(etapa, file)}
              >
                {(props) => (
                  <Button
                    {...props}
                    size="xs"
                    radius="lg"
                    variant="light"
                    color="indigo"
                    loading={busy}
                    disabled={disabled}
                    leftSection={<IconUpload size={14} />}
                  >
                    {archivo ? "Reemplazar" : "Subir archivo"}
                  </Button>
                )}
              </FileButton>
              {archivo && (
                <Button
                  size="xs"
                  radius="lg"
                  variant="light"
                  color="red"
                  disabled={disabled}
                  loading={busy}
                  leftSection={<IconTrash size={14} />}
                  onClick={() => void handleEliminar(etapa)}
                >
                  Eliminar
                </Button>
              )}
            </Group>
          </Group>

          {archivo ? (
            <ArchivoCard archivo={archivo} />
          ) : (
            <Text size="xs" c="dimmed" fs="italic">
              Sin archivo adjunto.
            </Text>
          )}
        </Stack>
      </Paper>
    );
  };

  return (
    <ModalEstandar
      opened={opened}
      close={() => {
        if (loadingEtapa === null) onClose();
      }}
      closeOnClickOutside={loadingEtapa === null}
      closeOnEscape={loadingEtapa === null}
      withCloseButton={loadingEtapa === null}
      title={`Evidencias — ${correlativo}`}
      size="lg"
    >
      <Stack gap="sm">
        {renderSlot(
          "peso_inicial",
          esDespacho ? "Peso Inicial (Tara)" : "Peso Inicial (Bruto)",
          peso_inicial,
        )}
        {renderSlot(
          "peso_final",
          esDespacho ? "Peso Final (Bruto)" : "Peso Final (Tara)",
          peso_final,
        )}

        {extras.length > 0 && (
          <Paper withBorder radius="md" p="sm">
            <Stack gap="xs">
              <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                Otros archivos adjuntos
              </Text>
              {extras.map((archivo, idx) => (
                <ArchivoCard
                  key={archivo.path_relativo || idx}
                  archivo={archivo}
                />
              ))}
            </Stack>
          </Paper>
        )}

        <Group justify="flex-end" mt="xs">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            disabled={loadingEtapa !== null}
            onClick={onClose}
          >
            Cerrar
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
