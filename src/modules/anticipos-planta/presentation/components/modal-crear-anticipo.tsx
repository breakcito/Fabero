import { useState } from "react";
import {
  Stack,
  TextInput,
  NumberInput,
  Select,
  Loader,
  Group,
  Button,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { z } from "zod";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { RegistroClienteSimple } from "../../../../presentation/utils/registro-cliente-simple";
import { useNotify } from "../../../../hooks/useNotify";
import type { DTO_CrearAnticipoPlanta } from "../../service/anticipos-planta.requests";

interface ModalCrearAnticipoPlantaProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (dto: DTO_CrearAnticipoPlanta) => Promise<boolean>;
  plantas: Array<{ id: number; ruc: string; razon_social: string }>;
  loadingPlantas: boolean;
  submitting: boolean;
  onPlantaCreada?: (planta: {
    id: number;
    ruc: string;
    razon_social: string;
  }) => void;
}

const anticipoPlantaSchema = z.object({
  id_planta: z
    .number({ message: "Debe seleccionar una planta destino." })
    .min(1, "Debe seleccionar una planta destino."),
  codigo_comprobante: z
    .string()
    .trim()
    .min(1, "Debe ingresar el código de comprobante."),
  saldo_inicial: z
    .number({ message: "Debe ingresar el saldo inicial." })
    .min(0.01, "El saldo inicial debe ser mayor a 0."),
});

export const ModalCrearAnticipoPlanta = ({
  opened,
  onClose,
  onSubmit,
  plantas,
  loadingPlantas,
  submitting,
  onPlantaCreada,
}: ModalCrearAnticipoPlantaProps) => {
  const { notifyError } = useNotify();

  const [idPlanta, setIdPlanta] = useState<string | null>(null);
  const [codigoComprobante, setCodigoComprobante] = useState<string>("");
  const [saldoInicial, setSaldoInicial] = useState<number | string>("");
  const [evidencias, setEvidencias] = useState<File[]>([]);
  const [modalClienteOpen, setModalClienteOpen] = useState(false);

  const handleReset = () => {
    setIdPlanta(null);
    setCodigoComprobante("");
    setSaldoInicial("");
    setEvidencias([]);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async () => {
    const rawDto = {
      id_planta: idPlanta ? Number(idPlanta) : 0,
      codigo_comprobante: codigoComprobante.trim() || undefined,
      saldo_inicial:
        typeof saldoInicial === "number" ? saldoInicial : Number(saldoInicial),
    };

    const parseResult = anticipoPlantaSchema.safeParse(rawDto);
    if (!parseResult.success) {
      const errorMsg =
        parseResult.error.issues[0]?.message || "Datos inválidos";
      notifyError(errorMsg);
      return;
    }

    const dto: DTO_CrearAnticipoPlanta = {
      ...parseResult.data,
      evidencias,
    };

    const success = await onSubmit(dto);
    if (success) {
      handleClose();
    }
  };

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  return (
    <ModalEstandar
      opened={opened}
      close={handleClose}
      title="Nuevo Anticipo"
      size="lg"
      validateClose
    >
      <Stack gap="md">
        {/* Planta Destino + Código Comprobante + Monto Inicial en la misma fila */}
        {/* Planta Destino */}
        <Group gap={6} align="flex-end" wrap="nowrap">
          <Select
            label="Cliente:"
            placeholder={
              loadingPlantas ? "Cargando clientes..." : "Seleccione un cliente"
            }
            searchable
            disabled={loadingPlantas}
            rightSection={loadingPlantas ? <Loader size={16} /> : undefined}
            data={plantas.map((p) => ({
              value: String(p.id),
              label: `${p.razon_social} (${p.ruc})`,
            }))}
            value={idPlanta}
            onChange={setIdPlanta}
            classNames={fieldClasses}
            className="flex-1"
            size="xs"
            radius="lg"
            required
            comboboxProps={{ withinPortal: true }}
          />
          <Tooltip label="Registrar nuevo cliente" withArrow>
            <ActionIcon
              variant="light"
              color="indigo"
              size={30}
              radius="lg"
              onClick={() => setModalClienteOpen(true)}
            >
              <IconPlus size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
        <Group grow gap="md" align="flex-end">
          {/* Código Comprobante */}
          <TextInput
            label="Factura:"
            placeholder="Ej: COMP-2026-0001"
            maxLength={30}
            value={codigoComprobante}
            onChange={(e) => setCodigoComprobante(e.currentTarget.value.toUpperCase())}
            classNames={fieldClasses}
            size="xs"
            radius="lg"
            required
          />

          {/* Saldo / Monto Inicial */}
          <NumberInput
            label="Monto Inicial del Anticipo:"
            placeholder="0.00"
            value={saldoInicial}
            onChange={setSaldoInicial}
            min={0.01}
            fixedDecimalScale
            classNames={fieldClasses}
            size="xs"
            radius="lg"
            prefix="$ "
            required
          />
        </Group>

        {/* Archivos / Evidencias */}
        <div className="mt-1.5">
          <MultiFilePicker
            files={evidencias}
            onFilesChange={setEvidencias}
            label="Evidencias / Comprobantes (Opcional)"
          />
        </div>

        <Group justify="end" mt="md" gap="xs">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancelar
          </Button>
          <Button
            color="teal"
            size="xs"
            radius="lg"
            onClick={handleSubmit}
            loading={submitting}
          >
            Guardar Anticipo
          </Button>
        </Group>
      </Stack>

      <ModalEstandar
        opened={modalClienteOpen}
        close={() => setModalClienteOpen(false)}
        title="Registrar Cliente (Planta Destino)"
        size="md"
      >
        <RegistroClienteSimple
          paraVentaMineral
          onCancel={() => setModalClienteOpen(false)}
          onSuccess={(nuevo) => {
            onPlantaCreada?.({
              id: nuevo.id,
              ruc: nuevo.ruc,
              razon_social: nuevo.razon_social,
            });
            setIdPlanta(String(nuevo.id));
            setModalClienteOpen(false);
          }}
        />
      </ModalEstandar>
    </ModalEstandar>
  );
};
