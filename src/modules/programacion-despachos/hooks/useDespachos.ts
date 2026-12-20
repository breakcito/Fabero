import { useCallback, useEffect, useMemo, useState } from "react";
import { ProgramacionDespachosService } from "../service/programacion-despachos.service";
import type { DespachoFiltros } from "../service/programacion-despachos.requests";
import type { DespachoDetalle, DespachoListItem } from "../service/programacion-despachos.responses";
import { useNotify } from "../../../hooks/useNotify";
import {
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";

const filtrosIniciales = (): DespachoFiltros => ({
  id_cliente: undefined,
  fecha_inicio: defaultFechaInicio(),
  fecha_fin: defaultFechaFin(),
});

export const useDespachos = () => {
  const [filtros, setFiltros] = useState<DespachoFiltros>(filtrosIniciales);
  const [despachos, setDespachos] = useState<DespachoListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const { notifyError } = useNotify();

  const fetchDespachos = useCallback(
    async (f: DespachoFiltros) => {
      setLoading(true);
      try {
        const data = await ProgramacionDespachosService.getDespachos(f);
        setDespachos(data);
      } catch (e) {
        console.error(e);
        notifyError("Error al cargar los despachos");
      } finally {
        setLoading(false);
      }
    },
    [notifyError],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDespachos(filtros);
    }, 300);
    return () => clearTimeout(timer);
  }, [filtros, fetchDespachos]);

  const limpiarFiltros = useCallback(() => {
    setFiltros(filtrosIniciales());
  }, []);

  const upsertDespacho = useCallback((nuevo: DespachoListItem) => {
    setDespachos((prev) => {
      const idx = prev.findIndex((d) => d.id === nuevo.id);
      if (idx === -1) return [nuevo, ...prev];
      const copia = [...prev];
      copia[idx] = nuevo;
      return copia;
    });
  }, []);

  const reemplazarDespacho = useCallback(
    (full: DespachoDetalle | DespachoListItem) => {
      if ("cabecera" in full) {
        const c = full.cabecera;
        const despachoListo: DespachoListItem = {
          id: c.id,
          id_cliente: c.id_cliente,
          cliente_razon_social: c.cliente_razon_social,
          cliente_ruc: c.cliente_ruc,
          id_punto_destino: c.id_punto_destino,
          punto_destino_direccion: c.punto_destino_direccion,
          id_empresa: c.id_empresa,
          empresa_razon_social: c.empresa_razon_social,
          id_empleado_registro: c.id_empleado_registro,
          empleado_registro_nombre: c.empleado_registro_nombre,
          id_empleado_anulacion: c.id_empleado_anulacion,
          fecha_hora_anulacion: c.fecha_hora_anulacion,
          id_empleado_fin: c.id_empleado_fin,
          empleado_fin_nombre: c.empleado_fin_nombre,
          esta_finalizado: c.esta_finalizado,
          fecha_hora_fin: c.fecha_hora_fin,
          correlativo: c.correlativo,
          numero_correlativo: c.numero_correlativo,
          es_anulado: c.es_anulado,
          created_at: c.created_at,
          total_distribuciones: full.distribuciones.length,
          peso_total_tomado: full.detalles.reduce((acc, d) => acc + (d.peso_tomado ?? 0), 0),
          peso_total_pendiente: full.detalles.reduce((acc, d) => acc + (d.peso_actual ?? 0), 0),
        };
        upsertDespacho(despachoListo);
      } else {
        upsertDespacho(full);
      }
    },
    [upsertDespacho],
  );

  const recargar = useCallback(() => {
    fetchDespachos(filtros);
  }, [fetchDespachos, filtros]);

  const despachoCount = useMemo(() => despachos.length, [despachos]);

  return {
    filtros,
    setFiltros,
    limpiarFiltros,
    despachos,
    despachoCount,
    loading,
    recargar,
    upsertDespacho,
    reemplazarDespacho,
  };
};
