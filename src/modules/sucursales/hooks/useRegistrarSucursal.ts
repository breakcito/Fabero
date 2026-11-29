import { useState, useEffect, useCallback } from "react";
import { useNotify } from "../../../hooks/useNotify";
import { SucursalesService } from "../service/sucursales.service";
import { AuxService } from "../../../service/auxiliar.service";
import type { RES_Sucursal, RES_Departamento, RES_Provincia, RES_Distrito } from "../service/sucursales.responses";

interface UseRegistrarSucursalProps {
  onSuccess?: (nueva: RES_Sucursal) => void;
  onClose: () => void;
  /** Sucursal a editar. Si viene `null`, el formulario es de alta. */
  editingSucursal?: RES_Sucursal | null;
}

export const useRegistrarSucursal = ({
  onSuccess,
  onClose,
  editingSucursal = null,
}: UseRegistrarSucursalProps) => {
  const { notify } = useNotify();
  const isEdit = editingSucursal !== null;

  // Estados del formulario
  const [nombre, setNombre] = useState(editingSucursal?.nombre ?? "");
  const [idDepartamento, setIdDepartamento] = useState<number | null>(
    editingSucursal?.id_departamento ?? null,
  );
  const [idProvincia, setIdProvincia] = useState<number | null>(
    editingSucursal?.id_provincia ?? null,
  );
  const [idDistrito, setIdDistrito] = useState<number | null>(
    editingSucursal?.id_distrito ?? null,
  );
  const [direccion, setDireccion] = useState(editingSucursal?.direccion ?? "");
  const [telefono, setTelefono] = useState(editingSucursal?.telefono ?? "");

  // Listas de ubicación
  const [departamentos, setDepartamentos] = useState<RES_Departamento[]>([]);
  const [provincias, setProvincias] = useState<RES_Provincia[]>([]);
  const [distritos, setDistritos] = useState<RES_Distrito[]>([]);

  // Estados de carga e interfaz
  const [loading, setLoading] = useState(false);
  const [loadingProvincias, setLoadingProvincias] = useState(false);
  const [loadingDistritos, setLoadingDistritos] = useState(false);
  const [error, setError] = useState("");

  /**
   * Cambiar el departamento desde el formulario: limpia los niveles
   * dependientes (provincia y distrito).
   *
   * El reset va aquí y no en el efecto que carga las provincias: si viviera
   * en el efecto, al EDITAR una sucursal se borraría la provincia/distrito
   * precargados.
   */
  const cambiarDepartamento = (id: number | null) => {
    setIdDepartamento(id);
    setIdProvincia(null);
    setIdDistrito(null);
  };

  /** Cambiar la provincia: limpia el distrito. */
  const cambiarProvincia = (id: number | null) => {
    setIdProvincia(id);
    setIdDistrito(null);
  };

  // Sincroniza el formulario con la sucursal que llega a editar.
  useEffect(() => {
    if (editingSucursal) {
      setNombre(editingSucursal.nombre ?? "");
      setIdDepartamento(editingSucursal.id_departamento ?? null);
      setIdProvincia(editingSucursal.id_provincia ?? null);
      setIdDistrito(editingSucursal.id_distrito ?? null);
      setDireccion(editingSucursal.direccion ?? "");
      setTelefono(editingSucursal.telefono ?? "");
    } else {
      setNombre("");
      setIdDepartamento(null);
      setIdProvincia(null);
      setIdDistrito(null);
      setDireccion("");
      setTelefono("");
    }
    setError("");
  }, [editingSucursal]);

  // Reset del formulario
  const reset = useCallback(() => {
    setNombre("");
    setIdDepartamento(null);
    setIdProvincia(null);
    setIdDistrito(null);
    setDireccion("");
    setTelefono("");
    setProvincias([]);
    setDistritos([]);
    setError("");
  }, []);

  // Cargar departamentos al montar
  useEffect(() => {
    const cargarDepartamentos = async () => {
      try {
        const result = await AuxService.get_departamentos();
        if (result.success) {
          setDepartamentos(result.data);
        } else {
          console.error(result.message);
        }
      } catch (err) {
        console.error("Error al cargar departamentos", err);
      }
    };
    cargarDepartamentos();
  }, []);

  // Cargar provincias cuando cambia el departamento
  useEffect(() => {
    if (!idDepartamento) {
      setProvincias([]);
      return;
    }

    const cargarProvincias = async () => {
      setLoadingProvincias(true);
      try {
        const result = await AuxService.get_provincias(idDepartamento);
        if (result.success) {
          setProvincias(result.data);
        } else {
          notify({ type: "error", content: result.message });
        }
      } catch (err) {
        console.error("Error al cargar provincias", err);
        notify({ type: "error", content: "Error al cargar provincias" });
      } finally {
        setLoadingProvincias(false);
      }
    };

    cargarProvincias();
  }, [idDepartamento, notify]);

  // Cargar distritos cuando cambia la provincia
  useEffect(() => {
    if (!idProvincia) {
      setDistritos([]);
      return;
    }

    const cargarDistritos = async () => {
      setLoadingDistritos(true);
      try {
        const result = await AuxService.get_distritos(idProvincia);
        if (result.success) {
          setDistritos(result.data);
        } else {
          notify({ type: "error", content: result.message });
        }
      } catch (err) {
        console.error("Error al cargar distritos", err);
        notify({ type: "error", content: "Error al cargar distritos" });
      } finally {
        setLoadingDistritos(false);
      }
    };

    cargarDistritos();
  }, [idProvincia, notify]);

  // Guardar sucursal (alta o edición)
  const handleGuardar = async () => {
    setError("");

    const payload = {
      nombre,
      id_departamento: idDepartamento,
      id_provincia: idProvincia,
      id_distrito: idDistrito,
      direccion: direccion || null,
      telefono: telefono || null,
    };

    if (!nombre) {
      setError("El nombre de la sucursal es obligatorio");
      return;
    }

    if (nombre.length < 3) {
      setError("El nombre de la sucursal debe tener al menos 3 caracteres");
      return;
    }

    if (direccion && direccion.length > 512) {
      setError("La dirección no puede exceder los 512 caracteres");
      return;
    }

    if (telefono && telefono.length > 64) {
      setError("El teléfono no puede exceder los 64 caracteres");
      return;
    }

    setLoading(true);
    try {
      const result =
        isEdit && editingSucursal
          ? await SucursalesService.actualizar_sucursal(
              editingSucursal.id_sucursal,
              payload,
            )
          : await SucursalesService.crear_sucursal(payload);

      if (result.success) {
        // El backend puede devolver la sucursal como objeto o dentro de un
        // array (según el endpoint): se normaliza para no romper el listado.
        const sucursal = (
          Array.isArray(result.data) ? result.data[0] : result.data
        ) as RES_Sucursal;

        notify({
          type: "success",
          content: isEdit
            ? "Sucursal actualizada correctamente"
            : "Sucursal registrada correctamente",
        });
        onSuccess?.(sucursal);
        onClose();
        if (!isEdit) reset();
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(
        isEdit
          ? "Error inesperado al actualizar la sucursal"
          : "Error inesperado al registrar la sucursal",
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return {
    nombre,
    setNombre,
    idDepartamento,
    setIdDepartamento: cambiarDepartamento,
    idProvincia,
    setIdProvincia: cambiarProvincia,
    idDistrito,
    setIdDistrito,
    direccion,
    setDireccion,
    telefono,
    setTelefono,

    // Colecciones de Ubicación
    departamentos,
    provincias,
    distritos,

    // Carga & UI
    loading,
    loadingProvincias,
    loadingDistritos,
    error,
    handleGuardar,
    reset,
    isEdit,
  };
};
