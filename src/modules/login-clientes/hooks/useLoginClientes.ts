import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../../stores/auth.store";
import { LoginClientesService } from "../service/login-clientes.service";
import { Schema_LoginClientes } from "../service/login-clientes.requests";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { LoginClientesWallpapers } from "../../../presentation/assets/imports";

/**
 * Login del portal de clientes.
 *
 * La sesión se guarda en el mismo store de autenticación: el backend ya
 * devuelve el menú filtrado por el rol del cliente y su nivel de acceso
 * (siempre Visor).
 */
export const useLoginClientes = () => {
  useTitlePage("Acceso Clientes");
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    if (LoginClientesWallpapers.length === 0) return;
    const intervalId = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % LoginClientesWallpapers.length);
    }, 5000);
    return () => clearInterval(intervalId);
  }, []);

  const handleSubmit = async () => {
    const validation = Schema_LoginClientes.safeParse({ username, password });
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const result = await LoginClientesService.login(validation.data);

      if (result.success) {
        useAuthStore.getState().updateAuth(result.data, "/login-clientes");
        navigate("/home", { viewTransition: true });
      } else {
        setError(result.message);
      }
    } catch (err) {
      console.error("Error en login de clientes:", err);
      setError("Error inesperado en el inicio de sesión");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    currentImageIndex,
    error,
    username,
    setUsername,
    password,
    setPassword,
    handleSubmit,
  };
};
