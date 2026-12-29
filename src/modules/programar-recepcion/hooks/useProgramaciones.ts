import { useState, useEffect, useMemo } from "react";
import { ProgramarRecepcionService } from "../service/programar-recepcion.service";
import type { ProgramacionListItem } from "../service/programar-recepcion.responses";
import { useNotify } from "../../../hooks/useNotify";
import {
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";

const getTodayString = defaultFechaFin;

export { getTodayString };

export const useProgramaciones = () => {
  const [programaciones, setProgramaciones] = useState<ProgramacionListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [estadoConfirmacion, setEstadoConfirmacion] = useState<
    "todos" | "pendientes" | "confirmadas"
  >("todos");
  const [fechaInicio, setFechaInicio] = useState<string>(defaultFechaInicio());
  const [fechaFin, setFechaFin] = useState<string>(defaultFechaFin());
  const { notifyError } = useNotify();

  const fetchProgramaciones = async () => {
    setLoading(true);
    try {
      const data = await ProgramarRecepcionService.getProgramaciones({
        estado_confirmacion: estadoConfirmacion,
        fecha_inicio: fechaInicio || undefined,
        fecha_fin: fechaFin || undefined,
      });
      setProgramaciones(data);
    } catch (e) {
      console.error(e);
      const axiosLike = e as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const backendMsg = axiosLike?.response?.data?.message;
      const fallback =
        e instanceof Error && e.message
          ? e.message
          : "Ocurrió un error al cargar las programaciones";
      notifyError(backendMsg || fallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProgramaciones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fechaInicio, fechaFin, estadoConfirmacion]);

  const programacionesFiltradas = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return programaciones;
    return programaciones.filter((p) => {
      const proveedores = (p.proveedores ?? [])
        .map((prov) => prov.razon_social ?? "")
        .join(" ");
      const clientes = (p.clientes ?? [])
        .map((cli) => cli.razon_social ?? "")
        .join(" ");
      const guias = [...(p.guias ?? []), ...(p.guias_salida ?? [])]
        .map((g) => `${g.guia_remitente ?? ""} ${g.guia_transportista ?? ""}`)
        .join(" ");

      return (
        p.empresa_transporte_razon_social.toLowerCase().includes(q) ||
        (p.vehiculo_placa ?? "").toLowerCase().includes(q) ||
        (p.conductor_nombre_completo ?? "").toLowerCase().includes(q) ||
        (p.tipo_ingreso ?? "").toLowerCase().includes(q) ||
        (p.despacho_correlativo ?? "").toLowerCase().includes(q) ||
        (p.despacho_cliente_razon_social ?? "").toLowerCase().includes(q) ||
        proveedores.toLowerCase().includes(q) ||
        clientes.toLowerCase().includes(q) ||
        guias.toLowerCase().includes(q)
      );
    });
  }, [programaciones, searchQuery]);

  const resetFilters = () => {
    setSearchQuery("");
    setEstadoConfirmacion("todos");
    setFechaInicio(getTodayString());
    setFechaFin(getTodayString());
  };

  const insertProgramacion = (p: ProgramacionListItem) => {
    setProgramaciones((prev) => {
      const exists = prev.some((item) => item.id === p.id);
      if (exists) {
        return prev.map((item) => (item.id === p.id ? p : item));
      }
      return [p, ...prev];
    });
  };

  return {
    programaciones: programacionesFiltradas,
    loading,
    searchQuery,
    setSearchQuery,
    estadoConfirmacion,
    setEstadoConfirmacion,
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    resetFilters,
    fetchProgramaciones,
    insertProgramacion,
  };
};
