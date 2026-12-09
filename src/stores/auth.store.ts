import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  RES_Login,
  RES_Usuario,
} from "../modules/login/service/login.responses";

export type RutaLogin = "/login" | "/login-clientes";

export interface IAuthStore {
  token: string;
  usuario: RES_Usuario | null;
  /**
   * Nivel de acceso del usuario por ruta: '/cuentas' => 'Editor'.
   * Define si la vista actual permite registrar, editar o eliminar.
   */
  niveles: Record<string, string>;
  /** Ruta de login desde la cual se inició la sesión actual. */
  rutaLogin: RutaLogin;
  isAuthenticated: boolean;
  updateAuth: (auth: RES_Login, rutaLogin?: RutaLogin) => void;
  setNiveles: (niveles: Record<string, string>) => void;
  clearAuth: () => void;
}

// Store para conservar la informacion de la sesion en localStorage
export const useAuthStore = create<IAuthStore>()(
  persist(
    (set) => ({
      token: "",
      usuario: null,
      niveles: {},
      rutaLogin: "/login",
      isAuthenticated: false,

      updateAuth: (auth: RES_Login, rutaLogin: RutaLogin = "/login") =>
        set({
          token: auth.token,
          usuario: auth.usuario,
          niveles: auth.niveles ?? {},
          rutaLogin,
          isAuthenticated: true,
        }),

      setNiveles: (niveles) => set({ niveles }),

      clearAuth: () =>
        set((state) => {
          const rutaDestino: RutaLogin = state.usuario
            ? state.usuario.tipo === "Cliente" &&
              (state.rutaLogin === "/login-clientes" || !state.rutaLogin)
              ? "/login-clientes"
              : "/login"
            : (state.rutaLogin ?? "/login");

          return {
            token: "",
            usuario: null,
            niveles: {},
            rutaLogin: rutaDestino,
            isAuthenticated: false,
          };
        }),
    }),
    {
      name: "fabero-auth",
    },
  ),
);

// Listener para sincronización entre pestañas
window.addEventListener("storage", (event) => {
  if (event.key === "fabero-auth") {
    if (event.newValue) {
      // Si hay un nuevo valor, intenta sincronizar (e.g., login en otra pestaña)
      useAuthStore.persist.rehydrate();
    } else {
      // Si el valor fue eliminado/vaciado, hace clear de la auth (e.g., logout/clear en otra pestaña)
      useAuthStore.getState().clearAuth();
    }
  }
});
