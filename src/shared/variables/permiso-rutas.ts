/**
 * Ruta de la SPA protegida por cada permiso específico de usuario.
 *
 * Se usa en `useAuthUser` para bloquear la navegación cuando el permiso
 * NO está en la lista del usuario (la lista es blanca). Los códigos que no
 * aparecen aquí no restringen la navegación.
 */
export const PERMISO_POR_RUTA: Record<string, string> = {
  "/home": "ver_dashboard",
};
