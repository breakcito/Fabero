import { IconDeviceFloppy, IconExclamationCircle } from "@tabler/icons-react";
import { Button, Grid, TextInput, Alert, Switch } from "@mantine/core";
import { useRegistroPlanta } from "../../hooks/useRegistroPlanta";
import type { PlantaDestinoResponse } from "../../service/plantas-destino.responses";

interface Props {
  planta?: PlantaDestinoResponse | null;
  onCancel: () => void;
  onSuccess: (p: PlantaDestinoResponse) => void;
}

export const RegistroPlanta = ({ planta, onCancel, onSuccess }: Props) => {
  const { payload, handleChange, submit, loading, error } = useRegistroPlanta(
    (p) => {
      onSuccess(p);
    },
    planta,
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {error && (
        <Alert
          icon={<IconExclamationCircle size={16} />}
          color="red"
          variant="filled"
          className="mb-2"
        >
          {error}
        </Alert>
      )}

      <Grid>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <TextInput
            withAsterisk
            label="RUC"
            placeholder="20345678901"
            size="xs"
            radius="lg"
            maxLength={11}
            value={payload.ruc || ""}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              handleChange("ruc", val);
            }}
            classNames={{
              input:
                "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
              label: "text-zinc-400 font-medium text-xs",
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <TextInput
            label="Razón Social"
            placeholder="Ej. Planta de Beneficio Metalúrgica SAC"
            size="xs"
            radius="lg"
            withAsterisk
            value={payload.razon_social || ""}
            onChange={(e) => handleChange("razon_social", e.target.value)}
            classNames={{
              input:
                "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
              label: "text-zinc-400 font-medium text-xs",
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12 }}>
          <TextInput
            label="Dirección Principal"
            placeholder="Av. Las Plantas 456, Distrito Industrial"
            size="xs"
            radius="lg"
            value={payload.direccion || ""}
            onChange={(e) => handleChange("direccion", e.target.value.toUpperCase())}
            classNames={{
              input:
                "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
              label: "text-zinc-400 font-medium text-xs",
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <TextInput
            label="Teléfono"
            placeholder="Opcional"
            size="xs"
            radius="lg"
            type="tel"
            inputMode="tel"
            maxLength={20}
            value={payload.telefono || ""}
            onChange={(e) => {
              const sanitizado = e.target.value.replace(/[^0-9+\-\s()]/g, "");
              handleChange("telefono", sanitizado);
            }}
            onKeyDown={(e) => {
              if (
                !/[0-9+\-\s()\bBackspace\bDelete\bArrowLeft\bArrowRight\bTab\bEnter]/.test(
                  e.key,
                )
              ) {
                e.preventDefault();
              }
            }}
            onPaste={(e) => {
              const textoPegado = e.clipboardData.getData("text");
              if (/[a-zA-Z]/.test(textoPegado)) {
                e.preventDefault();
              }
            }}
            classNames={{
              input:
                "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
              label: "text-zinc-400 font-medium text-xs",
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <TextInput
            label="Correo Electrónico"
            placeholder="Opcional"
            size="xs"
            radius="lg"
            value={payload.correo || ""}
            onChange={(e) => handleChange("correo", e.target.value)}
            classNames={{
              input:
                "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
              label: "text-zinc-400 font-medium text-xs",
            }}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12 }}>
          <Switch
            label="¿Se le vende mineral?"
            description="Si se activa, este cliente también se sugerirá en Programación de Despachos, Valorización Venta, Contabilidad Venta, etc."
            checked={payload.para_venta_mineral}
            onChange={(e) =>
              handleChange("para_venta_mineral", e.currentTarget.checked)
            }
            color="indigo"
            size="sm"
            disabled={loading}
          />
        </Grid.Col>
      </Grid>

      <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-zinc-800">
        <Button
          variant="subtle"
          color="gray"
          size="xs"
          radius="lg"
          disabled={loading}
          onClick={onCancel}
          classNames={{ root: "text-zinc-400 hover:bg-zinc-800" }}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          loading={loading}
          size="xs"
          radius="lg"
          leftSection={<IconDeviceFloppy size={16} />}
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20"
        >
          {planta ? "Actualizar Cliente" : "Guardar Cliente"}
        </Button>
      </div>
    </form>
  );
};
