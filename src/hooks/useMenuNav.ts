import { useState, useCallback } from "react";
import type { RES_Menu } from "../service/responses/menu-navegacion";
import { MenuNavService } from "../service/menu-nav.service";
import { useMenuNavegacionStore } from "../stores/menu.store";
import { useAuthStore } from "../stores/auth.store";

export const useMenuNav = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const menu = useMenuNavegacionStore((state) => state.menu);

  const getMenuNavegacion = useCallback(async (): Promise<void> => {
    setError("");
    setLoading(true);
    try {
      const result = await MenuNavService.get_menu_navegacion();

      if (result.success) {
        useMenuNavegacionStore.getState().updateMenu(result.data as RES_Menu[]);

        // El menú trae el nivel de acceso de cada vista: se refresca el mapa
        // por ruta para saber si la vista actual permite escribir.
        const niveles: Record<string, string> = {};
        result.data.forEach((menuItem) => {
          if (menuItem.path) niveles[`/${menuItem.path}`] = menuItem.nivel_acceso;
          menuItem.submenus?.forEach((submenu) => {
            if (submenu.path) niveles[`/${submenu.path}`] = submenu.nivel_acceso;
            submenu.modulos?.forEach((modulo) => {
              niveles[`/${modulo.path}`] = modulo.nivel_acceso;
            });
          });
        });
        useAuthStore.getState().setNiveles(niveles);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    menu,
    loading,
    error,
    getMenuNavegacion,
  };
};
