import { Tooltip } from "@mantine/core";
import { EyeIcon } from "@heroicons/react/24/outline";
import { useNivelAcceso } from "../../../../hooks/useNivelAcceso";

/**
 * Indica que la vista actual es de solo consulta (nivel Visor): el usuario
 * puede ver los datos pero no registrar, editar ni eliminar en ella.
 */
export const SoloLecturaBadge = () => {
  const { soloLectura } = useNivelAcceso();

  if (!soloLectura) return null;

  return (
    <Tooltip
      label="Tu acceso en esta vista es de solo lectura (Visor): no puedes registrar, editar ni eliminar."
      withArrow
      position="bottom"
      radius="md"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-yellow-300">
        <EyeIcon className="w-3 h-3" />
        Solo lectura
      </span>
    </Tooltip>
  );
};
