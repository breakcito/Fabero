import { useMemo } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  TextInput,
  Tooltip,
  Avatar,
  Text,
  Loader,
  FileButton,
  SegmentedControl,
} from "@mantine/core";
import { type DataTableColumn } from "mantine-datatable";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  UserIcon,
  KeyIcon,
  PencilSquareIcon,
  CameraIcon,
  ArrowPathIcon,
  TagIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useAuthUser } from "../../../hooks/useAuthUser";
import { useCuentas, type VistaCuentas } from "../hooks/useCuentas";
import { useEstructuraPermisos } from "../hooks/useEstructuraPermisos";
import { DataTableEstandar } from "../../../presentation/utils/datatable-estandar";
import { ModalEstandar } from "../../../presentation/utils/modal-estandar";
import { mostrarConfirmacion } from "../../../presentation/utils/modal-confirmacion";
import { RegistroCuenta } from "./registro-cuenta";
import { RegistroCuentaCliente } from "./registro-cuenta-cliente";
import type { RES_Cuenta } from "../service/cuentas.responses";
import { useSearchParams } from "react-router";

export const CuentasPage = () => {
  useTitlePage("Cuentas");
  const { usuario } = useAuthUser();

  const [searchParams] = useSearchParams();
  const adminParam = searchParams.get("admin");
  const mostrarAdmin =
    searchParams.has("admin") && adminParam !== "0" && adminParam !== "false";

  const {
    cuentasFiltradas,
    loading,
    busqueda,
    setBusqueda,
    vista,
    setVista,
    openedCreate,
    openCreate,
    closeCreate,
    selectedCuenta,
    setSelectedCuenta,
    handleOpenEdit,
    handleUpdatePhoto,
    updatingPhoto,
    handleResetearClave,
    reseteandoClave,
    handleEliminar,
    handleReactivar,
    eliminando,
    refresh,
    empleadosSinCuenta,
    sucursalesDisponibles,
    plantasDestino,
  } = useCuentas();

  const cuentasVisibles = mostrarAdmin
    ? cuentasFiltradas
    : cuentasFiltradas.filter((r) => r.id_empleado !== 1);

  // El árbol de vistas se carga aparte: el módulo se pinta igual si falla.
  const {
    estructura,
    loading: loadingEstructura,
    error: errorEstructura,
    recargar: recargarEstructura,
  } = useEstructuraPermisos();

  const esCliente = vista === "Clientes";

  /** Elimina la cuenta (borrado lógico) previa confirmación. */
  const confirmarEliminar = (cuenta: RES_Cuenta) => {
    mostrarConfirmacion({
      title: "Eliminar cuenta",
      message: (
        <>
          Se eliminará la cuenta de <strong>{cuenta.username}</strong>. Dejará
          de poder entrar al sistema y el usuario quedará libre para
          reutilizarlo. Podrás reactivarla desde esta misma lista.
        </>
      ),
      confirmLabel: "Eliminar",
      cancelLabel: "Cancelar",
      tipo: "peligro",
      onConfirm: async () => {
        await handleEliminar(cuenta);
      },
    });
  };

  /** Reactiva una cuenta eliminada previa confirmación. */
  const confirmarReactivar = (cuenta: RES_Cuenta) => {
    mostrarConfirmacion({
      title: "Reactivar cuenta",
      message: (
        <>
          La cuenta de <strong>{cuenta.username}</strong> volverá a estar activa
          y podrá entrar al sistema con sus accesos actuales.
        </>
      ),
      confirmLabel: "Reactivar",
      cancelLabel: "Cancelar",
      tipo: "info",
      onConfirm: async () => {
        await handleReactivar(cuenta);
      },
    });
  };

  const columns = useMemo<DataTableColumn<RES_Cuenta>[]>(
    () => [
      {
        accessor: "index",
        title: "#",
        width: 50,
        textAlign: "center",
      },
      {
        accessor: "identidad",
        title: esCliente ? "Cliente" : "Trabajador",

        render: (cuenta) => {
          const cliente = cuenta.tipo === "Cliente";
          if (cliente) {
            return (
              <Text size="xs" fw={700} className="text-white truncate">
                {cuenta.nombre_cliente ?? "Cliente"}
              </Text>
            );
          }

          const nombreCompleto = [
            cuenta.apellido_empleado,
            cuenta.nombre_empleado,
          ]
            .filter(Boolean)
            .join(", ");

          return (
            <Group gap="sm" wrap="nowrap">
              <div className="relative group/avatar shrink-0">
                <FileButton
                  onChange={(file) =>
                    file && handleUpdatePhoto(cuenta.id_empleado ?? 0, file)
                  }
                  accept="image/png,image/jpeg,image/jpg"
                  disabled={updatingPhoto === cuenta.id_empleado}
                >
                  {(props) => (
                    <div
                      {...props}
                      className={`relative cursor-pointer rounded-full transition-transform active:scale-95 ${
                        updatingPhoto === cuenta.id_empleado
                          ? "pointer-events-none"
                          : ""
                      }`}
                    >
                      <Avatar
                        src={cuenta.path_foto}
                        size={36}
                        radius="xl"
                        className="border border-zinc-800 group-hover/avatar:border-indigo-500/50 transition-all"
                        imageProps={{ style: { objectFit: "cover" } }}
                      >
                        <UserIcon className="w-4 h-4 text-zinc-500" />
                      </Avatar>
                      <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity">
                        {updatingPhoto === cuenta.id_empleado ? (
                          <Loader size={12} color="indigo" />
                        ) : (
                          <CameraIcon className="w-4 h-4 text-white" />
                        )}
                      </div>
                      {updatingPhoto === cuenta.id_empleado && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 z-10">
                          <Loader size={12} color="indigo" />
                        </div>
                      )}
                    </div>
                  )}
                </FileButton>
              </div>
              <Text size="xs" fw={700} className="text-white truncate">
                {nombreCompleto || "—"}
              </Text>
            </Group>
          );
        },
      },
      {
        accessor: esCliente ? "ruc_cliente" : "codigo",
        title: esCliente ? "RUC" : "Código",

        render: (cuenta) => {
          const valor = esCliente ? cuenta.ruc_cliente : cuenta.codigo;
          return valor ? (
            <Text size="xs" fw={600} className="font-mono text-zinc-300">
              {valor}
            </Text>
          ) : (
            <Text size="xs" c="dimmed">
              —
            </Text>
          );
        },
      },
      {
        accessor: "username",
        title: "Usuario",

        render: (cuenta) => {
          const cliente = cuenta.tipo === "Cliente";
          return (
            <Group gap={6} wrap="nowrap">
              {cliente ? (
                <TagIcon className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              ) : (
                <UserIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              )}
              <Text size="xs" fw={600} className="text-white">
                {cuenta.username}
              </Text>
            </Group>
          );
        },
      },
      // {
      //   accessor: "nombre_rol",
      //   title: "Rol",
      //   width: 220,
      //   render: (cuenta) => (
      //     <Badge
      //       variant="light"
      //       size="sm"
      //       color={esCliente ? "teal" : "indigo"}
      //     >
      //       {cuenta.nombre_rol}
      //     </Badge>
      //   ),
      // },
      {
        accessor: "password_plano",
        title: "Contraseña",
        render: (cuenta) => {
          const cliente = cuenta.tipo === "Cliente";
          return (
            <Group gap={6} wrap="nowrap">
              <KeyIcon className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              <Text
                size="xs"
                fw={600}
                className={
                  cliente ? "text-yellow-300 truncate" : "text-zinc-300 italic"
                }
              >
                {cliente ? (cuenta.password_plano ?? "••••••••") : "••••••••"}
              </Text>
              <Tooltip
                label="Resetear clave a 123456"
                position="top"
                withArrow
                radius="md"
              >
                <ActionIcon
                  variant="subtle"
                  size="md"
                  color="gray"
                  loading={reseteandoClave === cuenta.id_usuario}
                  disabled={reseteandoClave === cuenta.id_usuario}
                  onClick={() => handleResetearClave(cuenta)}
                  className="hover:bg-zinc-800 shrink-0"
                >
                  <ArrowPathIcon className="w-4 h-4" />
                </ActionIcon>
              </Tooltip>
            </Group>
          );
        },
      },
      {
        accessor: "estado",
        title: "Estado",
        textAlign: "center",
        render: (cuenta) => {
          const color =
            cuenta.estado === "Activo"
              ? "green"
              : cuenta.estado === "Eliminado"
                ? "red"
                : "yellow";
          return (
            <Badge variant="light" size="sm" radius="xl" color={color}>
              {cuenta.estado}
            </Badge>
          );
        },
      },
      {
        accessor: "acciones",
        title: "Acciones",
        textAlign: "center",
        width: 110,
        render: (cuenta) => {
          const isActive = cuenta.estado === "Activo";
          const esMiCuenta = cuenta.id_usuario === usuario?.id_usuario;

          return (
            <Group gap={6} justify="center" wrap="nowrap">
              <Tooltip
                label="Editar Cuenta"
                position="top"
                withArrow
                radius="md"
              >
                <ActionIcon
                  variant="subtle"
                  size="md"
                  color="gray"
                  onClick={() => handleOpenEdit(cuenta)}
                  disabled={!isActive}
                  className="hover:bg-zinc-800 shrink-0"
                >
                  <PencilSquareIcon className="w-4 h-4" />
                </ActionIcon>
              </Tooltip>

              {isActive ? (
                <Tooltip
                  label={
                    esMiCuenta
                      ? "No puede eliminar su propia cuenta"
                      : "Eliminar cuenta"
                  }
                  position="top"
                  withArrow
                  radius="md"
                >
                  <ActionIcon
                    variant="subtle"
                    size="md"
                    color="red"
                    loading={eliminando === cuenta.id_usuario}
                    disabled={esMiCuenta || eliminando === cuenta.id_usuario}
                    onClick={() => confirmarEliminar(cuenta)}
                    className="hover:bg-red-500/10 shrink-0"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </ActionIcon>
                </Tooltip>
              ) : (
                <Tooltip
                  label="Reactivar cuenta"
                  position="top"
                  withArrow
                  radius="md"
                >
                  <ActionIcon
                    variant="subtle"
                    size="md"
                    color="green"
                    loading={eliminando === cuenta.id_usuario}
                    disabled={eliminando === cuenta.id_usuario}
                    onClick={() => confirmarReactivar(cuenta)}
                    className="hover:bg-green-500/10 shrink-0"
                  >
                    <ArrowPathIcon className="w-4 h-4" />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      esCliente,
      updatingPhoto,
      reseteandoClave,
      eliminando,
      usuario?.id_usuario,
    ],
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end justify-between w-full">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end flex-1 min-w-0">
          <SegmentedControl
            size="xs"
            radius="xl"
            color="indigo"
            value={vista}
            onChange={(v) => {
              setVista(v as VistaCuentas);
              setSelectedCuenta(null);
              closeCreate();
            }}
            data={[
              { label: "Internos", value: "Internos" },
              { label: "Clientes", value: "Clientes" },
            ]}
            classNames={{
              root: "shrink-0 h-[36px] flex items-center bg-zinc-900/60 border border-zinc-800 rounded-full p-1",
              label:
                "px-4 text-[12.5px] font-semibold text-zinc-400 data-[active]:text-white",
            }}
          />

          <TextInput
            label="Buscar Cuenta"
            placeholder="Buscar por usuario, nombre o código..."
            leftSection={
              <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
            }
            value={busqueda}
            onChange={(e) => setBusqueda(e.currentTarget.value)}
            className="flex-1 min-w-0"
            radius="lg"
            size="sm"
            classNames={{
              root: "flex-1 min-w-0",
              label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
              input:
                "h-[36px] bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
            }}
          />
        </div>

        <Button
          leftSection={<PlusIcon className="w-5 h-5" />}
          onClick={() => {
            setSelectedCuenta(null);
            openCreate();
          }}
          radius="lg"
          size="sm"
          className="h-9 shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 px-6 font-semibold"
        >
          {esCliente ? "Nuevo Cliente" : "Nueva Cuenta"}
        </Button>
      </div>

      {/* Tabla de Cuentas */}
      <DataTableEstandar
        idAccessor="id_usuario"
        columns={columns}
        records={cuentasVisibles}
        loading={loading}
        initialPageSize={25}
        noRecordsText="No se encontraron cuentas registradas"
        rowClassName={(record: RES_Cuenta) =>
          record.estado === "Activo" ? "" : "opacity-55"
        }
      />

      {/* Modales */}
      <ModalEstandar
        opened={openedCreate}
        close={closeCreate}
        title={
          esCliente
            ? selectedCuenta
              ? "Editar Cliente"
              : "Registrar Nuevo Cliente"
            : selectedCuenta
              ? "Editar Cuenta"
              : "Registrar Nueva Cuenta"
        }
        size="lg"
        validateClose
      >
        {esCliente ? (
          <RegistroCuentaCliente
            cuentaEdit={selectedCuenta}
            onClose={closeCreate}
            refresh={refresh}
            plantasDestino={plantasDestino}
            estructuraPermisos={estructura}
            loadingEstructura={loadingEstructura}
            errorEstructura={errorEstructura}
            onRecargarEstructura={recargarEstructura}
          />
        ) : (
          <RegistroCuenta
            cuentaEdit={selectedCuenta}
            onClose={closeCreate}
            refresh={refresh}
            empleadosSinCuenta={empleadosSinCuenta}
            sucursalesDisponibles={sucursalesDisponibles}
            estructuraPermisos={estructura}
            loadingEstructura={loadingEstructura}
            errorEstructura={errorEstructura}
            onRecargarEstructura={recargarEstructura}
          />
        )}
      </ModalEstandar>
    </div>
  );
};
