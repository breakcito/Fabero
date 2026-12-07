import { useState, useEffect, useCallback } from "react";
import { CuentasService } from "../service/cuentas.service";
import { useNotify } from "../../../hooks/useNotify";
import type { RES_Cuenta } from "../service/cuentas.responses";
import { useCatalogoPermisos } from "./useCatalogoPermisos";

/**
 * Alta / edición de una cuenta de CLIENTE (planta destino a la que se le
 * vende mineral).
 *
 * El username se autocompleta con el RUC del cliente, pero queda editable.
 * La clave se guarda además en plano para poder recuperarla si el cliente la
 * olvida. El nivel de acceso por vista lo fija el backend: siempre Visor.
 */
export const useRegistroCuentaCliente = (
  cuentaEdit: RES_Cuenta | null,
  onClose: () => void,
  refresh: (conEmpleados?: boolean) => void,
) => {
  const [form, setForm] = useState({
    id_cliente: 0,
    id_rol: 0,
    username: "",
    password: "",
    permisos: [] as string[],
  });
  const { catalogo, loadingCatalogo } = useCatalogoPermisos();
  const [loading, setLoading] = useState(false);
  const { notify } = useNotify();

  useEffect(() => {
    if (cuentaEdit) {
      setForm({
        id_cliente: cuentaEdit.id_cliente ?? 0,
        id_rol: cuentaEdit.id_rol,
        username: cuentaEdit.username,
        password: "", // Vacío por defecto al editar
        permisos: cuentaEdit.permisos || [],
      });
    } else {
      setForm({
        id_cliente: 0,
        id_rol: 0,
        username: "",
        password: "",
        permisos: [],
      });
    }
  }, [cuentaEdit]);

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
      !form.id_rol ||
      !form.id_cliente ||
      (!cuentaEdit && !form.password)
    ) {
      notify({
        type: "info",
        content: "Por favor, completa todos los campos requeridos.",
      });
      return;
    }

    setLoading(true);
    try {
      let res;

      if (cuentaEdit) {
        res = await CuentasService.actualizarCuenta(cuentaEdit.id_usuario, {
          id_rol: form.id_rol,
          id_cliente: form.id_cliente,
          username: form.username,
          password: form.password,
          permisos: form.permisos,
        });
      } else {
        res = await CuentasService.crearCuenta({
          id_rol: form.id_rol,
          tipo: "Cliente",
          id_cliente: form.id_cliente,
          username: form.username,
          password: form.password as string,
          permisos: form.permisos,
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
    catalogo,
    loadingCatalogo,
    loading,
    handleGuardar,
    isEdit: !!cuentaEdit,
  };
};
