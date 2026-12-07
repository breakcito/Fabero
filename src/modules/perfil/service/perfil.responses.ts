export interface RES_Perfil {
  id_usuario: number;
  username: string;
  /** `Interno` = trabajador · `Cliente` = planta destino. */
  tipo: "Interno" | "Cliente";
  /** null en las cuentas de cliente (no tienen empleado). */
  id_empleado: number | null;
  nombre: string;
  apellido: string;
  dni: string;
  ruc?: string;
  carnet_extranjeria?: string;
  pasaporte?: string;
  fecha_nacimiento?: string;
  path_foto: string | null;
  nombre_rol: string;
  nombre_cargo: string | null;
  nombre_area: string | null;
  empresa_nombre: string | null;
  nombre_cliente: string | null;
  ruc_cliente: string | null;
}
