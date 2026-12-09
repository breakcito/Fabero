import {
  ActionIcon,
  Button,
  Group,
  TextInput,
  Tooltip,
  Avatar,
  Text,
  Stack,
  Skeleton,
  Loader,
  FileButton,
  SegmentedControl,
} from "@mantine/core";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  UserIcon,
  KeyIcon,
  PencilSquareIcon,
  Squares2X2Icon,
  CameraIcon,
  ArrowPathIcon,
  BuildingStorefrontIcon,
  TagIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useAuthUser } from "../../../hooks/useAuthUser";
import { useCuentas, type VistaCuentas } from "../hooks/useCuentas";
import { useEstructuraPermisos } from "../hooks/useEstructuraPermisos";
import { ModalEstandar } from "../../../presentation/utils/modal-estandar";
import { mostrarConfirmacion } from "../../../presentation/utils/modal-confirmacion";
import { RegistroCuenta } from "./registro-cuenta";
import { RegistroCuentaCliente } from "./registro-cuenta-cliente";
import type { RES_Cuenta } from "../service/cuentas.responses";
import { useSearchParams } from "react-router";

export const CuentasPage = () => {
  useTitlePage("Usuarios y Cuentas");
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

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        <Group gap="md" wrap="nowrap" className="flex-1 min-w-0">
          <div className="relative top-3">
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
                root: "bg-zinc-900/60 border border-zinc-800 rounded-full p-1 shrink-0",
                label:
                  "px-4 text-[12.5px] font-semibold text-zinc-400 data-[active]:text-white",
              }}
            />
          </div>

          <TextInput
            label="Buscar Cuenta"
            placeholder="Buscar por usuario, nombre o código..."
            leftSection={
              <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
            }
            value={busqueda}
            onChange={(e) => setBusqueda(e.currentTarget.value)}
            className="flex-1 min-w-64"
            radius="lg"
            size="sm"
            classNames={{
              label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
              input:
                "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
            }}
          />
        </Group>
        <div className="relative top-3">
          <Button
            leftSection={<PlusIcon className="w-5 h-5" />}
            onClick={() => {
              setSelectedCuenta(null);
              openCreate();
            }}
            radius="lg"
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 shrink-0 px-6 font-semibold"
          >
            {esCliente ? "Nuevo Cliente" : "Nueva Cuenta"}
          </Button>
        </div>
      </div>

      {/* Grid de Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="flex flex-col bg-zinc-900/40 border border-zinc-800/60 rounded-3xl p-5 gap-4"
            >
              <div className="flex items-center gap-4">
                <Skeleton height={56} width={56} circle />
                <div className="space-y-2 flex-1">
                  <Skeleton height={14} width="80%" radius="sm" />
                  <Skeleton height={16} width="40%" radius="sm" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-zinc-950/40 rounded-2xl p-3 border border-zinc-800/40 space-y-2">
                  <Skeleton height={8} width="40%" radius="xs" />
                  <Skeleton height={12} width="100%" radius="xs" />
                </div>
                <div className="bg-zinc-950/40 rounded-2xl p-3 border border-zinc-800/40 space-y-2">
                  <Skeleton height={8} width="40%" radius="xs" />
                  <Skeleton height={12} width="100%" radius="xs" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : cuentasVisibles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/20 rounded-2xl border border-dashed border-zinc-800">
          <Squares2X2Icon className="w-10 h-10 text-zinc-700 mb-3" />
          <p className="text-zinc-500 text-sm font-medium">
            No se encontraron cuentas registradas
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cuentasVisibles.map((cuenta) => {
            const isActive = cuenta.estado === "Activo";
            const cliente = cuenta.tipo === "Cliente";
            const esMiCuenta = cuenta.id_usuario === usuario?.id_usuario;

            return (
              <div
                key={cuenta.id_usuario}
                className={`group flex flex-col bg-zinc-900/40 border border-zinc-800/60 rounded-3xl p-5 gap-4 hover:border-indigo-500/30 hover:bg-zinc-900/60 transition-all duration-300 relative overflow-hidden ${
                  isActive ? "" : "opacity-50"
                }`}
              >
                {/* Decorative Gradient */}
                <div className="absolute -top-10 -right-10 w-24 h-24 bg-indigo-500/5 blur-3xl group-hover:bg-indigo-500/10 transition-colors" />

                {/* Row 2: Identidad */}
                <div className="flex items-center gap-4">
                  {cliente ? (
                    <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
                      <BuildingStorefrontIcon className="w-6 h-6 text-teal-400" />
                    </div>
                  ) : (
                    <div className="relative group/avatar">
                      <FileButton
                        onChange={(file) =>
                          file &&
                          handleUpdatePhoto(cuenta.id_empleado ?? 0, file)
                        }
                        accept="image/png,image/jpeg,image/jpg"
                        disabled={updatingPhoto === cuenta.id_empleado}
                      >
                        {(props) => (
                          <div
                            {...props}
                            className={`relative cursor-pointer rounded-full transition-transform active:scale-95 ${updatingPhoto === cuenta.id_empleado ? "pointer-events-none" : ""}`}
                          >
                            <Avatar
                              src={cuenta.path_foto}
                              size={56}
                              radius="xl"
                              className="border-2 border-zinc-800 group-hover/avatar:border-indigo-500/50 transition-all shadow-xl"
                              imageProps={{ style: { objectFit: "cover" } }}
                            >
                              <UserIcon className="w-6 h-6 text-zinc-700" />
                            </Avatar>

                            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity">
                              {updatingPhoto === cuenta.id_empleado ? (
                                <Loader size="xs" color="indigo" />
                              ) : (
                                <CameraIcon className="w-5 h-5 text-white" />
                              )}
                            </div>

                            {updatingPhoto === cuenta.id_empleado && (
                              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 z-10">
                                <Loader size="xs" color="indigo" />
                              </div>
                            )}
                          </div>
                        )}
                      </FileButton>
                    </div>
                  )}

                  <Stack gap={2} className="min-w-0">
                    <Text
                      size="sm"
                      fw={800}
                      className="text-white line-clamp-1 group-hover:text-indigo-200 transition-colors"
                    >
                      {cliente
                        ? (cuenta.nombre_cliente ?? "Cliente")
                        : [cuenta.apellido_empleado, cuenta.nombre_empleado]
                            .filter(Boolean)
                            .join(", ")}
                    </Text>
                    <Group gap={8}>
                      <Tooltip
                        label="Editar Cuenta"
                        position="top"
                        withArrow
                        radius="md"
                      >
                        <ActionIcon
                          variant="subtle"
                          size="xs"
                          color="zinc"
                          onClick={() => handleOpenEdit(cuenta)}
                          disabled={!isActive}
                          className="hover:bg-zinc-800 shrink-0"
                        >
                          <PencilSquareIcon className="w-3.5 h-3.5" />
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
                            size="xs"
                            color="red"
                            loading={eliminando === cuenta.id_usuario}
                            disabled={
                              esMiCuenta || eliminando === cuenta.id_usuario
                            }
                            onClick={() => confirmarEliminar(cuenta)}
                            className="hover:bg-red-500/10 shrink-0"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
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
                            size="xs"
                            color="green"
                            loading={eliminando === cuenta.id_usuario}
                            disabled={eliminando === cuenta.id_usuario}
                            onClick={() => confirmarReactivar(cuenta)}
                            className="hover:bg-green-500/10 shrink-0"
                          >
                            <ArrowPathIcon className="w-3.5 h-3.5" />
                          </ActionIcon>
                        </Tooltip>
                      )}
                    </Group>
                  </Stack>
                </div>

                {/* Row 2.5: Datos de Acceso */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-zinc-950/40 rounded-2xl p-3 border border-zinc-800/40">
                    <Text
                      size="10px"
                      fw={800}
                      color="dimmed"
                      className="uppercase tracking-widest mb-2.5 italic"
                    >
                      Usuario
                    </Text>
                    <div className="flex items-center justify-between gap-2">
                      <Group gap="xs" className="min-w-0">
                        {cliente ? (
                          <TagIcon className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        ) : (
                          <UserIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        )}
                        <Text
                          size="xs"
                          fw={700}
                          className="text-white truncate"
                        >
                          {cuenta.username}
                        </Text>
                      </Group>
                    </div>
                  </div>

                  <div className="bg-zinc-950/40 rounded-2xl p-3 border border-zinc-800/40">
                    <Text
                      size="10px"
                      fw={800}
                      color="dimmed"
                      className="uppercase tracking-widest mb-2.5 italic"
                    >
                      Contraseña
                    </Text>
                    <Group gap="xs" justify="space-between" wrap="nowrap">
                      <Group gap="xs" className="min-w-0">
                        <KeyIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <Text
                          size="xs"
                          fw={700}
                          className={
                            cliente
                              ? "text-amber-300 truncate"
                              : "text-zinc-200 italic"
                          }
                        >
                          {cliente
                            ? (cuenta.password_plano ?? "••••••••")
                            : "••••••••"}
                        </Text>
                      </Group>
                      <Tooltip
                        label="Resetear clave a 123456"
                        position="top"
                        withArrow
                        radius="md"
                      >
                        <ActionIcon
                          variant="subtle"
                          size="xs"
                          color="zinc"
                          loading={reseteandoClave === cuenta.id_usuario}
                          disabled={reseteandoClave === cuenta.id_usuario}
                          onClick={() => handleResetearClave(cuenta)}
                          className="hover:bg-zinc-800 shrink-0"
                        >
                          <ArrowPathIcon className="w-3.5 h-3.5" />
                        </ActionIcon>
                      </Tooltip>
                    </Group>
                  </div>
                </div>

                {/* Código del trabajador / RUC del cliente */}
                {cliente
                  ? cuenta.ruc_cliente && (
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                        <TagIcon className="w-3 h-3" />
                        <span className="uppercase tracking-wider">RUC</span>
                        <span className="font-bold text-zinc-300">
                          {cuenta.ruc_cliente}
                        </span>
                      </div>
                    )
                  : cuenta.codigo && (
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                        <TagIcon className="w-3 h-3" />
                        <span className="uppercase tracking-wider">Código</span>
                        <span className="font-bold text-zinc-300">
                          {cuenta.codigo}
                        </span>
                      </div>
                    )}
              </div>
            );
          })}
        </div>
      )}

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
