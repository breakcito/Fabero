import { useState, useCallback, useEffect } from "react";
import { BlendingService } from "../service/blending.service";
import type { ItemDisponibleResponse } from "../service/blending.responses";
import { AuxService } from "../../../service/auxiliar.service";
import type { RES_Proveedor } from "../../../service/responses/proveedor";
import type { RES_Empresa } from "../../../service/responses/empresa";
import { useNotify } from "../../../hooks/useNotify";

export const obtenerIdEmpresaFabero = (empresas: RES_Empresa[]): number | null => {
  if (empresas.length === 0) return null;
  const faberoPorNombre = empresas.find((e) =>
    e.razon_social.toLowerCase().includes("fabero")
  );
  if (faberoPorNombre) return faberoPorNombre.id_empresa;
  const empresaUno = empresas.find((e) => e.id_empresa === 1);
  if (empresaUno) return empresaUno.id_empresa;
  return empresas[0].id_empresa;
};

export const useBlendingDisponibles = () => {
  const [disponibles, setDisponibles] = useState<ItemDisponibleResponse[]>([]);
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [empresas, setEmpresas] = useState<RES_Empresa[]>([]);
  const [idProveedorSeleccionado, setIdProveedorSeleccionado] = useState<number | null>(null);
  const [idEmpresaSeleccionada, setIdEmpresaSeleccionada] = useState<number | null>(null);
  const [loadingDisponibles, setLoadingDisponibles] = useState<boolean>(false);
  const [loadingProveedores, setLoadingProveedores] = useState<boolean>(false);
  const [loadingEmpresas, setLoadingEmpresas] = useState<boolean>(false);
  const { notifyError } = useNotify();

  const fetchCatalogos = useCallback(async () => {
    setLoadingProveedores(true);
    setLoadingEmpresas(true);
    try {
      const [resProv, resEmp] = await Promise.all([
        AuxService.get_proveedores(),
        AuxService.get_empresas(),
      ]);
      const listaEmpresas = resEmp.data || [];
      setProveedores(resProv.data || []);
      setEmpresas(listaEmpresas);
      const idFabero = obtenerIdEmpresaFabero(listaEmpresas);
      if (idFabero !== null) {
        setIdEmpresaSeleccionada((prev) => prev ?? idFabero);
      }
    } catch {
      // Ignorar errores menores de catálogo
    } finally {
      setLoadingProveedores(false);
      setLoadingEmpresas(false);
    }
  }, []);

  const fetchDisponibles = useCallback(async () => {
    setLoadingDisponibles(true);
    try {
      const data = await BlendingService.get_disponibles(
        idProveedorSeleccionado ?? undefined,
        idEmpresaSeleccionada ?? undefined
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
    if (idEmpresaSeleccionada !== null || idProveedorSeleccionado !== null) {
      fetchDisponibles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEmpresaSeleccionada, idProveedorSeleccionado]);

  const seleccionarEmpresaFabero = useCallback(() => {
    const idFabero = obtenerIdEmpresaFabero(empresas);
    if (idFabero !== null) {
      setIdEmpresaSeleccionada(idFabero);
    }
  }, [empresas]);

  const limpiarDisponibles = useCallback(() => {
    setDisponibles([]);
    const idFabero = obtenerIdEmpresaFabero(empresas);
    if (idFabero !== null) {
      setIdEmpresaSeleccionada(idFabero);
    }
    setIdProveedorSeleccionado(null);
  }, [empresas]);

  return {
    disponibles,
    proveedores,
    empresas,
    idProveedorSeleccionado,
    setIdProveedorSeleccionado,
    idEmpresaSeleccionada,
    setIdEmpresaSeleccionada,
    seleccionarEmpresaFabero,
    loadingDisponibles,
    loadingProveedores,
    loadingEmpresas,
    refetchDisponibles: fetchDisponibles,
    limpiarDisponibles,
  };
};
