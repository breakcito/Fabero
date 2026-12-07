import axios from "axios";
import { useAuthStore } from "../stores/auth.store";
import { useMenuNavegacionStore } from "../stores/menu.store";
import { usePerfilStore } from "../modules/perfil/hooks/usePerfilStore";
import { useUIStore } from "../stores/ui.store";
import { NivelAcceso } from "../shared/enums/_generic/nivel-acceso";
import { nivelDeRuta } from "../shared/functions/nivel-acceso";

const API_URL = import.meta.env.VITE_API_URL;

/** Métodos que escriben datos: se bloquean en las vistas de solo lectura. */
const METODOS_ESCRITURA = ["post", "put", "patch", "delete"];

const api = axios.create({
  baseURL: API_URL,
  // Sin Content-Type default: el transformRequest interno de axios setea
  // 'application/json' para bodies JSON. Para FormData lo deja libre y el
  // browser auto-asigna 'multipart/form-data; boundary=...' con boundary válido.
});

// Interceptor para agregar token de autenticacion
api.interceptors.request.use(
  (request) => {
    const token = useAuthStore.getState().token;
    if (token) {
      request.headers.Authorization = `Bearer ${token}`;
    }
    console.log(
      `[API] Solicitud - ${request.method} a: ${request.url}`,
      request.data,
    );

    // Bloqueo de escrituras: si la vista actual es de solo lectura (Visor),
    // no se permite registrar, editar ni eliminar.
    const metodo = (request.method ?? "").toLowerCase();
    if (METODOS_ESCRITURA.includes(metodo)) {
      const { niveles } = useAuthStore.getState();
      const nivel = nivelDeRuta(window.location.pathname, niveles);
      if (nivel === NivelAcceso.Visor) {
        useUIStore
          .getState()
          .notify({
            type: "error",
            content:
              "No tienes permiso de edición en esta vista: tu acceso es de solo lectura.",
          });
        return Promise.reject(
          new Error("Acceso de solo lectura en la vista actual"),
        );
      }
    }

    return request;
  },
  (error) => {
    console.error("[API] Error en la solicitud", error);
    return Promise.reject(error);
  },
);

// interceptor para imprimir respuestas y errores globalmente
api.interceptors.response.use(
  (response) => {
    console.log(`[API] Respuesta de ${response.config.url}:`, response.data);
    return response;
  },
  (error) => {
    console.log("[API] Error en la respuesta:", error);

    // Si recibimos un 401, cerramos la sesion automaticamente
    if (error.response?.status === 401) {
      useAuthStore.getState().clearAuth();
      useMenuNavegacionStore.getState().clearMenu();
      usePerfilStore.getState().reset();

      // Notificar al usuario
      const message =
        error.response.data?.message || "Sesión expirada o no autorizada";
      useUIStore.getState().notify({ type: "error", content: message });
    }

    return Promise.reject(error);
  },
);

export { api };
