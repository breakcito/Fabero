import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/auth.store";
import { useMenuNavegacionStore } from "../stores/menu.store";
import { usePerfilStore } from "../modules/perfil/hooks/usePerfilStore";
import { useUIStore } from "../stores/ui.store";
import { useCallback, useMemo } from "react";
import { RUTAS_LEGACY } from "../shared/variables/rutas-legacy";
import { PERMISO_POR_RUTA } from "../shared/variables/permiso-rutas";

export const useAuthUser = () => {
  const usuario = useAuthStore((state) => state.usuario);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const rutaLogin = useAuthStore((state) => state.rutaLogin);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const menu = useMenuNavegacionStore((state) => state.menu);
  const clearMenu = useMenuNavegacionStore((state) => state.clearMenu);
  const resetPerfil = usePerfilStore((state) => state.reset);
  const clear_sucursales = useUIStore((state) => state.clear_sucursales);
  const location = useLocation();
  const navigate = useNavigate();

  /**
   * Permisos especificos del usuario logueado.
   * Lista de CÓDIGOS concedidos: si el código no está en la lista, el
   * usuario NO tiene ese acceso.
   */
  const permisos = useMemo(
    () => usuario?.permisos ?? [],
    [usuario],
  );

  const logout = useCallback(() => {
    const rutaDestino =
      usuario?.tipo === "Cliente" &&
      (rutaLogin === "/login-clientes" || !rutaLogin)
        ? "/login-clientes"
        : "/login";
    clearAuth();
    clearMenu();
    resetPerfil();
    clear_sucursales();
    sessionStorage.removeItem("blackcito_saludo_inicial");
    navigate(rutaDestino, { viewTransition: true });
  }, [
    usuario,
    rutaLogin,
    clearAuth,
    clearMenu,
    resetPerfil,
    clear_sucursales,
    navigate,
  ]);

  const isAuthorized = useMemo(() => {
    // Rutas universalmente permitidas.
    // /system es una ruta OCULTA: solo se accede por URL directa y no
    // requiere ningun permiso del menu (igual que en BlackSilver).
    // /centro-ayuda es el Centro de Ayuda: no es un modulo del menu, es una
    // vista global de tutoriales, asi que cualquier usuario autenticado entra.
    const universallyAllowed = ["/", "/home", "/perfil", "/system", "/centro-ayuda"];
    if (universallyAllowed.includes(location.pathname)) return true;

    // Permisos especificos por usuario: la lista es blanca. Si esta ruta
    // esta protegida por un permiso que el usuario no tiene en su lista,
    // no se permite el acceso.
    const rutaEfectiva = RUTAS_LEGACY[location.pathname] ?? location.pathname;
    const codigoPermiso = PERMISO_POR_RUTA[rutaEfectiva];
    if (codigoPermiso && !permisos.includes(codigoPermiso)) return false;

    // Si el menú aún no carga pero está autenticado, permitimos el paso inicial.
    if (!menu || menu.length === 0) return true;

    // Aplanamos el menú para obtener todas las URLs autorizadas.
    // Un nodo es navegable si es una HOJA (es_desplegable = false) y tiene path.
    const authorizedUrls: string[] = [];
    menu.forEach((menuItem) => {
      if (!menuItem.es_desplegable && menuItem.path) {
        authorizedUrls.push(`/${menuItem.path}`);
      }
      menuItem.submenus?.forEach((submenu) => {
        if (!submenu.es_desplegable && submenu.path) {
          authorizedUrls.push(`/${submenu.path}`);
        }
        submenu.modulos?.forEach((modulo) => {
          if (modulo.path) authorizedUrls.push(`/${modulo.path}`);
        });
      });
    });

    // Verificamos si la ruta actual está autorizada.
    return authorizedUrls.some(
      (url) => rutaEfectiva === url || rutaEfectiva.startsWith(`${url}/`),
    );
  }, [location.pathname, menu, permisos]);

  /**
   * Indica si el usuario tiene un permiso específico.
   *
   * Lista blanca: solo tiene el permiso si su código está en la lista.
   */
  const tienePermiso = useCallback(
    (codigo: string) => permisos.includes(codigo),
    [permisos],
  );

  return {
    usuario,
    isAuthenticated,
    isAuthorized,
    rutaLogin,
    tienePermiso,
    logout,
  };
};
