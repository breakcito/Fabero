import { IconDeviceFloppy, IconExclamationCircle } from "@tabler/icons-react";
import { Alert, Button, Grid, Loader, Select, TextInput } from "@mantine/core";
import { useRegistroPuntoPartida } from "../../hooks/useRegistroPuntoPartida";
import type { RES_PuntoPartidaProveedor } from "../../service/proveedores.responses";

interface Props {
  idProveedor: number;
  punto?: RES_PuntoPartidaProveedor | null;
  onCancel: () => void;
  onSuccess: (punto: RES_PuntoPartidaProveedor) => void;
}

export const RegistroPuntoPartida = ({
  idProveedor,
  punto,
  onCancel,
  onSuccess,
}: Props) => {
  const {
    payload,
    setField,
    handleDepartamentoChange,
    handleProvinciaChange,
    submit,
    loading,
    error,
    departamentos,
    provincias,
    distritos,
    loadingDepartamentos,
    loadingProvincias,
    loadingDistritos,
  } = useRegistroPuntoPartida(onSuccess, idProveedor, punto);

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
    label: "text-zinc-400 font-medium text-xs mb-1",
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {error && (
        <Alert
          icon={<IconExclamationCircle size={16} />}
          color="red"
          variant="filled"
        >
          {error}
        </Alert>
      )}

      <Grid>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Select
            label="Departamento"
            placeholder={loadingDepartamentos ? "Cargando..." : "Seleccione"}
            size="xs"
            radius="lg"
            searchable
            withAsterisk
            comboboxProps={{ withinPortal: true }}
            disabled={loading || loadingDepartamentos}
            rightSection={
              loadingDepartamentos ? <Loader size={16} /> : undefined
            }
            classNames={fieldClasses}
            data={departamentos.map((d) => ({
              value: String(d.id),
              label: d.nombre,
            }))}
            value={
              payload.id_departamento ? String(payload.id_departamento) : null
            }
            onChange={(val) => handleDepartamentoChange(val ? Number(val) : 0)}
          />
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Select
            label="Provincia"
            placeholder={
              loadingProvincias
                ? "Cargando..."
                : payload.id_departamento
                  ? "Seleccione"
                  : "Elija departamento"
            }
            size="xs"
            radius="lg"
            searchable
            withAsterisk
            comboboxProps={{ withinPortal: true }}
            disabled={loading || !payload.id_departamento || loadingProvincias}
            rightSection={loadingProvincias ? <Loader size={16} /> : undefined}
            classNames={fieldClasses}
            data={provincias.map((p) => ({
              value: String(p.id),
              label: p.nombre,
            }))}
            value={payload.id_provincia ? String(payload.id_provincia) : null}
            onChange={(val) => handleProvinciaChange(val ? Number(val) : 0)}
          />
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Select
            label="Distrito"
            placeholder={
              loadingDistritos
                ? "Cargando..."
                : payload.id_provincia
                  ? "Seleccione"
                  : "Elija provincia"
            }
            size="xs"
            radius="lg"
            searchable
            withAsterisk
            comboboxProps={{ withinPortal: true }}
            disabled={loading || !payload.id_provincia || loadingDistritos}
            rightSection={loadingDistritos ? <Loader size={16} /> : undefined}
            classNames={fieldClasses}
            data={distritos.map((d) => ({
              value: String(d.id),
              label: d.nombre,
            }))}
            value={payload.id_distrito ? String(payload.id_distrito) : null}
            onChange={(val) => setField("id_distrito", val ? Number(val) : 0)}
          />
        </Grid.Col>

        <Grid.Col span={{ base: 12 }}>
          <TextInput
            label="Dirección"
            placeholder="Ej. Km 12 Carretera a la Mina / Sector Sur"
            size="xs"
            radius="lg"
            withAsterisk
            maxLength={500}
            disabled={loading}
            value={payload.direccion}
            onChange={(e) =>
              setField("direccion", e.currentTarget.value.toUpperCase())
            }
            classNames={fieldClasses}
          />
        </Grid.Col>
      </Grid>

      <div className="flex justify-end gap-3 mt-2 pt-4 border-t border-zinc-800">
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
          {punto ? "Actualizar Punto" : "Guardar Punto"}
        </Button>
      </div>
    </form>
  );
};
