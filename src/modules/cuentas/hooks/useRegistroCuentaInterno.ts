import { useState, useEffect, useCallback } from "react";
import { CuentasService } from "../service/cuentas.service";
import { RolesService } from "../../roles/service/roles.service";
import { useNotify } from "../../../hooks/useNotify";
import type { RES_Cuenta, MapaAccesos } from "../service/cuentas.responses";
import type { REQ_Acceso } from "../service/cuentas.requests";
import { useCatalogoPermisos } from "./useCatalogoPermisos";

/**
 * Convierte el mapa de accesos en el payload del backend.
 *
 * Se envían tal cual: una vista sin fila queda en el nivel por defecto
 * (Visor), así que solo hace falta enviar lo que se ha asignado.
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
 */
export const useRegistroCuentaInterno = (
  cuentaEdit: RES_Cuenta | null,
  onClose: () => void,
  refresh: (conEmpleados?: boolean) => void,
) => {
  const [form, setForm] = useState({
    id_empleado: 0,
    id_rol: 0,
    codigo: "",
    username: "",
    password: "",
    sucursales: [] as number[],
    permisos: [] as string[],
  });
  const [accesos, setAccesosState] = useState<MapaAccesos>({});
  const [loadingAccesos, setLoadingAccesos] = useState(false);
  /** Vistas a las que el rol seleccionado tiene acceso: 'modulo:9', ... */
  const [nodosPermitidos, setNodosPermitidos] = useState<string[]>([]);
  const [loadingRol, setLoadingRol] = useState(false);
  const { catalogo, loadingCatalogo } = useCatalogoPermisos();
  const [loading, setLoading] = useState(false);
  const { notify } = useNotify();

  const cargarAccesos = useCallback(async (id_usuario: number) => {
    setLoadingAccesos(true);
    try {
      const res = await CuentasService.fetchAccesos(id_usuario);
      if (res.success) {
        const mapa: MapaAccesos = {};
        res.data.forEach((acceso) => {
          mapa[`${acceso.tipo}:${acceso.id}`] = acceso.nivel_acceso;
        });
        setAccesosState(mapa);
      }
    } catch (error) {
      console.error(error);
      notify({
        type: "error",
        content: "No se pudieron cargar los accesos de la cuenta",
      });
    } finally {
      setLoadingAccesos(false);
    }
  }, [notify]);

  useEffect(() => {
    if (cuentaEdit) {
      setForm({
        id_empleado: cuentaEdit.id_empleado ?? 0,
        id_rol: cuentaEdit.id_rol,
        codigo: cuentaEdit.codigo ?? "",
        username: cuentaEdit.username,
        password: "", // Vacío por defecto al editar
        sucursales: cuentaEdit.sucursales || [],
        permisos: cuentaEdit.permisos || [],
      });
      void cargarAccesos(cuentaEdit.id_usuario);
    } else {
      setForm({
        id_empleado: 0,
        id_rol: 0,
        codigo: "",
        username: "",
        password: "",
        sucursales: [],
        permisos: [],
      });
      setAccesosState({});
    }
  }, [cuentaEdit, cargarAccesos]);

  const updateForm = (updates: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...updates }));
  };

  /**
   * Las vistas que el rol seleccionado puede ver: es lo único que el
   * administrador asigna. Las demás quedan como Visor en el backend.
   */
  useEffect(() => {
    if (!form.id_rol) {
      setNodosPermitidos([]);
      return;
    }

    let vigente = true;
    setLoadingRol(true);

    RolesService.get_permisos_rol(form.id_rol)
      .then((res) => {
        if (!vigente) return;
        setNodosPermitidos(
          res.success ? res.data.map((n) => `${n.tipo}:${n.id}`) : [],
        );
      })
      .catch((error) => {
        console.error("Error cargando los permisos del rol", error);
        if (vigente) setNodosPermitidos([]);
      })
      .finally(() => {
        if (vigente) setLoadingRol(false);
      });

    return () => {
      vigente = false;
    };
  }, [form.id_rol]);

  const setAccesos = (mapa: MapaAccesos) => {
    setAccesosState(mapa);
  };

  const handleGuardar = async () => {
    if (
      !form.username ||
      !form.id_rol ||
      (!cuentaEdit && !form.password) ||
      (!cuentaEdit && !form.id_empleado)
    ) {
      notify({
        type: "info",
        content: "Por favor, completa todos los campos requeridos.",
      });
      return;
    }

    setLoading(true);
    try {
      const accesosPayload = accesosAPayload(accesos);
      let res;

      if (cuentaEdit) {
        res = await CuentasService.actualizarCuenta(cuentaEdit.id_usuario, {
          id_rol: form.id_rol,
          codigo: form.codigo || null,
          username: form.username,
          password: form.password,
          sucursales: form.sucursales,
          permisos: form.permisos,
          accesos: accesosPayload,
        });
      } else {
        res = await CuentasService.crearCuenta({
          id_rol: form.id_rol,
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
    nodosPermitidos,
    loadingRol,
    loadingAccesos,
    catalogo,
    loadingCatalogo,
    loading,
    handleGuardar,
    isEdit: !!cuentaEdit,
  };
};
