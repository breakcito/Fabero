import { useState, useEffect, useCallback } from "react";
import { RolesService } from "../../roles/service/roles.service";
import type { RES_MenuEstructura } from "../../roles/service/roles.responses";

/**
 * Estructura de navegación (menu -> submenu -> modulo).
 *
 * Va aparte de los datos de las cuentas: el módulo se pinta aunque el árbol
 * no llegue, y el bloque "Acceso por vista" muestra su propio estado de carga
 * o de error.
 */
export const useEstructuraPermisos = () => {
  const [estructura, setEstructura] = useState<RES_MenuEstructura[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await RolesService.get_estructura_permisos();
      if (res.success) {
        setEstructura(res.data ?? []);
      } else {
        setError(res.message || "No se pudo cargar la estructura de vistas.");
      }
    } catch (err) {
      console.error("Error cargando la estructura de permisos", err);
      setError("No se pudo cargar la estructura de vistas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return { estructura, loading, error, recargar: cargar };
};
