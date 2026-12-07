import { useState } from "react";
import { useNotify } from "../../../hooks/useNotify";
import { OrganigramaService } from "../service/organigrama.service";
import { Schema_RegistroArea } from "../service/organigrama.requests";
import type { RES_Area } from "../service/organigrama.responses";

/**
 * Alta / edición de un área del organigrama.
 *
 * En edición el nombre viene precargado y el guardado llama al update.
 */
export const useRegistroArea = (
  onSuccess: (a: RES_Area) => void,
  onClose: () => void,
) => {
  const { notify } = useNotify();
  const [nombre, setNombre] = useState("");
  const [areaEdit, setAreaEdit] = useState<RES_Area | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const cancelarEdicion = () => {
    setAreaEdit(null);
    setNombre("");
    setError("");
  };

  /** Carga el área en el formulario para editarla. */
  const iniciarEdicion = (area: RES_Area) => {
    setAreaEdit(area);
    setNombre(area.nombre);
    setError("");
  };

  const handleGuardar = async () => {
    setError("");
    const validation = Schema_RegistroArea.safeParse({ nombre });
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const resp = areaEdit
        ? await OrganigramaService.editar_area(areaEdit.id_area, validation.data)
        : await OrganigramaService.crear_area(validation.data);

      if (resp.success) {
        notify({
          type: "success",
          content: areaEdit ? "Área actualizada" : "Área creada",
        });
        onSuccess(resp.data);
        onClose();
        cancelarEdicion();
      } else {
        setError(resp.message);
      }
    } catch (err) {
      console.error(err);
      setError("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  return {
    nombre,
    setNombre,
    areaEdit,
    iniciarEdicion,
    cancelarEdicion,
    loading,
    error,
    handleGuardar,
  };
};
