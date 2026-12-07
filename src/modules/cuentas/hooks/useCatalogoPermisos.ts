import { useState, useEffect, useCallback } from "react";
import { CuentasService } from "../service/cuentas.service";
import { useNotify } from "../../../hooks/useNotify";
import type { RES_PermisoCatalogo } from "../../../shared/interfaces/permiso";

/**
 * Catálogo de permisos disponibles (código + nombre). Es el mismo para
 * cualquier cuenta: se carga una vez por apertura del formulario.
 */
export const useCatalogoPermisos = () => {
  const [catalogo, setCatalogo] = useState<RES_PermisoCatalogo[]>([]);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const { notify } = useNotify();

  const cargarCatalogo = useCallback(async () => {
    setLoadingCatalogo(true);
    try {
      const res = await CuentasService.fetchCatalogoPermisos();
      if (res.success) setCatalogo(res.data ?? []);
    } catch (error) {
      console.error(error);
      notify({
        type: "error",
        content: "No se pudo cargar el catálogo de permisos",
      });
    } finally {
      setLoadingCatalogo(false);
    }
  }, [notify]);

  useEffect(() => {
    void cargarCatalogo();
  }, [cargarCatalogo]);

  return { catalogo, loadingCatalogo };
};
