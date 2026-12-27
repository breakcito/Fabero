import { useEffect, useState } from "react";
import { Button, Group, Loader, Select, Stack, TextInput } from "@mantine/core";
import { z } from "zod";
import { AuxService } from "../../../../service/auxiliar.service";
import { ProveedoresService } from "../../../proveedores-mineros/service/proveedores.service";
import type { RES_PuntoPartidaProveedor } from "../../../proveedores-mineros/service/proveedores.responses";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import type { RES_PuntoLlegadaCliente } from "../../../plantas-destino/service/plantas-destino.responses";
import type {
  RES_Departamento,
  RES_Distrito,
  RES_Provincia,
} from "../../../sucursales/service/sucursales.responses";
import { useNotify } from "../../../../hooks/useNotify";

const SchemaPuntoOrigen = z.object({
  id_departamento: z.number().int().min(1, "Seleccione el departamento"),
  id_provincia: z.number().int().min(1, "Seleccione la provincia"),
  id_distrito: z.number().int().min(1, "Seleccione el distrito"),
  direccion: z.string().trim().min(1, "Ingrese la dirección").max(500, "Máximo 500 caracteres"),
});

type Props =
  | {
      idProveedor: number;
      idCliente?: undefined;
      onSuccess: (punto: RES_PuntoPartidaProveedor) => void;
      onCancel: () => void;
    }
  | {
      idCliente: number;
      idProveedor?: undefined;
      onSuccess: (punto: RES_PuntoLlegadaCliente) => void;
      onCancel: () => void;
    };

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
  label: "text-zinc-300 text-xs font-medium mb-1",
};

export const RegistroPuntoOrigenForm = (props: Props) => {
  const { onCancel } = props;
  const { notifySuccess, notifyError } = useNotify();
  const [departamentos, setDepartamentos] = useState<RES_Departamento[]>([]);
  const [provincias, setProvincias] = useState<RES_Provincia[]>([]);
  const [distritos, setDistritos] = useState<RES_Distrito[]>([]);
  const [loadingDepartamentos, setLoadingDepartamentos] = useState(false);
  const [loadingProvincias, setLoadingProvincias] = useState(false);
  const [loadingDistritos, setLoadingDistritos] = useState(false);
  const [saving, setSaving] = useState(false);

  const [idDepartamento, setIdDepartamento] = useState(0);
  const [idProvincia, setIdProvincia] = useState(0);
  const [idDistrito, setIdDistrito] = useState(0);
  const [direccion, setDireccion] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingDepartamentos(true);
    AuxService.get_departamentos()
      .then((res) => {
        if (active && res.success) setDepartamentos(res.data);
      })
      .catch(() => {
        if (active) notifyError("No se pudieron cargar los departamentos.");
      })
      .finally(() => {
        if (active) setLoadingDepartamentos(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDepartamentoChange = async (depId: number) => {
    setIdDepartamento(depId);
    setIdProvincia(0);
    setIdDistrito(0);
    setProvincias([]);
    setDistritos([]);
    if (depId <= 0) return;

    setLoadingProvincias(true);
    try {
      const res = await AuxService.get_provincias(depId);
      if (res.success) setProvincias(res.data);
    } catch {
      notifyError("No se pudieron cargar las provincias.");
    } finally {
      setLoadingProvincias(false);
    }
  };

  const handleProvinciaChange = async (provId: number) => {
    setIdProvincia(provId);
    setIdDistrito(0);
    setDistritos([]);
    if (provId <= 0) return;

    setLoadingDistritos(true);
    try {
      const res = await AuxService.get_distritos(provId);
      if (res.success) setDistritos(res.data);
    } catch {
      notifyError("No se pudieron cargar los distritos.");
    } finally {
      setLoadingDistritos(false);
    }
  };

  const handleSubmit = async () => {
    const parsed = SchemaPuntoOrigen.safeParse({
      id_departamento: idDepartamento,
      id_provincia: idProvincia,
      id_distrito: idDistrito,
      direccion,
    });
    if (!parsed.success) {
      notifyError(parsed.error.issues[0].message);
      return;
    }

    setSaving(true);
    try {
      if (props.idCliente !== undefined) {
        const creado = await PlantasDestinoService.crearPuntoLlegada({
          id_cliente: props.idCliente,
          ...parsed.data,
        });
        notifySuccess("Punto de origen registrado correctamente.");
        props.onSuccess(creado);
      } else {
        const creado = await ProveedoresService.crearPuntoPartidaProveedor({
          id_proveedor: props.idProveedor,
          ...parsed.data,
        });
        notifySuccess("Punto de origen registrado correctamente.");
        props.onSuccess(creado);
      }
    } catch {
      notifyError("No se pudo registrar el punto de origen.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack gap="sm">
      <Select
        label="Departamento"
        placeholder={
          loadingDepartamentos ? "Cargando..." : "Seleccione departamento"
        }
        searchable
        required
        withAsterisk
        size="xs"
        radius="lg"
        disabled={saving || loadingDepartamentos}
        rightSection={loadingDepartamentos ? <Loader size={14} /> : undefined}
        comboboxProps={{ withinPortal: true, zIndex: 1300 }}
        classNames={fieldClasses}
        data={departamentos.map((d) => ({
          value: String(d.id),
          label: d.nombre,
        }))}
        value={idDepartamento > 0 ? String(idDepartamento) : null}
        onChange={(val) => void handleDepartamentoChange(val ? Number(val) : 0)}
      />

      <Select
        label="Provincia"
        placeholder={
          idDepartamento > 0
            ? loadingProvincias
              ? "Cargando..."
              : "Seleccione provincia"
            : "Seleccione primero un departamento"
        }
        searchable
        required
        withAsterisk
        size="xs"
        radius="lg"
        disabled={saving || idDepartamento <= 0 || loadingProvincias}
        rightSection={loadingProvincias ? <Loader size={14} /> : undefined}
        comboboxProps={{ withinPortal: true, zIndex: 1300 }}
        classNames={fieldClasses}
        data={provincias.map((p) => ({ value: String(p.id), label: p.nombre }))}
        value={idProvincia > 0 ? String(idProvincia) : null}
        onChange={(val) => void handleProvinciaChange(val ? Number(val) : 0)}
      />

      <Select
        label="Distrito"
        placeholder={
          idProvincia > 0
            ? loadingDistritos
              ? "Cargando..."
              : "Seleccione distrito"
            : "Seleccione primero una provincia"
        }
        searchable
        required
        withAsterisk
        size="xs"
        radius="lg"
        disabled={saving || idProvincia <= 0 || loadingDistritos}
        rightSection={loadingDistritos ? <Loader size={14} /> : undefined}
        comboboxProps={{ withinPortal: true, zIndex: 1300 }}
        classNames={fieldClasses}
        data={distritos.map((d) => ({ value: String(d.id), label: d.nombre }))}
        value={idDistrito > 0 ? String(idDistrito) : null}
        onChange={(val) => setIdDistrito(val ? Number(val) : 0)}
      />

      <TextInput
        label="Dirección"
        placeholder="Ej. Sector Mina Norte Km 12"
        required
        withAsterisk
        maxLength={500}
        size="xs"
        radius="lg"
        disabled={saving}
        classNames={fieldClasses}
        value={direccion}
        onChange={(e) => setDireccion(e.currentTarget.value.toUpperCase())}
      />

      <Group justify="flex-end" gap="sm" mt="md">
        <Button
          variant="subtle"
          color="gray"
          size="xs"
          radius="lg"
          disabled={saving}
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          size="xs"
          radius="lg"
          loading={saving}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
          onClick={() => void handleSubmit()}
        >
          Guardar Punto
        </Button>
      </Group>
    </Stack>
  );
};
