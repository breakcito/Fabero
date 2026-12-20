import { useState, useCallback, useEffect, useMemo } from "react";
import dayjs from "dayjs";
import type {
  BlendingResponse,
  ItemDisponibleResponse,
} from "../service/blending.responses";
import type {
  EditarBlendingPayload,
  ItemTomadoPayload,
} from "../service/blending.requests";
import { BlendingService } from "../service/blending.service";
import { useNotify } from "../../../hooks/useNotify";
import type { IArchivo } from "../../../shared/interfaces/archivo";
import {
  calcularTotalesBlending,
  type AsignacionOptimizacion,
  type CandidatoOptimizacion,
} from "../utils/optimizar-combinacion";

export interface DetalleEditableBlending {
  key: string;
  id_detalle: number | null;
  id_lote_mineral: number | null;
  id_reblending: number | null;
  tipo_origen: "lote" | "blending";
  codigo: string;
  proveedor_nombre: string;
  peso_original: number;
  peso_tomado: number;
  tmh_disponible_externo: number;
  ley_humedad: number;
  ley_oro: number;
  ley_plata: number;
  ley_recuperacion: number;
  es_existente: boolean;
}

const claveOrigen = (idLote: number | null, idRebl: number | null): string =>
  idLote !== null ? `lote:${idLote}` : `blending:${idRebl}`;

export const useEditarBlending = (
  blending: BlendingResponse | null,
  disponibles: ItemDisponibleResponse[] = [],
  onSuccess?: () => void
) => {
  const [fechaHora, setFechaHora] = useState<Date | null>(null);
  const [observacion, setObservacion] = useState<string>("");
  const [notas, setNotas] = useState<string>("");
  const [evidenciasPersistidas, setEvidenciasPersistidas] = useState<IArchivo[]>([]);
  const [evidenciasFiles, setEvidenciasFiles] = useState<File[]>([]);
  const [evidenciasEliminadas, setEvidenciasEliminadas] = useState<string[]>([]);
  const [detallesEditables, setDetallesEditables] = useState<DetalleEditableBlending[]>([]);
  const [precioOro, setPrecioOro] = useState<number>(0);
  const [precioPlata, setPrecioPlata] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const { notifySuccess, notifyError } = useNotify();

  useEffect(() => {
    if (blending) {
      setFechaHora(blending.fecha_hora_blending ? new Date(blending.fecha_hora_blending) : null);
      setObservacion(blending.observacion || "");
      setNotas(blending.notas || "");
      setEvidenciasPersistidas(blending.evidencias || []);
      setEvidenciasEliminadas([]);
      setEvidenciasFiles([]);
      setPrecioOro(0);
      setPrecioPlata(0);
      setDetallesEditables(
        (blending.detalles || []).map((d) => ({
          key: claveOrigen(d.id_lote_mineral, d.id_reblending),
          id_detalle: d.id,
          id_lote_mineral: d.id_lote_mineral,
          id_reblending: d.id_reblending,
          tipo_origen: d.id_reblending !== null ? "blending" : "lote",
          codigo: d.codigo,
          proveedor_nombre: d.id_reblending !== null ? "Blending" : d.proveedor_nombre,
          peso_original: d.peso_tomado,
          peso_tomado: d.peso_tomado,
          tmh_disponible_externo: 0,
          ley_humedad: d.ley_humedad,
          ley_oro: d.ley_oro,
          ley_plata: d.ley_plata,
          ley_recuperacion: d.ley_recuperacion ?? 0,
          es_existente: true,
        }))
      );
    }
  }, [blending]);

  // Resolver máximo permitido por ítem (stock libre en BD + lo que este blend ya tomó)
  const detallesConLimite = useMemo(() => {
    return detallesEditables.map((det) => {
      const infoDisp = disponibles.find(
        (d) =>
          (det.id_lote_mineral !== null && d.id_lote_mineral === det.id_lote_mineral) ||
          (det.id_reblending !== null && d.id_reblending === det.id_reblending)
      );
      const stockExterno = infoDisp ? infoDisp.tmh_disponible : det.tmh_disponible_externo;
      const pesoMaximo = det.es_existente ? det.peso_original + stockExterno : stockExterno;
      return {
        ...det,
        tmh_disponible_externo: stockExterno,
        peso_maximo: pesoMaximo,
        ley_humedad: infoDisp?.ley_humedad ?? det.ley_humedad,
        ley_oro: infoDisp?.ley_oro ?? det.ley_oro,
        ley_plata: infoDisp?.ley_plata ?? det.ley_plata,
        ley_recuperacion: infoDisp?.ley_recuperacion ?? det.ley_recuperacion,
      };
    });
  }, [detallesEditables, disponibles]);

  const agregarDetalle = useCallback(
    (item: ItemDisponibleResponse) => {
      if (blending && item.tipo_origen === "blending" && item.id_reblending === blending.id) {
        notifyError("Un blending no puede contenerse a sí mismo.");
        return;
      }
      const key = claveOrigen(item.id_lote_mineral, item.id_reblending);
      setDetallesEditables((prev) => {
        if (prev.some((d) => d.key === key)) return prev;
        return [
          ...prev,
          {
            key,
            id_detalle: null,
            id_lote_mineral: item.tipo_origen === "lote" ? item.id_lote_mineral : null,
            id_reblending: item.tipo_origen === "blending" ? item.id_reblending : null,
            tipo_origen: item.tipo_origen,
            codigo: item.codigo,
            proveedor_nombre:
              item.tipo_origen === "blending" ? "Blending" : item.proveedor_nombre,
            peso_original: 0,
            peso_tomado: item.tmh_disponible,
            tmh_disponible_externo: item.tmh_disponible,
            ley_humedad: item.ley_humedad,
            ley_oro: item.ley_oro,
            ley_plata: item.ley_plata,
            ley_recuperacion: item.ley_recuperacion ?? 0,
            es_existente: false,
          },
        ];
      });
    },
    [blending, notifyError]
  );

  const quitarDetalle = useCallback((key: string) => {
    setDetallesEditables((prev) => prev.filter((d) => d.key !== key));
  }, []);

  const actualizarPesoDetalle = useCallback(
    (key: string, nuevoPeso: number) => {
      setDetallesEditables((prev) =>
        prev.map((d) => {
          if (d.key !== key) return d;
          const infoDisp = disponibles.find(
            (item) =>
              (d.id_lote_mineral !== null && item.id_lote_mineral === d.id_lote_mineral) ||
              (d.id_reblending !== null && item.id_reblending === d.id_reblending)
          );
          const stockExterno = infoDisp ? infoDisp.tmh_disponible : d.tmh_disponible_externo;
          const max = d.es_existente ? d.peso_original + stockExterno : stockExterno;
          const validado = max > 0 ? Math.max(0, Math.min(nuevoPeso, max)) : Math.max(0, nuevoPeso);
          return { ...d, peso_tomado: validado };
        })
      );
    },
    [disponibles]
  );

  const valoresEstimados = useMemo(
    () =>
      calcularTotalesBlending(
        detallesConLimite.map((d) => ({
          peso_tomado: d.peso_tomado,
          ley_humedad: d.ley_humedad,
          ley_oro: d.ley_oro,
          ley_plata: d.ley_plata,
          ley_recuperacion: d.ley_recuperacion ?? 0,
        })),
        precioOro,
        precioPlata
      ),
    [detallesConLimite, precioOro, precioPlata]
  );

  const candidatosOptimizacion: CandidatoOptimizacion[] = useMemo(
    () =>
      detallesConLimite.map((d) => ({
        key: d.key,
        codigo: d.codigo,
        proveedor_nombre: d.proveedor_nombre,
        tmh_disponible: d.peso_maximo,
        ley_oro: d.ley_oro,
        ley_plata: d.ley_plata,
        ley_humedad: d.ley_humedad,
        ley_recuperacion: d.ley_recuperacion ?? 0,
      })),
    [detallesConLimite]
  );

  const aplicarAsignacionesOptimizadas = useCallback(
    (asignaciones: AsignacionOptimizacion[], mensaje: string) => {
      const mapPesos = new Map(asignaciones.map((a) => [a.key, a.peso_tomado]));
      setDetallesEditables((prev) =>
        prev
          .map((d) => {
            const peso = mapPesos.get(d.key);
            if (peso === undefined || peso <= 0.01) return null;
            return { ...d, peso_tomado: peso };
          })
          .filter((x): x is DetalleEditableBlending => x !== null)
      );
      notifySuccess(mensaje);
    },
    [notifySuccess]
  );

  const detallesCambiaron = useMemo(() => {
    if (!blending) return false;
    const orig = blending.detalles || [];
    if (detallesEditables.length !== orig.length) return true;
    for (const det of detallesEditables) {
      const match = orig.find(
        (o) => claveOrigen(o.id_lote_mineral, o.id_reblending) === det.key
      );
      if (!match) return true;
      if (Math.abs(match.peso_tomado - det.peso_tomado) > 0.0001) return true;
    }
    return false;
  }, [blending, detallesEditables]);

  const hayCambios = useMemo(() => {
    if (!blending) return false;
    if (detallesCambiaron) return true;
    if (evidenciasFiles.length > 0) return true;
    if (evidenciasEliminadas.length > 0) return true;
    if (fechaHora && blending.fecha_hora_blending) {
      if (
        dayjs(fechaHora).format("YYYY-MM-DD HH:mm:ss") !==
        dayjs(blending.fecha_hora_blending).format("YYYY-MM-DD HH:mm:ss")
      ) {
        return true;
      }
    }
    if ((observacion || "") !== (blending.observacion || "")) return true;
    if ((notas || "") !== (blending.notas || "")) return true;
    return false;
  }, [
    blending,
    detallesCambiaron,
    evidenciasFiles,
    evidenciasEliminadas,
    fechaHora,
    observacion,
    notas,
  ]);

  const quitarEvidenciaPersistida = useCallback((path: string) => {
    setEvidenciasPersistidas((prev) =>
      prev.filter((item) => item.path_relativo !== path && item.url !== path)
    );
    const nombre = path.split("/").pop() || "Evidencia";
    setEvidenciasEliminadas((prev) => [...prev, nombre]);
  }, []);

  const submit = async () => {
    if (!blending) return;
    if (blending.esta_confirmado) {
      notifyError("No se puede editar un blending confirmado.");
      return;
    }
    if (blending.usado_en_despacho) {
      notifyError("No se puede editar un blending utilizado en un despacho activo.");
      return;
    }
    if (!hayCambios) {
      notifyError("No hay cambios para guardar.");
      return;
    }
    if (detallesEditables.length === 0) {
      notifyError("El blending debe mantener al menos un lote o blending.");
      return;
    }
    const invalido = detallesEditables.find((d) => d.peso_tomado <= 0);
    if (invalido) {
      notifyError(`El peso a tomar para ${invalido.codigo} debe ser mayor a 0.`);
      return;
    }

    const fechaHoraCambio =
      fechaHora && blending.fecha_hora_blending
        ? dayjs(fechaHora).format("YYYY-MM-DD HH:mm:ss") !==
          dayjs(blending.fecha_hora_blending).format("YYYY-MM-DD HH:mm:ss")
        : false;

    const nombresNuevos = evidenciasFiles.map((f) => f.name);
    const detallesPayload: ItemTomadoPayload[] = detallesEditables.map((d) => ({
      id_detalle: d.id_detalle ?? undefined,
      id_lote_mineral: d.id_lote_mineral,
      id_reblending: d.id_reblending,
      peso_tomado: Number(d.peso_tomado.toFixed(2)),
    }));

    const payload: EditarBlendingPayload = {
      fecha_hora_blending: fechaHoraCambio
        ? dayjs(fechaHora).format("YYYY-MM-DD HH:mm:ss")
        : undefined,
      observacion: (observacion || "") !== (blending.observacion || "") ? observacion : undefined,
      notas: (notas || "") !== (blending.notas || "") ? notas : undefined,
      evidencias_existentes: evidenciasPersistidas,
      evidencias_nuevas: evidenciasFiles,
      nombres_evidencias_nuevas: nombresNuevos.length > 0 ? nombresNuevos : undefined,
      nombres_evidencias_eliminadas:
        evidenciasEliminadas.length > 0 ? evidenciasEliminadas : undefined,
      detalles: detallesCambiaron ? detallesPayload : undefined,
    };

    setLoading(true);
    try {
      await BlendingService.editar_blending(blending.id, payload);
      notifySuccess("Blending actualizado exitosamente.");
      if (onSuccess) onSuccess();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al editar el blending.";
      notifyError(message);
    } finally {
      setLoading(false);
    }
  };

  return {
    fechaHora,
    setFechaHora,
    observacion,
    setObservacion,
    notas,
    setNotas,
    evidenciasPersistidas,
    evidenciasFiles,
    setEvidenciasFiles,
    detallesConLimite,
    precioOro,
    setPrecioOro,
    precioPlata,
    setPrecioPlata,
    valoresEstimados,
    candidatosOptimizacion,
    hayCambios,
    quitarEvidenciaPersistida,
    agregarDetalle,
    quitarDetalle,
    actualizarPesoDetalle,
    aplicarAsignacionesOptimizadas,
    submit,
    loading,
  };
};
