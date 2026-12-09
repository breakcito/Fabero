import { useState, useEffect, useCallback } from "react";
import { CuentasService } from "../service/cuentas.service";
import { RolesService } from "../../roles/service/roles.service";
import { useNotify } from "../../../hooks/useNotify";
import { NivelAcceso } from "../../../shared/enums/_generic/nivel-acceso";
import type { RES_Cuenta, MapaAccesos } from "../service/cuentas.responses";
import { useCatalogoPermisos } from "./useCatalogoPermisos";
import { accesosAPayload } from "./useRegistroCuentaInterno";

/**
 * Alta / edición de una cuenta de CLIENTE (planta destino a la que se le
 * vende mineral).
 *
 * El username se autocompleta con el RUC del cliente, pero queda editable.
 * La clave se guarda además en plano para poder recuperarla si el cliente la
 * olvida. Las vistas habilitadas quedan siempre en modo Visor.
 */
export const useRegistroCuentaCliente = (
  cuentaEdit: RES_Cuenta | null,
  onClose: () => void,
  refresh: (conEmpleados?: boolean) => void,
) => {
  const [form, setForm] = useState({
    id_cliente: 0,
    username: "",
    password: "",
    permisos: [] as string[],
  });
  const [accesos, setAccesosState] = useState<MapaAccesos>({});
  const [loadingAccesos, setLoadingAccesos] = useState(false);
  const { catalogo, loadingCatalogo } = useCatalogoPermisos();
  const [loading, setLoading] = useState(false);
  const { notify } = useNotify();

  const cargarAccesos = useCallback(
    async (id_rol: number) => {
      setLoadingAccesos(true);
      try {
        const resRol = await RolesService.get_permisos_rol(id_rol);
        const mapa: MapaAccesos = {};
        if (resRol.success) {
          resRol.data.forEach((nodo) => {
            mapa[`${nodo.tipo}:${nodo.id}`] = NivelAcceso.Visor;
          });
        }
        setAccesosState(mapa);
      } catch (error) {
        console.error(error);
        notify({
          type: "error",
          content: "No se pudieron cargar las vistas de la cuenta",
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
        id_cliente: cuentaEdit.id_cliente ?? 0,
        username: cuentaEdit.username,
        password: "", // Vacío por defecto al editar
        permisos: cuentaEdit.permisos || [],
      });
      void cargarAccesos(cuentaEdit.id_rol);
    } else {
      setForm({
        id_cliente: 0,
        username: "",
        password: "123456",
        permisos: [],
      });
      setAccesosState({});
    }
  }, [cuentaEdit, cargarAccesos]);

  const updateForm = (updates: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...updates }));
  };

  /**
   * Al elegir el cliente, el username toma su RUC (queda editable después).
   */
  const seleccionarCliente = useCallback(
    (id_cliente: number, ruc: string) => {
      setForm((prev) => ({
        ...prev,
        id_cliente,
        username: ruc,
      }));
    },
    [],
  );

  const handleGuardar = async () => {
    if (
      !form.username ||
      !form.id_cliente ||
      (!cuentaEdit && !form.password)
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
          id_cliente: form.id_cliente,
          username: form.username,
          password: form.password,
          permisos: form.permisos,
          accesos: accesosPayload,
        });
      } else {
        res = await CuentasService.crearCuenta({
          tipo: "Cliente",
          id_cliente: form.id_cliente,
          username: form.username,
          password: form.password as string,
          permisos: form.permisos,
          accesos: accesosPayload,
        });
      }

      if (res.success) {
        notify({ type: "success", content: res.message });
        refresh();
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
    seleccionarCliente,
    accesos,
    setAccesos: setAccesosState,
    loadingAccesos,
    catalogo,
    loadingCatalogo,
    loading,
    handleGuardar,
    isEdit: !!cuentaEdit,
  };
};
