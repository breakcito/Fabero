import { useState, useEffect, useMemo, useCallback } from "react";
import { CuentasService } from "../service/cuentas.service";
import { SucursalesService } from "../../sucursales/service/sucursales.service";
import { AuxService } from "../../../service/auxiliar.service";
import { useDisclosure } from "@mantine/hooks";
import type {
  RES_Cuenta,
  RES_RolDisponible,
  TipoCuenta,
} from "../service/cuentas.responses";
import type { RES_Empleado } from "../../../service/responses/empleado";
import type { RES_Sucursal } from "../../sucursales/service/sucursales.responses";
import { useNotify } from "../../../hooks/useNotify";

/** Vistas del módulo: cuentas de trabajadores o de clientes. */
export type VistaCuentas = "Internos" | "Clientes";

export interface PlantaDestinoSimple {
  id: number;
  ruc: string;
  razon_social: string;
}

export const useCuentas = () => {
  const [cuentas, setCuentas] = useState<RES_Cuenta[]>([]);
  const [roles, setRoles] = useState<RES_RolDisponible[]>([]);
  const [empleadosSinCuenta, setEmpleadosSinCuenta] = useState<RES_Empleado[]>(
    [],
  );
  const [sucursalesDisponibles, setSucursalesDisponibles] = useState<RES_Sucursal[]>([]);
  const [plantasDestino, setPlantasDestino] = useState<PlantaDestinoSimple[]>([]);
  const [loading, setLoading] = useState(false);

  const [vista, setVista] = useState<VistaCuentas>("Internos");
  const [busqueda, setBusqueda] = useState("");
  const { notify } = useNotify();
  const [updatingPhoto, setUpdatingPhoto] = useState<number | null>(null);
  /** Cuentas con el reseteo de clave en curso. */
  const [reseteandoClave, setReseteandoClave] = useState<number | null>(null);
  /** Cuentas con el borrado/reactivación en curso. */
  const [eliminando, setEliminando] = useState<number | null>(null);

  // Modales
  const [openedCreate, { open: openCreate, close: closeCreate }] =
    useDisclosure(false);

  const [selectedCuenta, setSelectedCuenta] = useState<RES_Cuenta | null>(null);

  /**
   * Carga inicial: todo lo que necesita el módulo (catálogos + cuentas).
   * Los catálogos (roles, sucursales, plantas) no cambian desde aquí.
   */
  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [resCuentas, resRoles, resEmpleados, resSucursales, resPlantas] =
        await Promise.all([
          CuentasService.fetchCuentas(),
          CuentasService.fetchRolesDisponibles(),
          CuentasService.fetchEmpleadosSinCuenta(),
          SucursalesService.get_sucursales(),
          AuxService.get_plantas_despachable(),
        ]);

      if (resCuentas.success) setCuentas(resCuentas.data);
      if (resRoles.success) setRoles(resRoles.data);
      if (resEmpleados.success) setEmpleadosSinCuenta(resEmpleados.data);
      if (resSucursales.success) setSucursalesDisponibles(resSucursales.data);
      setPlantasDestino(resPlantas ?? []);
    } catch (error) {
      console.error("Error cargando datos de cuentas:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Solo el listado de cuentas: lo único que cambia al guardar. */
  const refrescarCuentas = useCallback(async () => {
    try {
      const res = await CuentasService.fetchCuentas();
      if (res.success) setCuentas(res.data);
    } catch (error) {
      console.error("Error refrescando las cuentas:", error);
    }
  }, []);

  /** Solo los empleados que aún no tienen cuenta (cambia al crear una). */
  const refrescarEmpleados = useCallback(async () => {
    try {
      const res = await CuentasService.fetchEmpleadosSinCuenta();
      if (res.success) setEmpleadosSinCuenta(res.data);
    } catch (error) {
      console.error("Error refrescando los empleados disponibles:", error);
    }
  }, []);

  /**
   * Refresco tras guardar una cuenta: solo el listado.
   * `conEmpleados` solo hace falta al crear (el empleado queda con cuenta).
   */
  const refresh = useCallback(
    async (conEmpleados = false) => {
      if (conEmpleados) {
        await Promise.all([refrescarCuentas(), refrescarEmpleados()]);
        return;
      }
      await refrescarCuentas();
    },
    [refrescarCuentas, refrescarEmpleados],
  );

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const cuentasFiltradas = useMemo(() => {
    const tipoVista: TipoCuenta = vista === "Clientes" ? "Cliente" : "Interno";
    const texto = busqueda.trim().toLowerCase();

    return cuentas.filter((c) => {
      if ((c.tipo ?? "Interno") !== tipoVista) return false;
      if (!texto) return true;

      const nombre = c.tipo === "Cliente"
        ? (c.nombre_cliente ?? "")
        : `${c.nombre_empleado ?? ""} ${c.apellido_empleado ?? ""}`;

      return (
        c.username.toLowerCase().includes(texto) ||
        c.nombre_rol.toLowerCase().includes(texto) ||
        (c.codigo ?? "").toLowerCase().includes(texto) ||
        nombre.toLowerCase().includes(texto)
      );
    });
  }, [cuentas, busqueda, vista]);

  const handleOpenEdit = (cuenta: RES_Cuenta) => {
    setSelectedCuenta(cuenta);
    openCreate();
  };

  const handleUpdatePhoto = async (idEmpleado: number, file: File) => {
    setUpdatingPhoto(idEmpleado);
    try {
      const res = await CuentasService.actualizarFoto(idEmpleado, file);
      if (res.success) {
        notify({ type: "success", content: "Foto actualizada correctamente" });
        // Actualización local sin recargar todo el listado
        setCuentas((prev) =>
          prev.map((c) =>
            c.id_empleado === idEmpleado
              ? { ...c, path_foto: res.data.url }
              : c,
          ),
        );
      } else {
        notify({ type: "error", content: res.message });
      }
    } catch {
      notify({ type: "error", content: "Error al actualizar la foto" });
    } finally {
      setUpdatingPhoto(null);
    }
  };

  /** Resetea la contraseña de la cuenta a la clave por defecto (123456). */
  const handleResetearClave = async (cuenta: RES_Cuenta) => {
    setReseteandoClave(cuenta.id_usuario);
    try {
      const res = await CuentasService.resetearClave(cuenta.id_usuario);
      if (res.success) {
        notify({
          type: "success",
          content: `Contraseña de ${cuenta.username} reseteada a ${res.data.password}`,
        });
        setCuentas((prev) =>
          prev.map((c) =>
            c.id_usuario === cuenta.id_usuario
              ? { ...c, password_plano: res.data.password }
              : c,
          ),
        );
      } else {
        notify({ type: "error", content: res.message });
      }
    } catch {
      notify({ type: "error", content: "No se pudo resetear la contraseña" });
    } finally {
      setReseteandoClave(null);
    }
  };

  /** Elimina la cuenta (borrado lógico). */
  const handleEliminar = async (cuenta: RES_Cuenta) => {
    setEliminando(cuenta.id_usuario);
    try {
      const res = await CuentasService.eliminarCuenta(cuenta.id_usuario);
      if (res.success) {
        notify({ type: "success", content: res.message });
        refrescarCuentas();
      } else {
        notify({ type: "error", content: res.message });
      }
    } catch {
      notify({ type: "error", content: "No se pudo eliminar la cuenta" });
    } finally {
      setEliminando(null);
    }
  };

  /** Reactiva una cuenta eliminada. */
  const handleReactivar = async (cuenta: RES_Cuenta) => {
    setEliminando(cuenta.id_usuario);
    try {
      const res = await CuentasService.cambiarEstado(
        cuenta.id_usuario,
        "Activo",
      );
      if (res.success) {
        notify({
          type: "success",
          content: `Cuenta de ${cuenta.username} reactivada`,
        });
        refrescarCuentas();
      } else {
        notify({ type: "error", content: res.message });
      }
    } catch {
      notify({ type: "error", content: "No se pudo reactivar la cuenta" });
    } finally {
      setEliminando(null);
    }
  };

  return {
    cuentasFiltradas,
    roles,
    empleadosSinCuenta,
    sucursalesDisponibles,
    plantasDestino,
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
  };
};
