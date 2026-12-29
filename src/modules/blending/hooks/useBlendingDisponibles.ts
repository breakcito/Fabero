import { useState, useCallback, useEffect } from "react";
import { BlendingService } from "../service/blending.service";
import type { ItemDisponibleResponse } from "../service/blending.responses";
import { AuxService } from "../../../service/auxiliar.service";
import type { RES_Proveedor } from "../../../service/responses/proveedor";
import { useNotify } from "../../../hooks/useNotify";

export const ID_EMPRESA_BLENDING_DEFAULT = 1;

export const useBlendingDisponibles = () => {
  const [disponibles, setDisponibles] = useState<ItemDisponibleResponse[]>([]);
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [idProveedorSeleccionado, setIdProveedorSeleccionado] = useState<number | null>(null);
  const [idEmpresaSeleccionada, setIdEmpresaSeleccionada] = useState<number>(ID_EMPRESA_BLENDING_DEFAULT);
  const [loadingDisponibles, setLoadingDisponibles] = useState<boolean>(false);
  const [loadingProveedores, setLoadingProveedores] = useState<boolean>(false);
  const { notifyError } = useNotify();

  const fetchCatalogos = useCallback(async () => {
    setLoadingProveedores(true);
    try {
      const resProv = await AuxService.get_proveedores();
      setProveedores(resProv.data || []);
    } catch {
      // Ignorar errores menores de catálogo
    } finally {
      setLoadingProveedores(false);
    }
  }, []);

  const fetchDisponibles = useCallback(async () => {
    setLoadingDisponibles(true);
    try {
      const data = await BlendingService.get_disponibles(
        idProveedorSeleccionado ?? undefined,
        idEmpresaSeleccionada
      );
      setDisponibles(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al cargar los lotes disponibles.";
      notifyError(message);
    } finally {
      setLoadingDisponibles(false);
    }
  }, [idProveedorSeleccionado, idEmpresaSeleccionada, notifyError]);

  useEffect(() => {
    fetchCatalogos();
  }, [fetchCatalogos]);

  useEffect(() => {
    fetchDisponibles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEmpresaSeleccionada, idProveedorSeleccionado]);

  const limpiarDisponibles = useCallback(() => {
    setDisponibles([]);
    setIdEmpresaSeleccionada(ID_EMPRESA_BLENDING_DEFAULT);
    setIdProveedorSeleccionado(null);
  }, []);

  return {
    disponibles,
    proveedores,
    idProveedorSeleccionado,
    setIdProveedorSeleccionado,
    idEmpresaSeleccionada,
    setIdEmpresaSeleccionada,
    loadingDisponibles,
    loadingProveedores,
    refetchDisponibles: fetchDisponibles,
    limpiarDisponibles,
  };
};
