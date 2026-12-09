import { useState, useEffect, useCallback } from "react";
import { CuentasService } from "../service/cuentas.service";
import { RolesService } from "../../roles/service/roles.service";
import { useNotify } from "../../../hooks/useNotify";
import { NivelAcceso } from "../../../shared/enums/_generic/nivel-acceso";
import type { RES_Cuenta, MapaAccesos } from "../service/cuentas.responses";
import type { REQ_Acceso } from "../service/cuentas.requests";
import { useCatalogoPermisos } from "./useCatalogoPermisos";

/**
 * Convierte el mapa de accesos habilitados en el payload del backend.
 * Solo incluye las vistas con acceso (Visor o Editor); las ausentes quedan sin acceso.
 */
export const accesosAPayload = (accesos: MapaAccesos): REQ_Acceso[] =>
  Object.entries(accesos).map(([clave, nivel]) => {
    const [tipo, id] = clave.split(":");
    return {
      tipo: tipo as REQ_Acceso["tipo"],
      id: Number(id),
      nivel_acceso: nivel,
    };
  });

/**
 * Alta / edición de una cuenta de usuario INTERNO (trabajador de la planta).
 *
 * El rol del usuario se gestiona de forma transparente 1-a-1 en el backend a
 * partir de las vistas habilitadas en `accesos`.
 */
export const useRegistroCuentaInterno = (
  cuentaEdit: RES_Cuenta | null,
  onClose: () => void,
  refresh: (conEmpleados?: boolean) => void,
) => {
  const [form, setForm] = useState({
    id_empleado: 0,
    codigo: "",
    username: "",
    password: "",
    sucursales: [] as number[],
    permisos: [] as string[],
  });
  const [accesos, setAccesosState] = useState<MapaAccesos>({});
  const [loadingAccesos, setLoadingAccesos] = useState(false);
  const { catalogo, loadingCatalogo } = useCatalogoPermisos();
  const [loading, setLoading] = useState(false);
  const { notify } = useNotify();

  const cargarAccesos = useCallback(
    async (id_usuario: number, id_rol: number) => {
      setLoadingAccesos(true);
      try {
        const [resRol, resAccesos] = await Promise.all([
          RolesService.get_permisos_rol(id_rol),
          CuentasService.fetchAccesos(id_usuario),
        ]);

        const nivelesPorClave: MapaAccesos = {};
        if (resAccesos.success) {
          resAccesos.data.forEach((acceso) => {
            nivelesPorClave[`${acceso.tipo}:${acceso.id}`] =
              acceso.nivel_acceso;
          });
        }

        const mapa: MapaAccesos = {};
        if (resRol.success) {
          resRol.data.forEach((nodo) => {
            const clave = `${nodo.tipo}:${nodo.id}`;
            mapa[clave] = nivelesPorClave[clave] ?? NivelAcceso.Visor;
          });
        }
        setAccesosState(mapa);
      } catch (error) {
        console.error(error);
        notify({
          type: "error",
          content: "No se pudieron cargar los accesos de la cuenta",
        });
      } finally {
        setLoadingAccesos(false);
      }
    },
    [notify],
  );

  useEffect(() => {
    if (cuentaEdit) {
      setForm({
        id_empleado: cuentaEdit.id_empleado ?? 0,
        codigo: cuentaEdit.codigo ?? "",
        username: cuentaEdit.username,
        password: "", // Vacío por defecto al editar
        sucursales: cuentaEdit.sucursales || [],
        permisos: cuentaEdit.permisos || [],
      });
      void cargarAccesos(cuentaEdit.id_usuario, cuentaEdit.id_rol);
    } else {
      setForm({
        id_empleado: 0,
        codigo: "",
        username: "",
        password: "123456",
        sucursales: [],
        permisos: [],
      });
      setAccesosState({});
    }
  }, [cuentaEdit, cargarAccesos]);

  const updateForm = (updates: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...updates }));
  };

  const setAccesos = (mapa: MapaAccesos) => {
    setAccesosState(mapa);
  };

  const handleGuardar = async () => {
    if (
      !form.username ||
      (!cuentaEdit && !form.password) ||
      (!cuentaEdit && !form.id_empleado)
    ) {
      notify({
        type: "info",
        content: "Por favor, completa todos los campos requeridos.",
      });
      return;
    }

    const accesosPayload = accesosAPayload(accesos);
    if (accesosPayload.length === 0) {
      notify({
        type: "info",
        content: "Debe asignar acceso al menos a una vista.",
      });
      return;
    }

    setLoading(true);
    try {
      let res;

      if (cuentaEdit) {
        res = await CuentasService.actualizarCuenta(cuentaEdit.id_usuario, {
          codigo: form.codigo || null,
          username: form.username,
          password: form.password,
          sucursales: form.sucursales,
          permisos: form.permisos,
          accesos: accesosPayload,
        });
      } else {
        res = await CuentasService.crearCuenta({
          tipo: "Interno",
          id_empleado: form.id_empleado,
          codigo: form.codigo || null,
          username: form.username,
          password: form.password as string,
          sucursales: form.sucursales,
          permisos: form.permisos,
          accesos: accesosPayload,
        });
      }

      if (res.success) {
        notify({ type: "success", content: res.message });
        // Al crear, el empleado queda con cuenta y sale de la lista.
        refresh(!cuentaEdit);
        onClose();
      } else {
        notify({ type: "error", content: res.message });
      }
    } catch {
      notify({
        type: "error",
        content: "No se pudo comunicar con el servidor.",
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    form,
    updateForm,
    accesos,
    setAccesos,
    loadingAccesos,
    catalogo,
    loadingCatalogo,
    loading,
    handleGuardar,
    isEdit: !!cuentaEdit,
  };
};
