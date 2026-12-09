import {
  TextInput,
  Select,
  Button,
  Stack,
  Group,
  PasswordInput,
  MultiSelect,
  Text,
  Loader,
  Alert,
} from "@mantine/core";
import {
  UserIcon,
  ShieldCheckIcon,
  KeyIcon,
  BuildingStorefrontIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { useRegistroCuentaCliente } from "../hooks/useRegistroCuentaCliente";
import type { RES_Cuenta } from "../service/cuentas.responses";
import type { PlantaDestinoSimple } from "../hooks/useCuentas";
import type { RES_MenuEstructura } from "../../roles/service/roles.responses";
import { AccesosUsuario } from "./accesos-usuario";

interface RegistroCuentaClienteProps {
  cuentaEdit: RES_Cuenta | null;
  onClose: () => void;
  refresh: (conEmpleados?: boolean) => void;
  plantasDestino: PlantaDestinoSimple[];
  estructuraPermisos: RES_MenuEstructura[];
  loadingEstructura: boolean;
  errorEstructura: string;
  onRecargarEstructura: () => void;
}

/**
 * Alta / edición de una cuenta de CLIENTE (planta destino).
 *
 * El username se autocompleta con el RUC del cliente y la clave se guarda
 * además en plano para poder recuperarla si la olvidan.
 */
export const RegistroCuentaCliente = ({
  cuentaEdit,
  onClose,
  refresh,
  plantasDestino,
  estructuraPermisos,
  loadingEstructura,
  errorEstructura,
  onRecargarEstructura,
}: RegistroCuentaClienteProps) => {
  const {
    form,
    updateForm,
    seleccionarCliente,
    accesos,
    setAccesos,
    loadingAccesos,
    catalogo,
    loadingCatalogo,
    loading,
    handleGuardar,
    isEdit,
  } = useRegistroCuentaCliente(cuentaEdit, onClose, refresh);

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  return (
    <Stack gap="md">

      <Select
        label="Cliente"
        placeholder="Seleccione el cliente"
        data={plantasDestino.map((p) => ({
          value: p.id.toString(),
          label: `${p.razon_social} — ${p.ruc}`,
        }))}
        value={form.id_cliente ? form.id_cliente.toString() : null}
        onChange={(val) => {
          const id = Number(val);
          const planta = plantasDestino.find((p) => p.id === id);
          if (planta) seleccionarCliente(planta.id, planta.ruc);
        }}
        disabled={isEdit || loading}
        radius="lg"
        required
        withAsterisk
        leftSection={<BuildingStorefrontIcon className="w-4 h-4 text-zinc-500" />}
        classNames={fieldClasses}
        searchable
        comboboxProps={{ withinPortal: true }}
      />

      <Group grow>
        <TextInput
          label="Usuario/RUC"
          placeholder="Ej: 20512345678"
          value={form.username}
          onChange={(e) => updateForm({ username: e.currentTarget.value })}
          radius="lg"
          required
          withAsterisk
          leftSection={<UserIcon className="w-4 h-4 text-zinc-500" />}
          classNames={fieldClasses}
          disabled={loading}
        />

        <PasswordInput
          label={isEdit ? "Nueva Contraseña" : "Contraseña"}
          placeholder={isEdit ? "Nueva contraseña..." : "Mínimo 6 caracteres"}
          value={form.password}
          onChange={(e) => updateForm({ password: e.currentTarget.value })}
          radius="lg"
          required={!isEdit}
          withAsterisk={!isEdit}
          leftSection={<KeyIcon className="w-4 h-4 text-zinc-500" />}
          classNames={{
            ...fieldClasses,
            innerInput: "text-white placeholder:text-zinc-500",
            visibilityToggle:
              "text-zinc-500 hover:text-zinc-300 transition-colors",
          }}
          disabled={loading}
        />
      </Group>

      {/* Permisos específicos del usuario */}
      <div className="mt-1 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="w-4 h-4 text-indigo-400" />
          <Text size="xs" fw={700} className="text-zinc-300 uppercase tracking-widest">
            Permisos
          </Text>
        </div>

        {loadingCatalogo ? (
          <Group gap="xs" justify="center" py="md">
            <Loader size="xs" color="indigo" />
            <Text size="xs" className="text-zinc-500">
              Cargando catálogo de permisos...
            </Text>
          </Group>
        ) : (
          <MultiSelect
            placeholder="Seleccione los permisos concedidos"
            data={catalogo.map((item) => ({
              value: item.codigo,
              label: item.nombre,
            }))}
            value={form.permisos}
            onChange={(val) => updateForm({ permisos: val })}
            size="xs"
            radius="lg"
            searchable
            clearable
            hidePickedOptions
            comboboxProps={{ withinPortal: true }}
            classNames={fieldClasses}
            disabled={loading}
          />
        )}
      </div>

      {/* Vistas habilitadas (siempre Visor para Cliente) */}
      <div className=" space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="w-4 h-4 text-teal-400" />
          <Text
            size="xs"
            fw={700}
            className="text-zinc-300 uppercase tracking-widest"
          >
            Acceso por vista
          </Text>
        </div>

        {errorEstructura ? (
          <Alert
            variant="light"
            color="red"
            icon={<ExclamationTriangleIcon className="w-4 h-4" />}
            className="text-xs"
          >
            <div className="flex items-center justify-between gap-3">
              <span>{errorEstructura}</span>
              <Button
                size="compact-xs"
                variant="light"
                color="red"
                onClick={onRecargarEstructura}
              >
                Reintentar
              </Button>
            </div>
          </Alert>
        ) : (
          <AccesosUsuario
            estructura={estructuraPermisos}
            loading={loadingAccesos || loadingEstructura}
            accesos={accesos}
            onChange={setAccesos}
            soloLectura
          />
        )}
      </div>

      <Group justify="flex-end" gap="md" mt="xl">
        <Button
          variant="subtle"
          onClick={onClose}
          disabled={loading}
          radius="lg"
          size="sm"
          className="text-zinc-400 hover:text-white hover:bg-zinc-800/50"
        >
          Cancelar
        </Button>
        <Button
          onClick={handleGuardar}
          loading={loading}
          radius="lg"
          size="sm"
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 px-8"
        >
          {isEdit ? "Guardar Cambios" : "Registrar Cliente"}
        </Button>
      </Group>
    </Stack>
  );
};
