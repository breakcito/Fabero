import { useCallback, useState } from "react";
import { MuestreoService } from "../service/muestreo.service";
import type { DTO_ConfirmarMuestreo } from "../service/muestreo.requests";
import type { RES_LoteMuestreo } from "../service/muestreo.responses";
import { useNotify } from "../../../hooks/useNotify";

/**
 * Estado y acciones del módulo de Muestreo.
 *
 * El listado muestra los lotes que aún no tienen muestreo confirmado
 * (o cuyo correlativo es temporal). Al confirmar, el lote sale del listado.
 */
export const useMuestreo = () => {
  const [lotes, setLotes] = useState<RES_LoteMuestreo[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const { notifySuccess, notifyError } = useNotify();

  const loadLotes = useCallback(
    async (filtros: { fecha_inicio?: string | null; fecha_fin?: string | null } = {}) => {
      setLoading(true);
      try {
        const data = await MuestreoService.get_lotes(filtros);
        setLotes(data);
      } catch (e) {
        console.error("Error al cargar los lotes pendientes de muestreo", e);
        notifyError(
          e instanceof Error
            ? e.message
            : "Ocurrió un error al cargar los lotes pendientes de muestreo",
        );
      } finally {
        setLoading(false);
      }
    },
    [notifyError],
  );

  /**
   * Confirma el muestreo de un lote y actualiza únicamente ese registro local
   * (sin volver a pedir toda la lista).
   */
  const confirmarMuestreo = useCallback(
    async (idLote: number, dto: DTO_ConfirmarMuestreo): Promise<boolean> => {
      setConfirmando(true);
      try {
        const loteActualizado = await MuestreoService.confirmar_muestreo(
          idLote,
          dto,
        );
        setLotes((prev) =>
          prev
            .map((item) =>
              item.id === loteActualizado.id ? loteActualizado : item,
            )
            .sort((a, b) => {
              const aConf = a.muestreo_confirmado ? 1 : 0;
              const bConf = b.muestreo_confirmado ? 1 : 0;
              if (aConf !== bConf) return aConf - bConf;
              return b.created_at.localeCompare(a.created_at);
            }),
        );
        notifySuccess("Muestreo confirmado correctamente");
        return true;
      } catch (e) {
        console.error("Error al confirmar el muestreo", e);
        notifyError(
          e instanceof Error
            ? e.message
            : "No se pudo confirmar el muestreo del lote",
        );
        return false;
      } finally {
        setConfirmando(false);
      }
    },
    [notifyError, notifySuccess],
  );

  return {
    lotes,
    loading,
    confirmando,
    loadLotes,
    confirmarMuestreo,
  };
};
