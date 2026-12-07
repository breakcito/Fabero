import { useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { NivelAcceso } from "../shared/enums/_generic/nivel-acceso";
import { nivelDeRuta } from "../shared/functions/nivel-acceso";
import { useAuthStore } from "../stores/auth.store";

/**
 * Nivel de acceso del usuario en la vista actual.
 *
 * `soloLectura` = true cuando la vista es de solo consulta: el usuario puede
 * ver los datos pero no registrar, editar ni eliminar en ella.
 */
export const useNivelAcceso = () => {
  const niveles = useAuthStore((state) => state.niveles);
  const location = useLocation();

  const nivelDe = useCallback(
    (ruta: string): NivelAcceso => nivelDeRuta(ruta, niveles),
    [niveles],
  );

  const nivel = useMemo(
    () => nivelDe(location.pathname),
    [nivelDe, location.pathname],
  );

  return {
    nivel,
    esEditor: nivel === NivelAcceso.Editor,
    soloLectura: nivel === NivelAcceso.Visor,
    nivelDe,
  };
};
