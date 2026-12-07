import { api } from "../../../service/_api";
import type { IRespuesta } from "../../../shared/interfaces/_response";
import type {
  RES_Cuenta,
  RES_RolDisponible,
  RES_AccesoUsuario,
} from "./cuentas.responses";
import type {
  REQ_CrearCuenta,
  REQ_ActualizarCuenta,
  REQ_Acceso,
} from "./cuentas.requests";
import type { RES_Empleado } from "../../../service/responses/empleado";
import type { RES_PermisoCatalogo } from "../../../shared/interfaces/permiso";

const path = "/cuentas";

// --- API Service ---
export const CuentasService = {
  fetchCuentas: async () => {
    const res = await api.get<IRespuesta<RES_Cuenta[]>>(`${path}`);
    return res.data;
  },

  fetchEmpleadosSinCuenta: async () => {
    const res = await api.get<IRespuesta<RES_Empleado[]>>(
      `${path}/empleados-disponibles`,
    );
    return res.data;
  },

  fetchRolesDisponibles: async () => {
    const res = await api.get<IRespuesta<RES_RolDisponible[]>>(`${path}/roles`);
    return res.data;
  },

  fetchCatalogoPermisos: async () => {
    const res = await api.get<IRespuesta<RES_PermisoCatalogo[]>>(
      `${path}/permisos-catalogo`,
    );
    return res.data;
  },

  crearCuenta: async (dto: REQ_CrearCuenta) => {
    const res = await api.post<IRespuesta<RES_Cuenta>>(`${path}`, dto);
    return res.data;
  },

  actualizarCuenta: async (id_usuario: number, dto: REQ_ActualizarCuenta) => {
    const res = await api.put<IRespuesta<null>>(`${path}/${id_usuario}`, dto);
    return res.data;
  },

  actualizarFoto: async (id_empleado: number, file: File) => {
    const formData = new FormData();
    formData.append("foto", file);
    const res = await api.post<IRespuesta<{ url: string }>>(
      `${path}/foto/${id_empleado}`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return res.data;
  },

  /** Resetea la contraseña de la cuenta a la clave por defecto (123456). */
  resetearClave: async (id_usuario: number) => {
    const res = await api.post<IRespuesta<{ password: string }>>(
      `${path}/${id_usuario}/reset-password`,
    );
    return res.data;
  },

  /** Elimina la cuenta (borrado lógico). */
  eliminarCuenta: async (id_usuario: number) => {
    const res = await api.delete<IRespuesta<null>>(`${path}/${id_usuario}`);
    return res.data;
  },

  /** Cambia el estado de la cuenta (Activo | Inactivo | Eliminado). */
  cambiarEstado: async (
    id_usuario: number,
    estado: "Activo" | "Inactivo" | "Eliminado",
  ) => {
    const res = await api.patch<IRespuesta<null>>(
      `${path}/${id_usuario}/estado`,
      { estado },
    );
    return res.data;
  },

  /** Nivel de acceso (Visor/Editor) del usuario en cada vista. */
  fetchAccesos: async (id_usuario: number) => {
    const res = await api.get<IRespuesta<RES_AccesoUsuario[]>>(
      `${path}/${id_usuario}/accesos`,
    );
    return res.data;
  },

  guardarAccesos: async (id_usuario: number, accesos: REQ_Acceso[]) => {
    const res = await api.put<IRespuesta<RES_AccesoUsuario[]>>(
      `${path}/${id_usuario}/accesos`,
      { accesos },
    );
    return res.data;
  },
};
