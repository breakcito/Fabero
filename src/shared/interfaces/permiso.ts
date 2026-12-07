/**
 * Permisos específicos de un usuario.
 *
 * `usuario.permisos` guarda SOLO la lista de códigos concedidos:
 * `["ver_dashboard"]`. La regla es de lista blanca: si el código está en la
 * lista, el usuario tiene el acceso; si no está, NO lo tiene. Un permiso
 * nuevo no se concede a nadie hasta que se asigne explícitamente.
 */
export type ListaPermisos = string[];

/** Entrada del catálogo de permisos disponibles. */
export interface RES_PermisoCatalogo {
  codigo: string;
  nombre: string;
  grupo: string;
}
