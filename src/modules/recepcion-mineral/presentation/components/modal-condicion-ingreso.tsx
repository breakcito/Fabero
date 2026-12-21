import { useState, useEffect } from "react";
import {
  Button,
  Checkbox,
  TextInput,
  NumberInput,
  Stack,
  Grid,
  Group,
} from "@mantine/core";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import {
  payloadCorrelativoLote,
  reconstruirCorrelativo as reconstruirCorrelativoBase,
} from "../../../../shared/functions/correlativo-lote";
import { RecepcionMineralService } from "../../service/recepcion-mineral.service";

const ID_EMPRESA_DEFAULT = 1;

interface ModalCondicionIngresoProps {
  opened: boolean;
  onClose: () => void;
  /** tipo_ingreso de la unidad: determina el prefijo del correlativo (FB / LT). */
  tipoIngresoUnidad?: string | null;
  loading?: boolean;
  onConfirm: (
    idEmpresa: number,
    flags?: {
      particionar?: boolean;
      correlativo?: string;
      numero_correlativo?: number;
    },
  ) => void;
}

export const ModalCondicionIngreso = ({
  opened,
  onClose,
  tipoIngresoUnidad = null,
  loading = false,
  onConfirm,
}: ModalCondicionIngresoProps) => {
  const tipoIngresoEfectivo = tipoIngresoUnidad || "Recepción de Mineral";
  const [particionar, setParticionar] = useState(false);

  // Correlativo: se previsualiza el que se generará y el usuario puede
  // ajustarlo. Si lo cambia, el lote queda con código temporal.
  const [correlativoAuto, setCorrelativoAuto] = useState("");
  const [correlativo, setCorrelativo] = useState("");
  const [numeroCorrelativo, setNumeroCorrelativo] = useState<string>("");
  const [numeroCorrelativoAuto, setNumeroCorrelativoAuto] = useState("");
  const [loadingCorrelativo, setLoadingCorrelativo] = useState(false);

  /**
   * Modo de correlativo manual.
   *
   * - Marcado: ambos inputs se limpian, el N° correlativo queda en NULL en BD
   *   y el correlativo se escribe a mano.
   * - Desmarcado: se restaura el correlativo generado por secuencia.
   */
  const [correlativoManual, setCorrelativoManual] = useState(false);

  const [prevAbierto, setPrevAbierto] = useState(opened);
  if (opened !== prevAbierto) {
    setPrevAbierto(opened);
    if (opened) {
      setParticionar(false);
      setCorrelativoAuto("");
      setCorrelativo("");
      setNumeroCorrelativo("");
      setNumeroCorrelativoAuto("");
      setCorrelativoManual(false);
    }
  }

  /**
   * Previsualiza el correlativo del próximo lote para la empresa por defecto
   * y tipo de ingreso de la unidad.
   */
  useEffect(() => {
    if (!opened) return;

    let cancelado = false;

    const cargarPreview = async () => {
      setLoadingCorrelativo(true);
      try {
        const resp = await RecepcionMineralService.preview_correlativo_lote({
          id_empresa: ID_EMPRESA_DEFAULT,
          tipo_ingreso: tipoIngresoEfectivo,
        });
        if (cancelado) return;
        if (resp.success && resp.data) {
          setCorrelativoAuto(resp.data.correlativo);
          setCorrelativo(resp.data.correlativo);
          setNumeroCorrelativoAuto(String(resp.data.numero_correlativo));
          setNumeroCorrelativo(String(resp.data.numero_correlativo));
        }
      } catch (e) {
        console.error("Error al previsualizar el correlativo del lote", e);
      } finally {
        if (!cancelado) setLoadingCorrelativo(false);
      }
    };

    void cargarPreview();

    return () => {
      cancelado = true;
    };
  }, [opened, tipoIngresoEfectivo]);

  /**
   * Reconstruye el correlativo conservando el año, el prefijo y el ancho de
   * ceros del correlativo generado (ej. `26-FB-00005` -> `26-FB-00012`).
   */
  const reconstruirCorrelativo = (numero: number) =>
    reconstruirCorrelativoBase(correlativoAuto, numero);

  /**
   * Cambia el modo del correlativo.
   *
   * - Manual: ambos inputs quedan vacíos (en BD `numero_correlativo` queda en NULL).
   * - Secuencia: se restaura el correlativo generado y su N° correspondiente.
   */
  const handleCambiarModoCorrelativo = (manual: boolean) => {
    setCorrelativoManual(manual);

    if (manual) {
      setCorrelativo("");
      setNumeroCorrelativo("");
      return;
    }

    setCorrelativo(correlativoAuto);
    setNumeroCorrelativo(numeroCorrelativoAuto);
  };

  const handleNumeroChange = (valor: string | number) => {
    const texto = String(valor);
    setNumeroCorrelativo(texto);
    if (correlativoManual) return;

    const numero = Number(texto);
    if (texto !== "" && !Number.isNaN(numero) && numero > 0) {
      setCorrelativo(reconstruirCorrelativo(numero));
    }
  };

  /**
   * El correlativo solo se escribe a mano en modo manual. En modo secuencia
   * se recalcula a partir del N° correlativo.
   */
  const handleCorrelativoChange = (valor: string) => {
    if (!correlativoManual) return;
    setCorrelativo(valor.toUpperCase());
  };

  const handleConfirm = () => {
    const payload: {
      particionar?: boolean;
      correlativo?: string;
      numero_correlativo?: number;
    } = {};

    if (particionar) {
      payload.particionar = true;
    }

    Object.assign(
      payload,
      payloadCorrelativoLote({
        manual: correlativoManual,
        correlativo,
        numeroCorrelativo,
        numeroCorrelativoAuto,
        correlativoAuto,
      }),
    );

    onConfirm(ID_EMPRESA_DEFAULT, payload);
  };
  return (
    <ModalEstandar
      opened={opened}
      close={() => {
        if (!loading) onClose();
      }}
      title="Nuevo Lote"
      size="md"
      rightSection={
        <Checkbox
          label="Particionar"
          checked={particionar}
          disabled={loading}
          onChange={(e) => setParticionar(e.currentTarget.checked)}
          color="indigo"
          size="xs"
        />
      }
      validateClose={!loading}
    >
      <Stack gap="md" p="xs">
        {/* Modo del correlativo: manual (N° correlativo en NULL) o secuencia */}
        <Checkbox
          label="Correlativo manual"
          checked={correlativoManual}
          onChange={(e) =>
            handleCambiarModoCorrelativo(e.currentTarget.checked)
          }
          color="indigo"
          size="xs"
          disabled={loadingCorrelativo || loading}
        />

        {/* Correlativo y N° correlativo: solo uno de los dos es editable */}
        <Grid gutter="xs">
          <Grid.Col span={{ base: 12, sm: 8 }}>
            <TextInput
              label="Correlativo"
              placeholder={
                loadingCorrelativo ? "Generando..." : "Ej: 26-FB-005"
              }
              value={correlativo}
              onChange={(e) => handleCorrelativoChange(e.target.value)}
              disabled={loadingCorrelativo || loading || !correlativoManual}
              size="xs"
              radius="lg"
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <NumberInput
              label="N° Correlativo"
              placeholder=""
              value={numeroCorrelativo}
              onChange={handleNumeroChange}
              disabled
              size="xs"
              radius="lg"
            />
          </Grid.Col>
        </Grid>

        <Group justify="flex-end" gap="xs" mt="xs">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            disabled={loading}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            color="indigo"
            size="xs"
            radius="lg"
            loading={loading}
            disabled={
              loading ||
              loadingCorrelativo ||
              (correlativoManual && !correlativo.trim())
            }
            onClick={handleConfirm}
          >
            Generar Lote
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
