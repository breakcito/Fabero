import { useState, useEffect } from "react";
import { useNotify } from "../../../hooks/useNotify";
import { OrganigramaService } from "../service/organigrama.service";
import { Schema_RegistroCargo } from "../service/organigrama.requests";
import type { RES_Cargo } from "../service/organigrama.responses";

/**
 * Alta / edición de un cargo.
 *
 * En edición el cargo se precarga (nombre y área) y el guardado llama al
 * update; el alta mantiene el área del modal.
 */
export const useRegistroCargo = (
  onSuccess: (c: RES_Cargo) => void,
  onClose: () => void,
  defaultAreaId?: number,
) => {
  const { notify } = useNotify();
  const [nombre, setNombre] = useState("");
  const [idArea, setIdArea] = useState<string | null>(
    defaultAreaId?.toString() || null,
  );
  const [cargoEdit, setCargoEdit] = useState<RES_Cargo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (defaultAreaId) {
      setIdArea(defaultAreaId.toString());
    }
  }, [defaultAreaId]);

  const cancelarEdicion = () => {
    setCargoEdit(null);
    setNombre("");
    setError("");
    setIdArea(defaultAreaId?.toString() || null);
  };

  /** Carga el cargo en el formulario para editarlo. */
  const iniciarEdicion = (cargo: RES_Cargo) => {
    setCargoEdit(cargo);
    setNombre(cargo.nombre);
    setIdArea(cargo.id_area.toString());
    setError("");
  };

  const handleGuardar = async () => {
    setError("");
    const validation = Schema_RegistroCargo.safeParse({
      nombre,
      id_area: idArea ? parseInt(idArea) : 0,
    });

    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const resp = cargoEdit
        ? await OrganigramaService.editar_cargo(
            cargoEdit.id_cargo,
            validation.data,
          )
        : await OrganigramaService.crear_cargo(validation.data);

      if (resp.success) {
        notify({
          type: "success",
          content: cargoEdit ? "Cargo actualizado" : "Cargo creado",
        });
        onSuccess(resp.data);
        onClose();
        cancelarEdicion();
      } else {
        setError(resp.message);
      }
    } catch {
      setError("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  return {
    nombre,
    setNombre,
    idArea,
    setIdArea,
    cargoEdit,
    iniciarEdicion,
    cancelarEdicion,
    loading,
    error,
    handleGuardar,
  };
};
