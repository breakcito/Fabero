import { useState, useMemo, useCallback } from "react";
import dayjs from "dayjs";
import type { ItemDisponibleResponse } from "../service/blending.responses";
import type { CrearBlendingPayload } from "../service/blending.requests";
import { BlendingService } from "../service/blending.service";
import { useNotify } from "../../../hooks/useNotify";
import {
  calcularTotalesBlending,
  type AsignacionOptimizacion,
  type CandidatoOptimizacion,
} from "../utils/optimizar-combinacion";

export interface ItemSeleccionado {
  item: ItemDisponibleResponse;
  peso_tomado: number;
}

export const claveItemDisponible = (item: ItemDisponibleResponse): string =>
  item.tipo_origen === "lote"
    ? `lote:${item.id_lote_mineral ?? item.codigo}`
    : `blending:${item.id_reblending ?? item.codigo}`;

export const useRegistroBlending = (onSuccess?: () => void) => {
  const [seleccionados, setSeleccionados] = useState<ItemSeleccionado[]>([]);
  const [fechaHoraBlending, setFechaHoraBlending] = useState<Date | null>(new Date());
  const [observacion, setObservacion] = useState<string>("");
  const [notas, setNotas] = useState<string>("");
  const [evidencias, setEvidencias] = useState<string[]>([]);
  const [evidenciasFiles, setEvidenciasFiles] = useState<File[]>([]);
  const [precioOro, setPrecioOro] = useState<number>(0);
  const [precioPlata, setPrecioPlata] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const { notifySuccess, notifyError } = useNotify();

  const agregarItem = useCallback((item: ItemDisponibleResponse) => {
    setSeleccionados((prev) => {
      const key = claveItemDisponible(item);
      if (prev.some((s) => claveItemDisponible(s.item) === key)) return prev;
      return [...prev, { item, peso_tomado: item.tmh_disponible }];
    });
  }, []);

  const removerItem = useCallback((item: ItemDisponibleResponse) => {
    const key = claveItemDisponible(item);
    setSeleccionados((prev) => prev.filter((s) => claveItemDisponible(s.item) !== key));
  }, []);

  const setPesoTomado = useCallback((item: ItemDisponibleResponse, nuevoPeso: number) => {
    const key = claveItemDisponible(item);
    setSeleccionados((prev) =>
      prev.map((s) => {
        if (claveItemDisponible(s.item) !== key) return s;
        const pesoValidado = Math.max(0, Math.min(nuevoPeso, s.item.tmh_disponible));
        return { ...s, peso_tomado: pesoValidado };
      })
    );
  }, []);

  const resetForm = useCallback(() => {
    setSeleccionados([]);
    setFechaHoraBlending(new Date());
    setObservacion("");
    setNotas("");
    setEvidencias([]);
    setEvidenciasFiles([]);
    setPrecioOro(0);
    setPrecioPlata(0);
  }, []);

  const valoresEstimados = useMemo(
    () =>
      calcularTotalesBlending(
        seleccionados.map(({ item, peso_tomado }) => ({
          peso_tomado,
          ley_humedad: item.ley_humedad,
          ley_oro: item.ley_oro,
          ley_plata: item.ley_plata,
          ley_recuperacion: item.ley_recuperacion ?? 0,
        })),
        precioOro,
        precioPlata
      ),
    [seleccionados, precioOro, precioPlata]
  );

  const candidatosOptimizacion: CandidatoOptimizacion[] = useMemo(
    () =>
      seleccionados.map(({ item }) => ({
        key: claveItemDisponible(item),
        codigo: item.codigo,
        proveedor_nombre:
          item.tipo_origen === "blending" ? "Blending" : item.proveedor_nombre,
        tmh_disponible: item.tmh_disponible,
        ley_oro: item.ley_oro,
        ley_plata: item.ley_plata,
        ley_humedad: item.ley_humedad,
        ley_recuperacion: item.ley_recuperacion ?? 0,
      })),
    [seleccionados]
  );

  const aplicarAsignacionesOptimizadas = useCallback(
    (asignaciones: AsignacionOptimizacion[], mensaje: string) => {
      const mapPesos = new Map(asignaciones.map((a) => [a.key, a.peso_tomado]));
      setSeleccionados((prev) =>
        prev
          .map((s) => {
            const peso = mapPesos.get(claveItemDisponible(s.item));
            if (peso === undefined || peso <= 0.01) return null;
            return { ...s, peso_tomado: Math.min(peso, s.item.tmh_disponible) };
          })
          .filter((x): x is ItemSeleccionado => x !== null)
      );
      notifySuccess(mensaje);
    },
    [notifySuccess]
  );

  const submit = async (idEmpresa?: number | null) => {
    if (seleccionados.length === 0) {
      notifyError("Debe seleccionar al menos un lote o blending.");
      return;
    }

    const invalido = seleccionados.find((s) => s.peso_tomado <= 0);
    if (invalido) {
      notifyError(`El peso a tomar para ${invalido.item.codigo} debe ser mayor a 0.`);
      return;
    }

    const payload: CrearBlendingPayload = {
      id_empresa: idEmpresa ?? undefined,
      fecha_hora_blending: fechaHoraBlending
        ? dayjs(fechaHoraBlending).format("YYYY-MM-DD HH:mm:ss")
        : undefined,
      observacion,
      notas,
      evidencias: evidenciasFiles,
      detalles: seleccionados.map((s) => ({
        id_lote_mineral: s.item.tipo_origen === "lote" ? s.item.id_lote_mineral : null,
        id_reblending: s.item.tipo_origen === "blending" ? s.item.id_reblending : null,
        peso_tomado: s.peso_tomado,
      })),
    };

    setLoading(true);
    try {
      await BlendingService.crear_blending(payload);
      notifySuccess("Blending registrado exitosamente.");
      resetForm();
      if (onSuccess) onSuccess();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al registrar el blending.";
      notifyError(message);
    } finally {
      setLoading(false);
    }
  };

  return {
    seleccionados,
    fechaHoraBlending,
    setFechaHoraBlending,
    observacion,
    setObservacion,
    notas,
    setNotas,
    evidencias,
    setEvidencias,
    evidenciasFiles,
    setEvidenciasFiles,
    precioOro,
    setPrecioOro,
    precioPlata,
    setPrecioPlata,
    valoresEstimados,
    candidatosOptimizacion,
    agregarItem,
    removerItem,
    setPesoTomado,
    aplicarAsignacionesOptimizadas,
    resetForm,
    submit,
    loading,
  };
};
