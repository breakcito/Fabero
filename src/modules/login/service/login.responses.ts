import type { ListaPermisos } from "../../../shared/interfaces/permiso";

export interface RES_Usuario {
  id_usuario: number;
  id_rol: number;
  id_empleado: number | null;
  /** Tipo de la cuenta: `Interno` (empleado) o `Cliente` (planta destino). */
  tipo: "Interno" | "Cliente";
  /** Identificador del trabajador (solo cuentas Internas). */
  codigo: string | null;
  /** Planta destino a la que pertenece la cuenta (solo cuentas Cliente). */
  id_cliente: number | null;
  nombre_cliente: string | null;
  ruc_cliente: string | null;
  nombre: string;
  apellido: string;
  dni: string;
  ruc: string;
  carnet_extranjeria: string;
  pasaporte: string;
  fecha_nacimientto: string;
  path_foto: string;
  /**
   * Permisos específicos del usuario: lista de CÓDIGOS concedidos.
   * Si el código no está en la lista, el usuario NO tiene ese acceso.
   */
  permisos: ListaPermisos;
}

// Respuesta del endpoint
export interface RES_Login {
  token: string;
  usuario: RES_Usuario;
  /** Nivel de acceso por nodo del árbol: 'modulo:9' => 'Visor'. */
  accesos: Record<string, string>;
  /** Nivel de acceso por ruta: '/cuentas' => 'Editor'. */
  niveles: Record<string, string>;
}
