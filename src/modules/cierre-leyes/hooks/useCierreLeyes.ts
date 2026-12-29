import { useState, useCallback, useEffect, useRef } from "react";
import { CierreLeyesService } from "../service/cierre-leyes.service";
import { AuxService } from "../../../service/auxiliar.service";
import type {
  LoteSugeridoResponse,
  LoteCierreResponse,
  MuestraExternaResponse,
  MuestraAsociadaResponse,
  IArchivoDoc,
  GrupoAnalisisLoteResponse,
  AnalisisMineralResponse,
} from "../service/cierre-leyes.responses";
import type { RES_Laboratorio } from "../../../service/responses/laboratorio";
import type { RES_Proveedor } from "../../../service/responses/proveedor";
import { useNotify } from "../../../hooks/useNotify";
import type {
  FiltrosLotesSugeridos,
  CrearGrupoPayload,
  AgregarAnalisisGrupoPayload,
  GuardarValoresAnalisisPayload,
  GuardarLeyesCierreGrupoPayload,
  IniciarMuestraPayload,
} from "../service/cierre-leyes.service";

export const useCierreLeyes = () => {
  const { notifySuccess, notifyError } = useNotify();

  const [lotes, setLotes] = useState<LoteCierreResponse[]>([]);
  const [lotesSugeridos, setLotesSugeridos] = useState<LoteSugeridoResponse[]>([]);
  const [laboratorios, setLaboratorios] = useState<RES_Laboratorio[]>([]);
  const [muestras, setMuestras] = useState<MuestraExternaResponse[]>([]);
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);

  const [loading, setLoading] = useState(false);
  const [loadingSugeridos, setLoadingSugeridos] = useState(false);
  const [loadingLaboratorios, setLoadingLaboratorios] = useState(false);
  const [loadingMuestras, setLoadingMuestras] = useState(false);
  const [loadingProveedores, setLoadingProveedores] = useState(false);

  const [guardandoValorPorAnalisis, setGuardandoValorPorAnalisis] = useState<Record<number, boolean>>({});
  const [guardandoCierrePorGrupo, setGuardandoCierrePorGrupo] = useState<Record<number, boolean>>({});
  const [creandoGrupo, setCreandoGrupo] = useState(false);
  const [iniciandoMuestra, setIniciandoMuestra] = useState(false);
  const [agregandoAnalisis, setAgregandoAnalisis] = useState<Record<number, boolean>>({});
  const [eliminandoAnalisis, setEliminandoAnalisis] = useState<Record<number, boolean>>({});
  const [eliminandoMuestraExterna, setEliminandoMuestraExterna] = useState<Record<number, boolean>>({});
  const [confirmandoLote, setConfirmandoLote] = useState<Record<number, boolean>>({});
  const [actualizandoFechaMuestreo, setActualizandoFechaMuestreo] = useState<Record<number, boolean>>({});
  const [asociandoMuestra, setAsociandoMuestra] = useState<Record<number, boolean>>({});
  const [subiendoDocsPorAnalisis, setSubiendoDocsPorAnalisis] = useState<Record<number, boolean>>({});

  const [muestrasAsociadasPorGrupo, setMuestrasAsociadasPorGrupo] = useState<Record<number, MuestraAsociadaResponse[]>>({});

  const lotesRef = useRef(lotes);
  const muestrasRef = useRef(muestras);
  const lastFiltrosRef = useRef<FiltrosLotesSugeridos | undefined>(undefined);
  useEffect(() => {
    lotesRef.current = lotes;
  }, [lotes]);
  useEffect(() => {
    muestrasRef.current = muestras;
  }, [muestras]);

  const upsertLoteLocal = useCallback((lote: LoteCierreResponse | null | undefined) => {
    if (!lote) return;
    setLotes((prev) =>
      prev.some((l) => l.id === lote.id)
        ? prev.map((l) => (l.id === lote.id ? lote : l))
        : [lote, ...prev].sort((a, b) => b.id - a.id),
    );
    setLotesSugeridos((prev) => prev.filter((l) => l.id !== lote.id));
  }, []);

  const upsertMuestraLocal = useCallback((muestra: MuestraExternaResponse | null | undefined) => {
    if (!muestra) return;
    setMuestras((prev) =>
      prev.some((m) => m.id === muestra.id)
        ? prev.map((m) => (m.id === muestra.id ? muestra : m))
        : [muestra, ...prev].sort((a, b) => b.id - a.id),
    );
  }, []);

  const cargarLotes = useCallback(async (filtros?: FiltrosLotesSugeridos) => {
    if (filtros !== undefined) {
      lastFiltrosRef.current = filtros;
    }
    const filtrosAplicar = filtros !== undefined ? filtros : lastFiltrosRef.current;
    setLoading(true);
    try {
      const data = await CierreLeyesService.getLotesCierre(filtrosAplicar);
      setLotes(data ?? []);
    } catch (err: unknown) {
      console.error(err);
      notifyError("Ocurrió un error al cargar los lotes de cierre");
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  const cargarLotesSugeridos = useCallback(async () => {
    setLoadingSugeridos(true);
    try {
      const data = await CierreLeyesService.getLotesSugeridos();
      setLotesSugeridos(data ?? []);
    } catch (err: unknown) {
      console.error(err);
      notifyError("Ocurrió un error al cargar los lotes sugeridos");
    } finally {
      setLoadingSugeridos(false);
    }
  }, [notifyError]);

  const cargarLaboratorios = useCallback(async () => {
    setLoadingLaboratorios(true);
    try {
      const data = await AuxService.get_laboratorios();
      setLaboratorios(data ?? []);
    } catch (err: unknown) {
      console.error(err);
      notifyError("Ocurrió un error al cargar laboratorios");
    } finally {
      setLoadingLaboratorios(false);
    }
  }, [notifyError]);

  const cargarMuestras = useCallback(async () => {
    setLoadingMuestras(true);
    try {
      const data = await CierreLeyesService.getMuestrasExternas();
      setMuestras(data ?? []);
    } catch (err: unknown) {
      console.error(err);
      notifyError("Ocurrió un error al cargar las muestras externas");
    } finally {
      setLoadingMuestras(false);
    }
  }, [notifyError]);

  const cargarProveedores = useCallback(async () => {
    setLoadingProveedores(true);
    try {
      const res = await AuxService.get_proveedores();
      setProveedores(res.data ?? []);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setLoadingProveedores(false);
    }
  }, []);

  const crearGrupo = useCallback(async (payload: CrearGrupoPayload): Promise<boolean> => {
    setCreandoGrupo(true);
    try {
      const res = await CierreLeyesService.crearGrupo(payload);
      upsertLoteLocal(res?.lote);
      notifySuccess("Grupo de análisis creado correctamente");
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError("Error al crear el grupo de análisis");
      return false;
    } finally {
      setCreandoGrupo(false);
    }
  }, [upsertLoteLocal, notifySuccess, notifyError]);

  const agregarAnalisisGrupo = useCallback(async (idGrupo: number, payload: AgregarAnalisisGrupoPayload): Promise<boolean> => {
    setAgregandoAnalisis((prev) => ({ ...prev, [idGrupo]: true }));
    try {
      const res = await CierreLeyesService.agregarAnalisisGrupo(idGrupo, payload);
      upsertLoteLocal(res?.lote);
      const count = payload.analisis?.length ?? 1;
      notifySuccess(count > 1 ? `${count} análisis agregados al grupo` : "Análisis agregado correctamente al grupo");
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError("Error al agregar análisis al grupo");
      return false;
    } finally {
      setAgregandoAnalisis((prev) => ({ ...prev, [idGrupo]: false }));
    }
  }, [upsertLoteLocal, notifySuccess, notifyError]);

  const agregarAnalisisMuestraExterna = useCallback(
    async (idMuestraExterna: number, payload: AgregarAnalisisGrupoPayload): Promise<boolean> => {
      setAgregandoAnalisis((prev) => ({ ...prev, [idMuestraExterna]: true }));
      try {
        const res = await CierreLeyesService.agregarAnalisisMuestraExterna(idMuestraExterna, payload);
        upsertMuestraLocal(res?.muestra);
        const count = payload.analisis?.length ?? 1;
        notifySuccess(count > 1 ? `${count} análisis agregados a la muestra` : "Análisis agregado correctamente a la muestra");
        return true;
      } catch (err: unknown) {
        console.error(err);
        notifyError("Error al agregar análisis a la muestra");
        return false;
      } finally {
        setAgregandoAnalisis((prev) => ({ ...prev, [idMuestraExterna]: false }));
      }
    },
    [upsertMuestraLocal, notifySuccess, notifyError]
  );

  const guardarValoresAnalisis = useCallback(
    async (idAnalisis: number, payload: GuardarValoresAnalisisPayload): Promise<boolean> => {
      setGuardandoValorPorAnalisis((prev) => ({ ...prev, [idAnalisis]: true }));

      const prevLotesSnapshot = lotesRef.current;
      const prevMuestrasSnapshot = muestrasRef.current;

      setMuestras((prevMuestras) =>
        prevMuestras.map((muestra) => {
          const tieneEsteAnalisis = muestra.analisis.some((an) => an.id === idAnalisis);
          if (!tieneEsteAnalisis) return muestra;

          const esHumedadORec =
            "ley_humedad" in payload || "ley_recuperacion" in payload;

          return {
            ...muestra,
            analisis: muestra.analisis.map((an: AnalisisMineralResponse) => {
              if (esHumedadORec) {
                return { ...an, ...payload };
              }
              return an.id === idAnalisis ? { ...an, ...payload } : an;
            }),
          };
        })
      );

      setLotes((prevLotes) =>
        prevLotes.map((lote) => {
          const updateGrupo = (g: GrupoAnalisisLoteResponse): GrupoAnalisisLoteResponse => {
            const tieneEsteAnalisis = g.analisis.some((an) => an.id === idAnalisis);
            if (!tieneEsteAnalisis) return g;

            const esHumedadORec =
              "ley_humedad" in payload || "ley_recuperacion" in payload;

            return {
              ...g,
              analisis: g.analisis.map((an: AnalisisMineralResponse) => {
                if (esHumedadORec) {
                  return { ...an, ...payload };
                }
                return an.id === idAnalisis ? { ...an, ...payload } : an;
              }),
            };
          };

          return {
            ...lote,
            grupo_analisis: lote.grupo_analisis ? updateGrupo(lote.grupo_analisis) : null,
            grupos_analisis: lote.grupos_analisis ? lote.grupos_analisis.map(updateGrupo) : undefined,
          };
        })
      );

      try {
        const res = await CierreLeyesService.guardarValoresAnalisis(idAnalisis, payload);
        upsertLoteLocal(res?.lote);
        upsertMuestraLocal(res?.muestra);
        return true;
      } catch (err: unknown) {
        console.error(err);
        notifyError("Error al guardar valores de ley");
        setLotes(prevLotesSnapshot);
        setMuestras(prevMuestrasSnapshot);
        return false;
      } finally {
        setGuardandoValorPorAnalisis((prev) => ({ ...prev, [idAnalisis]: false }));
      }
    },
    [upsertLoteLocal, upsertMuestraLocal, notifyError]
  );

  const guardarLeyesCierreGrupo = useCallback(async (idGrupo: number, payload: GuardarLeyesCierreGrupoPayload): Promise<boolean> => {
    setGuardandoCierrePorGrupo((prev) => ({ ...prev, [idGrupo]: true }));

    try {
      const res = await CierreLeyesService.guardarLeyesCierreGrupo(idGrupo, payload);
      upsertLoteLocal(res?.lote);
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError("Error al guardar leyes de cierre");
      return false;
    } finally {
      setGuardandoCierrePorGrupo((prev) => ({ ...prev, [idGrupo]: false }));
    }
  }, [upsertLoteLocal, notifyError]);

  const subirDocumentos = useCallback(
    async (idAnalisis: number, archivos: File[]): Promise<IArchivoDoc[] | null> => {
      setSubiendoDocsPorAnalisis((prev) => ({ ...prev, [idAnalisis]: true }));
      try {
        const res = await CierreLeyesService.subirDocumentosAnalisis(idAnalisis, archivos);
        upsertLoteLocal(res?.lote);
        upsertMuestraLocal(res?.muestra);
        notifySuccess("Documento adjuntado correctamente");

        return res?.documentos ?? [];
      } catch (err: unknown) {
        console.error(err);
        notifyError("Error al subir documentos");
        return null;
      } finally {
        setSubiendoDocsPorAnalisis((prev) => ({ ...prev, [idAnalisis]: false }));
      }
    },
    [upsertLoteLocal, upsertMuestraLocal, notifySuccess, notifyError]
  );

  const eliminarAnalisis = useCallback(async (idAnalisis: number): Promise<boolean> => {
    setEliminandoAnalisis((prev) => ({ ...prev, [idAnalisis]: true }));
    try {
      const res = await CierreLeyesService.eliminarAnalisis(idAnalisis);
      upsertLoteLocal(res?.lote);
      upsertMuestraLocal(res?.muestra);
      notifySuccess("Análisis eliminado");
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError("Error al eliminar análisis");
      return false;
    } finally {
      setEliminandoAnalisis((prev) => ({ ...prev, [idAnalisis]: false }));
    }
  }, [upsertLoteLocal, upsertMuestraLocal, notifySuccess, notifyError]);

  const eliminarMuestraExterna = useCallback(async (idMuestraExterna: number): Promise<boolean> => {
    setEliminandoMuestraExterna((prev) => ({ ...prev, [idMuestraExterna]: true }));
    try {
      const res = await CierreLeyesService.eliminarMuestraExterna(idMuestraExterna);
      setMuestras((prev) =>
        prev.filter((m) => m.id !== idMuestraExterna && m.id_muestra_externa !== idMuestraExterna),
      );
      (res?.lotes ?? []).forEach((lote) => upsertLoteLocal(lote));
      notifySuccess("Muestra externa eliminada");
      return true;
    } catch (err: unknown) {
      console.error(err);
      const axiosLike = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      notifyError(
        axiosLike?.response?.data?.message ||
          (err instanceof Error ? err.message : "Error al eliminar la muestra externa"),
      );
      return false;
    } finally {
      setEliminandoMuestraExterna((prev) => ({ ...prev, [idMuestraExterna]: false }));
    }
  }, [upsertLoteLocal, notifySuccess, notifyError]);

  const confirmarLote = useCallback(async (idLote: number, conValorComercial: boolean): Promise<boolean> => {
    setConfirmandoLote((prev) => ({ ...prev, [idLote]: true }));
    try {
      const res = await CierreLeyesService.confirmarLote(idLote, conValorComercial);
      upsertLoteLocal(res?.lote);
      notifySuccess("Lote cerrado correctamente");
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError("Error al cerrar lote");
      return false;
    } finally {
      setConfirmandoLote((prev) => ({ ...prev, [idLote]: false }));
    }
  }, [upsertLoteLocal, notifySuccess, notifyError]);

  const actualizarFechaMuestreo = useCallback(async (idLote: number, fechaMuestreo: string | null): Promise<boolean> => {
    setActualizandoFechaMuestreo((prev) => ({ ...prev, [idLote]: true }));
    try {
      const res = await CierreLeyesService.actualizarFechaMuestreo(idLote, fechaMuestreo);
      setLotes((prev) =>
        prev.map((lote) =>
          lote.id === idLote
            ? { ...lote, fecha_muestreo: res?.fecha_muestreo ?? fechaMuestreo }
            : lote
        )
      );
      setLotesSugeridos((prev) =>
        prev.map((lote) =>
          lote.id === idLote
            ? { ...lote, fecha_muestreo: res?.fecha_muestreo ?? fechaMuestreo }
            : lote
        )
      );
      notifySuccess("Fecha de muestreo actualizada correctamente");
      return true;
    } catch (err: unknown) {
      console.error(err);
      const axiosLike = err as { response?: { data?: { message?: string } } };
      notifyError(
        axiosLike?.response?.data?.message ||
          (err instanceof Error ? err.message : "Error al actualizar la fecha de muestreo")
      );
      return false;
    } finally {
      setActualizandoFechaMuestreo((prev) => ({ ...prev, [idLote]: false }));
    }
  }, [notifySuccess, notifyError]);

  const iniciarMuestraExterna = useCallback(async (payload: IniciarMuestraPayload): Promise<boolean> => {
    setIniciandoMuestra(true);
    try {
      const res = await CierreLeyesService.iniciarMuestraExterna(payload);
      upsertMuestraLocal(res?.muestra);
      notifySuccess("Muestra externa creada");
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError("Error al crear muestra externa");
      return false;
    } finally {
      setIniciandoMuestra(false);
    }
  }, [upsertMuestraLocal, notifySuccess, notifyError]);

  const asociarMuestraAGrupo = useCallback(async (idMuestraExterna: number, idGrupo: number): Promise<boolean> => {
    setAsociandoMuestra((prev) => ({ ...prev, [idMuestraExterna]: true }));
    try {
      const res = await CierreLeyesService.asociarMuestraAGrupo(idMuestraExterna, idGrupo);
      upsertLoteLocal(res?.lote);
      const idsAsociados = new Set(res?.ids_muestras_asociadas ?? [idMuestraExterna]);
      setMuestras((prev) =>
        prev.filter((m) => !idsAsociados.has(m.id) && !idsAsociados.has(m.id_muestra_externa)),
      );
      notifySuccess("Muestra asociada al grupo correctamente");
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError(
        err instanceof Error && err.message
          ? err.message
          : "Error al asociar muestra",
      );
      return false;
    } finally {
      setAsociandoMuestra((prev) => ({ ...prev, [idMuestraExterna]: false }));
    }
  }, [upsertLoteLocal, notifySuccess, notifyError]);

  const asociarMuestrasMultiplesAGrupo = useCallback(async (idsMuestraExterna: number[], idGrupo: number) => {
    try {
      idsMuestraExterna.forEach((id) => setAsociandoMuestra((prev) => ({ ...prev, [id]: true })));
      const res = await CierreLeyesService.asociarMuestrasMultiplesAGrupo(idsMuestraExterna, idGrupo);
      upsertLoteLocal(res?.lote);
      const idsAsociados = new Set(res?.ids_muestras_asociadas ?? idsMuestraExterna);
      setMuestras((prev) =>
        prev.filter((m) => !idsAsociados.has(m.id) && !idsAsociados.has(m.id_muestra_externa)),
      );
      notifySuccess(`${idsMuestraExterna.length} muestras asociadas al grupo correctamente`);
      return true;
    } catch (err: unknown) {
      console.error(err);
      notifyError(
        err instanceof Error && err.message
          ? err.message
          : "Error al asociar muestras",
      );
      return false;
    } finally {
      idsMuestraExterna.forEach((id) => setAsociandoMuestra((prev) => ({ ...prev, [id]: false })));
    }
  }, [upsertLoteLocal, notifySuccess, notifyError]);

  const cargarMuestrasAsociadas = useCallback(async (idGrupo: number): Promise<MuestraAsociadaResponse[]> => {
    try {
      const data = await CierreLeyesService.getMuestrasAsociadasPorGrupo(idGrupo);
      setMuestrasAsociadasPorGrupo((prev) => ({ ...prev, [idGrupo]: data }));
      return data;
    } catch (err: unknown) {
      console.error(err);
      return [];
    }
  }, []);

  return {
    lotes,
    lotesSugeridos,
    laboratorios,
    muestras,
    proveedores,
    loading,
    loadingSugeridos,
    loadingLaboratorios,
    loadingMuestras,
    loadingProveedores,
    creandoGrupo,
    iniciandoMuestra,
    agregandoAnalisis,
    eliminandoAnalisis,
    eliminandoMuestraExterna,
    eliminarMuestraExterna,
    guardandoValorPorAnalisis,
    guardandoCierrePorGrupo,
    confirmandoLote,
    actualizandoFechaMuestreo,
    asociandoMuestra,
    subiendoDocsPorAnalisis,
    muestrasAsociadasPorGrupo,
    cargarLotes,
    cargarLotesSugeridos,
    cargarLaboratorios,
    cargarMuestras,
    cargarProveedores,
    crearGrupo,
    agregarAnalisisGrupo,
    agregarAnalisisMuestraExterna,
    guardarValoresAnalisis,
    guardarLeyesCierreGrupo,
    subirDocumentos,
    eliminarAnalisis,
    confirmarLote,
    actualizarFechaMuestreo,
    iniciarMuestraExterna,
    asociarMuestraAGrupo,
    asociarMuestrasMultiplesAGrupo,
    cargarMuestrasAsociadas,
  };
};
