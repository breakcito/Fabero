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
  IdentificationIcon,
  KeyIcon,
  BuildingOfficeIcon,
  TagIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { useRegistroCuentaInterno } from "../hooks/useRegistroCuentaInterno";
import type {
  RES_Cuenta,
  RES_RolDisponible,
} from "../service/cuentas.responses";
import type { RES_Empleado } from "../../../service/responses/empleado";
import type { RES_Sucursal } from "../../sucursales/service/sucursales.responses";
import type { RES_MenuEstructura } from "../../roles/service/roles.responses";
import { AccesosUsuario } from "./accesos-usuario";

interface RegistroCuentaProps {
  cuentaEdit: RES_Cuenta | null;
  onClose: () => void;
  refresh: (conEmpleados?: boolean) => void;
  roles: RES_RolDisponible[];
  empleadosSinCuenta: RES_Empleado[];
  sucursalesDisponibles: RES_Sucursal[];
  estructuraPermisos: RES_MenuEstructura[];
  loadingEstructura: boolean;
  errorEstructura: string;
  onRecargarEstructura: () => void;
}

/**
 * Alta / edición de una cuenta de usuario INTERNO (trabajador).
 */
export const RegistroCuenta = ({
  cuentaEdit,
  onClose,
  refresh,
  roles,
  empleadosSinCuenta,
  sucursalesDisponibles,
  estructuraPermisos,
  loadingEstructura,
  errorEstructura,
  onRecargarEstructura,
}: RegistroCuentaProps) => {
  const {
    form,
    updateForm,
    accesos,
    setAccesos,
    nodosPermitidos,
    loadingRol,
    loadingAccesos,
    catalogo,
    loadingCatalogo,
    loading,
    handleGuardar,
    isEdit,
  } = useRegistroCuentaInterno(cuentaEdit, onClose, refresh);

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  return (
    <Stack gap="md">
      <Group grow>
        <Select
          label="Empleado"
          placeholder="Seleccione un empleado"
          data={
            isEdit && cuentaEdit
              ? [
                  {
                    value: String(cuentaEdit.id_empleado),
                    label:
                      `${cuentaEdit.nombre_empleado ?? ""} ${cuentaEdit.apellido_empleado ?? ""}`.trim(),
                  },
                ]
              : empleadosSinCuenta.map((e: RES_Empleado) => ({
                  value: e.id_empleado.toString(),
                  label: e.nombre_completo,
                }))
          }
          value={form.id_empleado ? form.id_empleado.toString() : null}
          onChange={(val) => updateForm({ id_empleado: Number(val) })}
          disabled={isEdit || loading}
          radius="lg"
          required
          withAsterisk
          leftSection={<IdentificationIcon className="w-4 h-4 text-zinc-500" />}
          classNames={fieldClasses}
          searchable
          comboboxProps={{ withinPortal: true }}
        />

        <Select
          label="Rol de Usuario"
          placeholder="Seleccione un rol"
          data={roles.map((r: RES_RolDisponible) => ({
            value: r.id.toString(),
            label: r.nombre,
          }))}
          value={form.id_rol ? form.id_rol.toString() : null}
          onChange={(val) => updateForm({ id_rol: Number(val) })}
          radius="lg"
          required
          withAsterisk
          leftSection={<ShieldCheckIcon className="w-4 h-4 text-zinc-500" />}
          classNames={fieldClasses}
          disabled={loading}
          searchable
          comboboxProps={{ withinPortal: true }}
        />
      </Group>

      <Group grow>
        <TextInput
          label="Nombre de Usuario"
          placeholder="Ej: jdoe"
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

      <Group grow>
        <TextInput
          label="Código"
          placeholder="Ej: A-014"
          value={form.codigo}
          onChange={(e) => updateForm({ codigo: e.currentTarget.value })}
          radius="lg"
          leftSection={<TagIcon className="w-4 h-4 text-zinc-500" />}
          classNames={fieldClasses}
          disabled={loading}
        />
        <MultiSelect
          label="Sucursales Asociadas"
          placeholder="Seleccione las sucursales"
          data={sucursalesDisponibles.map((s) => ({
            value: s.id_sucursal.toString(),
            label: s.nombre,
          }))}
          value={form.sucursales.map(String)}
          onChange={(val) => updateForm({ sucursales: val.map(Number) })}
          radius="lg"
          leftSection={<BuildingOfficeIcon className="w-4 h-4 text-zinc-500" />}
          classNames={fieldClasses}
          disabled={loading}
          searchable
          clearable
          hidePickedOptions
          comboboxProps={{ withinPortal: true }}
        />
      </Group>

      {/* Permisos específicos del usuario */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="w-4 h-4 text-indigo-400" />
          <Text
            size="xs"
            fw={700}
            className="text-zinc-300 uppercase tracking-widest"
          >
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
            size="sm"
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

      {/* Nivel de acceso por vista */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4 space-y-3">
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
            nodosPermitidos={nodosPermitidos}
            loading={loadingAccesos || loadingEstructura || loadingRol}
            accesos={accesos}
            onChange={setAccesos}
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
          {isEdit ? "Guardar Cambios" : "Registrar Cuenta"}
        </Button>
      </Group>
    </Stack>
  );
};
