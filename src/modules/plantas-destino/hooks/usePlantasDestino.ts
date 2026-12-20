import { useState, useEffect, useMemo } from "react";
import { PlantasDestinoService } from "../service/plantas-destino.service";
import type { PlantaDestinoResponse } from "../service/plantas-destino.responses";
import { useNotify } from "../../../hooks/useNotify";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";

export type FiltroParaVentaMineral = "todos" | "con_venta" | "sin_venta";

export const usePlantasDestino = () => {
  const [plantas, setPlantas] = useState<PlantaDestinoResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<FiltroParaVentaMineral>("todos");
  const { notifyError, notifySuccess } = useNotify();

  const fetchPlantas = async (tipo: FiltroParaVentaMineral = filtroTipo) => {
    setLoading(true);
    try {
      const paraVentaMineral =
        tipo === "con_venta"
          ? true
          : tipo === "sin_venta"
            ? false
            : undefined;
      const data = await PlantasDestinoService.getPlantas(paraVentaMineral);
      setPlantas(data);
    } catch (e) {
      console.error(e);
      notifyError("Ocurrió un error al cargar los clientes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlantas(filtroTipo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroTipo]);

  const plantasFiltradas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return plantas.filter((p) => {
      if (filtroTipo === "con_venta" && !p.para_venta_mineral) return false;
      if (filtroTipo === "sin_venta" && p.para_venta_mineral) return false;
      if (!q) return true;
      return (
        p.razon_social.toLowerCase().includes(q) ||
        p.ruc.toLowerCase().includes(q)
      );
    });
  }, [plantas, searchQuery, filtroTipo]);

  const insertPlanta = (p: PlantaDestinoResponse) => {
    setPlantas((prev) => {
      const exists = prev.some((item) => item.id === p.id);
      if (exists) {
        return prev.map((item) => (item.id === p.id ? p : item));
      }
      return [p, ...prev];
    });
  };

  const updatePlanta = (p: PlantaDestinoResponse) => {
    setPlantas((prev) => prev.map((item) => (item.id === p.id ? p : item)));
  };

  const toggleEstado = async (id: number, currentEstado: EstadoBase) => {
    const nuevoEstado =
      currentEstado === EstadoBase.Activo ? EstadoBase.Inactivo : EstadoBase.Activo;
    setTogglingIds((prev) => ({ ...prev, [id]: true }));
    try {
      const updated = await PlantasDestinoService.cambiarEstadoPlanta(id, nuevoEstado);
      updatePlanta(updated);
      notifySuccess(`Planta de destino ${nuevoEstado.toLowerCase()} correctamente`);
    } catch (e) {
      console.error(e);
      notifyError("No se pudo cambiar el estado de la planta de destino");
      throw e;
    } finally {
      setTogglingIds((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }
  };

  const actualizarCantidadCuentasPlanta = (idPlanta: number, count: number) => {
    setPlantas((prev) =>
      prev.map((p) => (p.id === idPlanta ? { ...p, cantidad_cuentas: count } : p))
    );
  };

  const actualizarCantidadPuntosLlegadaPlanta = (idPlanta: number, count: number) => {
    setPlantas((prev) =>
      prev.map((p) => (p.id === idPlanta ? { ...p, cantidad_puntos_llegada: count } : p))
    );
  };

  return {
    plantas: plantasFiltradas,
    loading,
    togglingIds,
    searchQuery,
    setSearchQuery,
    filtroTipo,
    setFiltroTipo,
    fetchPlantas,
    insertPlanta,
    updatePlanta,
    toggleEstado,
    actualizarCantidadCuentasPlanta,
    actualizarCantidadPuntosLlegadaPlanta,
  };
};
