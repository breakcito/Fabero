import React, { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import {
  IconPlus,
  IconTrashX,
  IconEye,
  IconLock,
  IconCheck,
  IconLink,
  IconHistory,
  IconCalendarTime,
} from "@tabler/icons-react";
import {
  Badge,
  Tooltip,
  ActionIcon,
  Loader,
  Button,
  TextInput,
  Group,
  Text,
} from "@mantine/core";
import { TipoOrigen } from "../../../../shared/enums/_generic/tipo-origen";
import type {
  LoteCierreResponse,
  GrupoAnalisisLoteResponse,
  MuestraAsociadaResponse,
  AnalisisMineralResponse,
  IArchivoDoc,
} from "../../service/cierre-leyes.responses";
import type {
  GuardarValoresAnalisisPayload,
  GuardarLeyesCierreGrupoPayload,
} from "../../service/cierre-leyes.service";
import type { RES_CambiosLog } from "../../../../service/responses/_generic/cambios-log";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CambiosLogViewer } from "../../../../presentation/utils/cambios-log-viewer";
import { CellInput } from "./cell-input";
import { BotonEvidenciaAnalisis } from "./boton-evidencia-analisis";
import { ModalDocumentosAnalisis } from "./modal-documentos-analisis";
import { ModalDetalleAnalisis } from "./modal-detalle-analisis";
import { useNotify } from "../../../../hooks/useNotify";

interface TablaCierreLeyesProps {
  lotes: LoteCierreResponse[];
  onGuardarValoresAnalisis: (
    idAnalisis: number,
    payload: GuardarValoresAnalisisPayload,
  ) => Promise<boolean>;
  onGuardarLeyesCierreGrupo: (
    idGrupo: number,
    payload: GuardarLeyesCierreGrupoPayload,
  ) => Promise<boolean>;
  onEliminarAnalisis: (idAnalisis: number) => Promise<boolean>;
  eliminandoAnalisis?: Record<number, boolean>;
  onAbrirModalCrearGrupo: (idLote: number) => void;
  onAbrirModalAgregarAnalisis: (
    idGrupo: number,
    nombreGrupo: string,
    reglas: {
      leyHumedadHeredada: number;
      leyRecuperacionHeredada: number;
      leyHumedadEditable: boolean;
      leyRecuperacionEditable: boolean;
      bloqueadoOro: boolean;
      bloqueadoPlata: boolean;
    },
  ) => void;
  onSubirDocumentos: (
    idAnalisis: number,
    archivos: File[],
  ) => Promise<IArchivoDoc[] | boolean | null>;
  muestrasAsociadasPorGrupo?: Record<number, MuestraAsociadaResponse[]>;
  onCargarMuestrasAsociadas?: (
    idGrupo: number,
  ) => Promise<MuestraAsociadaResponse[]>;
  onConfirmarLote?: (
    idLote: number,
    conValorComercial: boolean,
  ) => Promise<boolean>;
  confirmandoLote?: Record<number, boolean>;
  onActualizarFechaMuestreo?: (
    idLote: number,
    fechaMuestreo: string | null,
  ) => Promise<boolean>;
  actualizandoFechaMuestreo?: Record<number, boolean>;
  onAsociarMuestrasMultiples?: (
    idsMuestraExterna: number[],
    idGrupo: number,
  ) => Promise<boolean>;
  onAsociarAGrupo?: (
    idMuestraExterna: number,
    idGrupo: number,
  ) => Promise<boolean>;
  /** Grupos marcados para imprimir juntos (deben ser del mismo proveedor). */
  gruposSeleccionados?: number[];
  onToggleSeleccionGrupo?: (idGrupo: number) => void;
  /** Proveedor de la muestra externa actualmente en arrastre. */
  muestraArrastrada?: {
    idProveedor: number | null;
    proveedorNombre: string | null;
  } | null;
  onFinalizarArrastreMuestra?: () => void;
}

type CampoLeyGrupo = "ley_humedad" | "ley_recuperacion";
type CampoCierreGrupo = "ley_humedad_cierre" | "ley_recuperacion_cierre";

/**
 * Ley vigente de humedad/recuperación de un grupo.
 *
 * Si el grupo ya tiene leyes registradas (cierre vigente) mandan esas y el
 * campo queda impuesto: no se modifican desde el análisis. Si el grupo todavía
 * no tiene leyes, se heredan las de la muestra asociada (o del propio ensayo).
 */
const obtenerLeyVigenteGrupo = (
  ga: GrupoAnalisisLoteResponse,
  campo: CampoLeyGrupo,
  campoCierre: CampoCierreGrupo,
): { valor: number; editable: boolean } => {
  const cierre = ga[campoCierre] ?? 0;
  if (cierre > 0) {
    return { valor: cierre, editable: false };
  }

  const analisis = ga.analisis ?? [];
  const conLey = analisis.filter((a) => (a[campo] ?? 0) > 0);
  const propia = conLey.find((a) => !a.id_muestra_externa);
  const deMuestra = conLey.find((a) => Boolean(a.id_muestra_externa));

  const origen = propia ?? deMuestra;

  return { valor: origen ? (origen[campo] ?? 0) : 0, editable: true };
};

interface BotonValorComercialProps {
  lote: LoteCierreResponse;
  disabled?: boolean;
  onClick: () => void;
}

const BotonValorComercial = ({
  lote,
  disabled,
  onClick,
}: BotonValorComercialProps) => {
  const sinDefinir =
    lote.con_valor_comercial === null || lote.con_valor_comercial === undefined;

  return (
    <Tooltip
      label="Clic para definir si este lote es Con o Sin Valor Comercial"
      withArrow
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
          sinDefinir
            ? "bg-zinc-800/80 border-amber-500/40 text-zinc-200 hover:bg-zinc-700/80 hover:text-white"
            : lote.con_valor_comercial === false
              ? "bg-rose-950/60 border-rose-600/70 text-rose-300 hover:bg-rose-900/60"
              : "bg-emerald-950/60 border-emerald-600/70 text-emerald-300 hover:bg-emerald-900/60"
        }`}
      >
        {sinDefinir ? (
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-85" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
          </span>
        ) : (
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              lote.con_valor_comercial === false
                ? "bg-rose-400"
                : "bg-emerald-400"
            }`}
          />
        )}
        <span>
          {sinDefinir
            ? "Definir Valor Comercial"
            : lote.con_valor_comercial === false
              ? "Sin Valor Comercial"
              : "Con Valor Comercial"}
        </span>
      </button>
    </Tooltip>
  );
};

const CIERRE_DEBOUNCE_MS = 700;
const CIERRE_SAVED_ICON_MS = 1600;

interface CierreInputProps {
  value: number;
  promedio: number;
  disabled?: boolean;
  onSave: (val: number) => Promise<boolean> | boolean | void;
  tooltipLabel: string;
}

const CierreInput = ({
  value,
  promedio,
  disabled,
  onSave,
  tooltipLabel,
}: CierreInputProps) => {
  const [prevValue, setPrevValue] = useState(value);
  const [val, setVal] = useState<string>(value > 0 ? value.toString() : "");
  const [isFocused, setIsFocused] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle",
  );

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSeqRef = useRef(0);
  const lastCommittedRef = useRef<number>(value);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  if (value !== prevValue) {
    setPrevValue(value);
    if (!isFocused) {
      setVal(value > 0 ? value.toString() : "");
    }
  }

  const isInputDisabled = Boolean(disabled || promedio <= 0);

  const resolvedTooltipLabel = disabled
    ? tooltipLabel
    : promedio <= 0
      ? "Confirma al menos un ensayo con valor mayor a cero para habilitar la ley de cierre"
      : tooltipLabel;

  const executeSave = async (numeric: number) => {
    lastCommittedRef.current = numeric;
    const seq = ++saveSeqRef.current;

    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }

    setSaveStatus("saving");
    const res = await onSave(numeric);

    if (seq !== saveSeqRef.current) return;

    if (res !== false) {
      setSaveStatus("saved");
      savedTimerRef.current = setTimeout(() => {
        setSaveStatus("idle");
        savedTimerRef.current = null;
      }, CIERRE_SAVED_ICON_MS);
    } else {
      setSaveStatus("idle");
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    lastCommittedRef.current = value;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setVal(nextVal);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (isInputDisabled) return;

    const numeric = parseFloat(nextVal);
    if (isNaN(numeric) || numeric < 0) return;
    if (numeric === lastCommittedRef.current) return;

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      void executeSave(numeric);
    }, CIERRE_DEBOUNCE_MS);
  };

  const handleBlur = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setIsFocused(false);

    if (isInputDisabled) return;
    const numeric = parseFloat(val) || 0;
    if (numeric !== lastCommittedRef.current) {
      void executeSave(numeric);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  const handleApplyPromedio = () => {
    if (isInputDisabled || promedio <= 0) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const rounded = Number(promedio.toFixed(3));
    setVal(rounded.toString());
    void executeSave(rounded);
  };

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <div className="flex items-center gap-1">
        <Tooltip
          label={
            promedio > 0
              ? "Promedio de análisis confirmados (clic para aplicar a la ley de cierre)"
              : "Promedio de análisis confirmados (marca el check en los ensayos para promediar)"
          }
          withArrow
        >
          <button
            type="button"
            disabled={disabled || promedio <= 0}
            onClick={handleApplyPromedio}
            className={`font-mono font-bold text-xs transition-all ${
              promedio > 0
                ? "text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
                : "text-indigo-400/60 cursor-default"
            }`}
          >
            {promedio > 0 ? promedio.toFixed(3) : "0.000"}
          </button>
        </Tooltip>
        {disabled && (
          <Tooltip label="Bloqueado por propuesta de valorización" withArrow>
            <IconLock size={12} className="text-amber-400" />
          </Tooltip>
        )}
      </div>

      <div className="relative inline-flex items-center">
        <Tooltip label={resolvedTooltipLabel} withArrow>
          <input
            type="number"
            step="any"
            disabled={isInputDisabled}
            value={val}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            placeholder="0.000"
            className={`w-15 h-6 text-center text-xs font-mono font-bold border rounded-lg focus:outline-none transition-all placeholder:text-zinc-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
              isInputDisabled
                ? "text-zinc-500 bg-zinc-900/60 border-zinc-800 cursor-not-allowed opacity-60"
                : "text-amber-300 bg-zinc-950 border-amber-500/50 focus:border-amber-400"
            }`}
          />
        </Tooltip>
        <span className="absolute -right-5 top-1/2 -translate-y-1/2 flex items-center justify-center w-4 h-4 pointer-events-none">
          {saveStatus === "saving" ? (
            <Loader size={16} color="indigo" />
          ) : saveStatus === "saved" ? (
            <IconCheck
              size={16}
              stroke={2.8}
              className="text-emerald-400 animate-saved-check"
            />
          ) : null}
        </span>
      </div>
    </div>
  );
};

export const TablaCierreLeyes = ({
  lotes,
  onGuardarValoresAnalisis,
  onGuardarLeyesCierreGrupo,
  onEliminarAnalisis,
  eliminandoAnalisis,
  onAbrirModalCrearGrupo,
  onAbrirModalAgregarAnalisis,
  onSubirDocumentos,
  muestrasAsociadasPorGrupo,
  onCargarMuestrasAsociadas,
  onConfirmarLote,
  confirmandoLote,
  onActualizarFechaMuestreo,
  actualizandoFechaMuestreo,
  onAsociarMuestrasMultiples,
  onAsociarAGrupo,
  gruposSeleccionados = [],
  onToggleSeleccionGrupo,
  muestraArrastrada = null,
  onFinalizarArrastreMuestra,
}: TablaCierreLeyesProps) => {
  const { notifyWarning } = useNotify();
  const [dragOverGrupoId, setDragOverGrupoId] = useState<number | null>(null);
  const [hoveredLoteId, setHoveredLoteId] = useState<number | null>(null);

  const [modalLogOpened, setModalLogOpened] = useState(false);
  const [selectedLogInfo, setSelectedLogInfo] = useState<{
    titulo: string;
    cambios: RES_CambiosLog[] | null | undefined;
  } | null>(null);

  const [modalDocsAnalisisId, setModalDocsAnalisisId] = useState<number | null>(
    null,
  );
  const [docsModalAnalisis, setDocsModalAnalisis] = useState<IArchivoDoc[]>([]);

  const [detalleAnalisisModal, setDetalleAnalisisModal] = useState<{
    analisis: AnalisisMineralResponse;
    loteCorrelativo?: string | null;
    loteProveedor?: string | null;
    grupoNombre?: string | null;
  } | null>(null);

  const [modalMuestrasInfo, setModalMuestrasInfo] = useState<{
    id: number;
    nombre: string;
  } | null>(null);
  const [cargandoMuestrasGrupo, setCargandoMuestrasGrupo] = useState(false);

  const [modalConfirmarLote, setModalConfirmarLote] =
    useState<LoteCierreResponse | null>(null);
  const [valorComercialElegido, setValorComercialElegido] =
    useState<boolean>(true);
  const [guardandoValor, setGuardandoValor] = useState<boolean>(false);

  const [modalFechaMuestreoLote, setModalFechaMuestreoLote] =
    useState<LoteCierreResponse | null>(null);
  const [fechaMuestreoDraft, setFechaMuestreoDraft] = useState<string>("");

  const handleAbrirFechaMuestreo = (lote: LoteCierreResponse) => {
    setModalFechaMuestreoLote(lote);
    setFechaMuestreoDraft(
      lote.fecha_muestreo ? lote.fecha_muestreo.slice(0, 10) : "",
    );
  };

  const handleGuardarFechaMuestreo = async () => {
    if (!modalFechaMuestreoLote || !onActualizarFechaMuestreo) return;
    const fechaEnviar =
      fechaMuestreoDraft.trim() !== "" ? fechaMuestreoDraft.trim() : null;
    const ok = await onActualizarFechaMuestreo(
      modalFechaMuestreoLote.id,
      fechaEnviar,
    );
    if (ok) {
      setModalFechaMuestreoLote(null);
    }
  };

  const [confirmDropData, setConfirmDropData] = useState<{
    gaId: number;
    grupoNombre: string;
    loteId: number;
    loteCorrelativo: string;
    loteProveedor?: string;
    muestras: { id: number; codigo: string; proveedor?: string }[];
  } | null>(null);
  const [asociandoDrop, setAsociandoDrop] = useState<boolean>(false);

  const handleAbrirConfirmarValor = (lote: LoteCierreResponse) => {
    setModalConfirmarLote(lote);
    setValorComercialElegido(lote.con_valor_comercial === false ? false : true);
    setGuardandoValor(false);
  };

  const handleDropOnGrupo = (
    e: React.DragEvent,
    gaId: number,
    gaNombre: string,
    lote: LoteCierreResponse,
  ) => {
    e.preventDefault();
    setDragOverGrupoId(null);
    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      const ids: number[] = data.ids;
      if (!ids || ids.length === 0) return;

      const muestras =
        data.muestras && data.muestras.length > 0
          ? data.muestras
          : ids.map((id: number) => ({
              id,
              codigo: `Muestra #${id}`,
              proveedor: data.proveedorNombre,
            }));

      // Regla de negocio: la muestra y el grupo destino deben ser del MISMO
      // proveedor. No se permite soltar si no coincide o si alguno no tiene proveedor.
      const proveedorMuestra = data.idProveedor ?? null;
      const proveedorGrupo = lote.id_proveedor_minero ?? null;
      if (
        proveedorMuestra === null ||
        proveedorGrupo === null ||
        Number(proveedorMuestra) !== Number(proveedorGrupo)
      ) {
        notifyWarning(
          `No se puede asociar: la muestra es del proveedor "${
            data.proveedorNombre || "Sin Proveedor"
          }" y el grupo "${gaNombre}" pertenece al proveedor "${
            lote.proveedor_razon_social || "Sin Proveedor"
          }". Solo se pueden asociar muestras y grupos del mismo proveedor.`,
        );
        return;
      }

      setConfirmDropData({
        gaId,
        grupoNombre: gaNombre,
        loteId: lote.id,
        loteCorrelativo: lote.correlativo,
        loteProveedor: lote.proveedor_razon_social || undefined,
        muestras,
      });
    } catch (err) {
      console.error("Error al procesar arrastre de muestra:", err);
    }
  };

  const handleEjecutarAsociacionDrop = async () => {
    if (!confirmDropData || asociandoDrop) return;
    setAsociandoDrop(true);
    try {
      const ids = confirmDropData.muestras.map((m) => m.id);
      if (onAsociarMuestrasMultiples) {
        await onAsociarMuestrasMultiples(ids, confirmDropData.gaId);
      } else if (onAsociarAGrupo && ids.length === 1) {
        await onAsociarAGrupo(ids[0], confirmDropData.gaId);
      }
      setConfirmDropData(null);
    } finally {
      setAsociandoDrop(false);
    }
  };

  const handleOpenLogModal = (
    titulo: string,
    cambios?: RES_CambiosLog[] | null,
  ) => {
    setSelectedLogInfo({ titulo, cambios });
    setModalLogOpened(true);
  };

  const handleAbrirDocs = (idAnalisis: number, docs: IArchivoDoc[]) => {
    setModalDocsAnalisisId(idAnalisis);
    setDocsModalAnalisis(docs);
  };

  const handleAbrirMuestras = async (idGrupo: number, nombreGrupo?: string) => {
    setModalMuestrasInfo({
      id: idGrupo,
      nombre: nombreGrupo || `Grupo ${idGrupo}`,
    });
    if (onCargarMuestrasAsociadas) {
      setCargandoMuestrasGrupo(true);
      try {
        await onCargarMuestrasAsociadas(idGrupo);
      } finally {
        setCargandoMuestrasGrupo(false);
      }
    }
  };

  return (
    <>
      <div className="w-full overflow-x-auto border border-zinc-800 rounded-2xl bg-zinc-900/20 backdrop-blur-md shadow-2xl">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            {/* Cabecera Principal */}
            <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              <th
                rowSpan={2}
                className="p-2.5 border-r border-zinc-800 text-center align-middle w-[12%] min-w-52"
              >
                Lote
              </th>

              <th
                rowSpan={2}
                className="p-2.5 border-r border-zinc-800 text-center align-middle w-[8%] min-w-34"
              >
                Grupo
              </th>

              {/* CERTIFICADO Y MUESTRAS (movida justo después de Grupo) */}
              <th
                rowSpan={2}
                className="p-2 border-r border-zinc-800 text-center align-middle w-[6%] min-w-22"
              >
                Certificado
              </th>

              {/* LEYES (cubriendo Origen, Au, Prom, Ag, Prom, Humedad, Recuperación -> 7 columnas) */}
              <th colSpan={7} className="p-2 text-center bg-zinc-900/40">
                Leyes
              </th>
            </tr>

            {/* Sub-Cabecera */}
            <tr className="bg-zinc-900/90 border-b border-zinc-800 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              <th className="p-1.5 border-r border-zinc-800 text-center w-[8%] min-w-33">
                Origen
              </th>
              <th className="p-1.5 border-r border-zinc-800 text-center w-[10%] min-w-24">
                NWAU Oro (oz/tc)
              </th>
              <th className="p-1.5 border-r border-zinc-800 text-center w-[8%] min-w-19 text-indigo-300">
                Promedio (oz/tc)
              </th>
              <th className="p-1.5 border-r border-zinc-800 text-center w-[10%] min-w-24">
                NWAG Plata (oz/tc)
              </th>
              <th className="p-1.5 border-r border-zinc-800 text-center w-[8%] min-w-19 text-indigo-300">
                Promedio (oz/tc)
              </th>
              <th className="p-1.5 border-r border-zinc-800 text-center w-[5%] min-w-18">
                Humedad (%)
              </th>
              <th className="p-1.5 text-center w-[6%] min-w-21">
                Recuperación (%)
              </th>
            </tr>
          </thead>
          <tbody
            className="divide-y divide-zinc-800 text-xs"
            onMouseLeave={() => setHoveredLoteId(null)}
          >
            {lotes.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="p-12 text-center text-zinc-500 text-sm"
                >
                  No hay lotes con grupos de análisis registrados en el rango de
                  fechas seleccionado.
                </td>
              </tr>
            ) : (
              lotes.map((lote) => {
                const arrastrandoMuestra = Boolean(muestraArrastrada);
                const loteCompatibleConArrastre =
                  arrastrandoMuestra &&
                  muestraArrastrada?.idProveedor !== null &&
                  muestraArrastrada?.idProveedor !== undefined &&
                  lote.id_proveedor_minero !== null &&
                  lote.id_proveedor_minero !== undefined &&
                  Number(lote.id_proveedor_minero) ===
                    Number(muestraArrastrada.idProveedor);

                const isLoteHovered = hoveredLoteId === lote.id;
                const isOtroLoteHovered =
                  hoveredLoteId !== null && !isLoteHovered;
                const rowHoverClass = arrastrandoMuestra
                  ? loteCompatibleConArrastre
                    ? "opacity-100 transition-all duration-150"
                    : "opacity-30 transition-all duration-150"
                  : isLoteHovered
                    ? "bg-zinc-800/55 opacity-100 transition-all duration-150"
                    : isOtroLoteHovered
                      ? "opacity-35 transition-all duration-150"
                      : "hover:bg-zinc-800/20 transition-all duration-150";

                const grupos =
                  lote.grupos_analisis && lote.grupos_analisis.length > 0
                    ? lote.grupos_analisis
                    : lote.grupo_analisis
                      ? [lote.grupo_analisis]
                      : [];

                const buildLoteTd = (rowSpan?: number) => (
                  <td
                    rowSpan={rowSpan}
                    className={`p-2.5 border-r border-zinc-800 text-center align-middle transition-colors duration-150 ${
                      isLoteHovered ? "bg-zinc-800/75" : "bg-zinc-950/40"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1.5 py-4">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-950/80 border border-indigo-700/60 text-indigo-200 shrink-0">
                          {lote.correlativo}
                        </span>
                        <Text size="xs">
                          {lote.proveedor_razon_social || "Sin Proveedor"}
                        </Text>
                      </div>

                      {onConfirmarLote && (
                        <BotonValorComercial
                          lote={lote}
                          disabled={confirmandoLote?.[lote.id]}
                          onClick={() => handleAbrirConfirmarValor(lote)}
                        />
                      )}

                      {onActualizarFechaMuestreo ? (
                        <Tooltip
                          label="Clic para editar la fecha de muestreo del lote"
                          withArrow
                        >
                          <button
                            type="button"
                            disabled={Boolean(
                              actualizandoFechaMuestreo?.[lote.id],
                            )}
                            onClick={() => handleAbrirFechaMuestreo(lote)}
                            className={`text-xs font-medium px-2 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50 ${
                              lote.fecha_muestreo
                                ? "bg-zinc-900/80 border-zinc-700 text-cyan-300 hover:border-cyan-500/70 hover:text-cyan-200"
                                : "bg-zinc-900/60 border-dashed border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                            }`}
                          >
                            <IconCalendarTime size={11} className="shrink-0" />
                            <span>
                              {lote.fecha_muestreo &&
                              dayjs(lote.fecha_muestreo).isValid()
                                ? `Muestreo: ${dayjs(lote.fecha_muestreo).format("DD/MM/YYYY")}`
                                : "Sin fecha muestreo"}
                            </span>
                          </button>
                        </Tooltip>
                      ) : (
                        lote.fecha_muestreo &&
                        dayjs(lote.fecha_muestreo).isValid() && (
                          <span className="text-xs text-zinc-400 flex items-center gap-1">
                            <IconCalendarTime size={11} />
                            Muestreo:{" "}
                            {dayjs(lote.fecha_muestreo).format("DD/MM/YYYY")}
                          </span>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => onAbrirModalCrearGrupo(lote.id)}
                        className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1 px-2.5 py-0.5 rounded-xl border border-indigo-600/50 bg-indigo-600/20 hover:bg-indigo-600/40 shadow-sm transition-all cursor-pointer"
                      >
                        <IconPlus size={11} /> Agregar Grupo
                      </button>
                    </div>
                  </td>
                );

                if (grupos.length === 0) {
                  return (
                    <tr
                      key={`lote-empty-${lote.id}`}
                      onMouseEnter={() => setHoveredLoteId(lote.id)}
                      className={rowHoverClass}
                    >
                      {buildLoteTd()}

                      <td className="p-1 border-r border-zinc-800 bg-zinc-950/40" />

                      <td className="p-4 border-r border-zinc-800 text-center text-zinc-500 text-xs">
                        <span className="text-xs text-zinc-500 italic">
                          Sin grupo
                        </span>
                      </td>

                      <td className="p-2 border-r border-zinc-800 text-center align-middle text-zinc-600">
                        -
                      </td>

                      <td
                        colSpan={7}
                        className="p-4 text-center text-zinc-500 text-xs"
                      >
                        Crea un grupo de análisis para ingresar leyes.
                      </td>
                    </tr>
                  );
                }

                const loteTotalRows = grupos.reduce(
                  (acc, g) =>
                    acc +
                    (g.analisis && g.analisis.length > 0
                      ? g.analisis.length
                      : 1),
                  0,
                );

                let isFirstRowOfLote = true;

                return (
                  <React.Fragment key={`lote-${lote.id}`}>
                    {grupos.map((ga) => {
                      const analisisList = ga.analisis ?? [];
                      const numAnalisis =
                        analisisList.length > 0 ? analisisList.length : 1;

                      const grupoSeleccionado = gruposSeleccionados.includes(
                        ga.id,
                      );

                      // Leyes vigentes del grupo: si ya tiene cierre registrado,
                      // mandan esas; si no, se heredan las de la muestra.
                      const leyHumedadGrupo = obtenerLeyVigenteGrupo(
                        ga,
                        "ley_humedad",
                        "ley_humedad_cierre",
                      );
                      const leyRecuperacionGrupo = obtenerLeyVigenteGrupo(
                        ga,
                        "ley_recuperacion",
                        "ley_recuperacion_cierre",
                      );

                      const plataConfirmadas = analisisList.filter(
                        (a) => a.ley_plata_confirmada && a.ley_plata > 0,
                      );
                      const promedioPlata =
                        plataConfirmadas.length > 0
                          ? plataConfirmadas.reduce(
                              (acc, a) => acc + a.ley_plata,
                              0,
                            ) / plataConfirmadas.length
                          : 0;

                      const oroConfirmadas = analisisList.filter(
                        (a) => a.ley_oro_confirmada && a.ley_oro > 0,
                      );
                      const promedioOro =
                        oroConfirmadas.length > 0
                          ? oroConfirmadas.reduce(
                              (acc, a) => acc + a.ley_oro,
                              0,
                            ) / oroConfirmadas.length
                          : 0;

                      // El certificado (evidencia) es obligatorio: sin al menos
                      // un archivo adjunto NO se puede escribir ninguna ley.
                      const grupoSinCertificado = !analisisList.some(
                        (a) => a.documentos && a.documentos.length > 0,
                      );

                      const renderLoteCell = isFirstRowOfLote
                        ? buildLoteTd(loteTotalRows)
                        : null;

                      const puedeSoltar =
                        !arrastrandoMuestra || loteCompatibleConArrastre;

                      const renderGrupoCell = (
                        <td
                          rowSpan={numAnalisis}
                          onDragOver={(e) => {
                            if (
                              arrastrandoMuestra &&
                              !loteCompatibleConArrastre
                            ) {
                              if (dragOverGrupoId === ga.id) {
                                setDragOverGrupoId(null);
                              }
                              return;
                            }
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (dragOverGrupoId !== ga.id)
                              setDragOverGrupoId(ga.id);
                          }}
                          onDragLeave={(e) => {
                            if (dragOverGrupoId === ga.id) {
                              if (
                                e.currentTarget.contains(
                                  e.relatedTarget as Node,
                                )
                              )
                                return;
                              setDragOverGrupoId(null);
                            }
                          }}
                          onDrop={(e) => {
                            if (
                              arrastrandoMuestra &&
                              !loteCompatibleConArrastre
                            ) {
                              setDragOverGrupoId(null);
                              onFinalizarArrastreMuestra?.();
                              return;
                            }
                            handleDropOnGrupo(e, ga.id, ga.nombre, lote);
                            onFinalizarArrastreMuestra?.();
                          }}
                          className={`p-2.5 border-r border-zinc-800 text-center align-middle transition-all ${
                            dragOverGrupoId === ga.id && puedeSoltar
                              ? "bg-indigo-950/80 ring-2 ring-indigo-500 ring-inset"
                              : loteCompatibleConArrastre
                                ? "bg-indigo-950/35 ring-1 ring-indigo-500/50 ring-inset"
                                : arrastrandoMuestra
                                  ? "bg-zinc-950/20 cursor-not-allowed"
                                  : isLoteHovered
                                    ? "bg-zinc-800/50"
                                    : "bg-zinc-950/20"
                          }`}
                        >
                          <div className="flex flex-col items-center gap-1">
                            {dragOverGrupoId === ga.id && puedeSoltar && (
                              <Badge
                                size="xs"
                                color="indigo"
                                variant="filled"
                                className="animate-pulse mb-1"
                              >
                                Soltar para asociar
                              </Badge>
                            )}
                            <div className="flex items-center gap-1.5">
                              <Tooltip
                                label={
                                  grupoSeleccionado
                                    ? "Quitar de la selección de impresión"
                                    : "Seleccionar grupo para imprimir junto a los demás"
                                }
                                withArrow
                              >
                                <input
                                  type="checkbox"
                                  checked={grupoSeleccionado}
                                  onChange={() =>
                                    onToggleSeleccionGrupo?.(ga.id)
                                  }
                                  disabled={!onToggleSeleccionGrupo}
                                  className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer h-3.5 w-3.5 shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
                                  title="Seleccionar grupo para imprimir junto"
                                />
                              </Tooltip>
                              <span className="font-bold text-zinc-200 text-xs">
                                {ga.nombre}
                              </span>
                              {(() => {
                                const totalMuestras =
                                  (ga.total_muestras_asociadas ?? 0) > 0
                                    ? ga.total_muestras_asociadas!
                                    : (muestrasAsociadasPorGrupo?.[ga.id]
                                        ?.length ?? 0);

                                return (
                                  <Tooltip
                                    label={
                                      totalMuestras > 0
                                        ? `Ver ${totalMuestras} muestra${totalMuestras > 1 ? "s" : ""} asociada${totalMuestras > 1 ? "s" : ""}`
                                        : "Ver muestras asociadas al grupo"
                                    }
                                    withArrow
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAbrirMuestras(ga.id, ga.nombre)
                                      }
                                      className="relative p-1 text-zinc-300 hover:text-cyan-300 transition-colors cursor-pointer rounded-lg hover:bg-zinc-800/60"
                                    >
                                      <IconEye size={16} />
                                      {totalMuestras > 0 && (
                                        <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-3.5 h-3.5 px-0.5 text-[11px] font-bold text-white bg-indigo-600 rounded-full border border-zinc-950 shadow-sm leading-none pointer-events-none">
                                          {totalMuestras}
                                        </span>
                                      )}
                                    </button>
                                  </Tooltip>
                                );
                              })()}
                            </div>
                            {ga.tiene_propuesta_oro && (
                              <Badge
                                size="xs"
                                color={
                                  ga.estado_valorizacion_oro === "Aprobado"
                                    ? "teal"
                                    : "yellow"
                                }
                                variant="light"
                                leftSection={<IconLock size={10} />}
                              >
                                {ga.estado_valorizacion_oro === "Aprobado"
                                  ? "Aprobado Au"
                                  : "Propuesta Au"}
                              </Badge>
                            )}
                            {ga.tiene_propuesta_plata && (
                              <Badge
                                size="xs"
                                color={
                                  ga.estado_valorizacion_plata === "Aprobado"
                                    ? "teal"
                                    : "gray"
                                }
                                variant="light"
                                leftSection={<IconLock size={10} />}
                              >
                                {ga.estado_valorizacion_plata === "Aprobado"
                                  ? "Aprobado Ag"
                                  : "Propuesta Ag"}
                              </Badge>
                            )}
                            {!ga.tiene_propuesta_oro &&
                            !ga.tiene_propuesta_plata ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onAbrirModalAgregarAnalisis(
                                    ga.id,
                                    ga.nombre,
                                    {
                                      leyHumedadHeredada: leyHumedadGrupo.valor,
                                      leyRecuperacionHeredada:
                                        leyRecuperacionGrupo.valor,
                                      leyHumedadEditable:
                                        leyHumedadGrupo.editable,
                                      leyRecuperacionEditable:
                                        leyRecuperacionGrupo.editable,
                                      bloqueadoOro: ga.tiene_propuesta_oro,
                                      bloqueadoPlata: ga.tiene_propuesta_plata,
                                    },
                                  )
                                }
                                className="mt-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 px-2 py-0.5 rounded-lg border border-cyan-800/60 bg-cyan-950/40 hover:bg-cyan-900/40 transition-all cursor-pointer"
                              >
                                <IconPlus size={11} /> Añadir Análisis
                              </button>
                            ) : (
                              <Tooltip
                                label={
                                  ga.estado_valorizacion_oro === "Aprobado" ||
                                  ga.estado_valorizacion_plata === "Aprobado"
                                    ? "Bloqueado: el grupo tiene valorizaciones aprobadas o en propuesta"
                                    : "Bloqueado: el grupo está en una propuesta de valorización"
                                }
                                withArrow
                              >
                                <span
                                  className={`mt-1 text-xs flex items-center gap-1 font-medium ${
                                    ga.estado_valorizacion_oro === "Aprobado" ||
                                    ga.estado_valorizacion_plata === "Aprobado"
                                      ? "text-teal-400/90"
                                      : "text-amber-500/80"
                                  }`}
                                >
                                  <IconLock size={11} /> Bloqueado
                                </span>
                              </Tooltip>
                            )}
                          </div>
                        </td>
                      );

                      if (analisisList.length === 0) {
                        const showLote = isFirstRowOfLote;
                        if (isFirstRowOfLote) isFirstRowOfLote = false;

                        return (
                          <tr
                            key={`grupo-empty-${ga.id}`}
                            onMouseEnter={() => setHoveredLoteId(lote.id)}
                            className={rowHoverClass}
                          >
                            {showLote && renderLoteCell}
                            {renderGrupoCell}
                            <td className="p-2 border-r border-zinc-800 text-center align-middle text-zinc-600">
                              -
                            </td>
                            <td
                              colSpan={7}
                              className="p-4 text-center text-zinc-500 text-xs"
                            >
                              No hay ensayos de análisis registrados para este
                              grupo.
                            </td>
                          </tr>
                        );
                      }

                      return analisisList.map((analisis, idx) => {
                        const showLote = isFirstRowOfLote;
                        if (isFirstRowOfLote) isFirstRowOfLote = false;

                        const esDeMuestraExterna = Boolean(
                          analisis.id_muestra_externa &&
                          analisis.id_muestra_externa > 0,
                        );

                        // Sin certificado (evidencia) de este análisis no se
                        // puede escribir ninguna de sus leyes.
                        const sinCertificado = !(
                          analisis.documentos && analisis.documentos.length > 0
                        );

                        return (
                          <tr
                            key={`analisis-${analisis.id}`}
                            onMouseEnter={() => setHoveredLoteId(lote.id)}
                            className={rowHoverClass}
                          >
                            {showLote && renderLoteCell}
                            {idx === 0 && renderGrupoCell}

                            {/* CERTIFICADO Y MUESTRAS (justo después de Grupo; gris sin archivos, verde con archivos) */}
                            <td className="p-1.5 border-r border-zinc-800 text-center align-middle">
                              <BotonEvidenciaAnalisis
                                cantidad={analisis.documentos?.length ?? 0}
                                onClick={() =>
                                  handleAbrirDocs(
                                    analisis.id,
                                    analisis.documentos,
                                  )
                                }
                              />
                            </td>

                            {/* ORIGEN Y ACCIONES */}
                            <td className="p-1.5 border-r border-zinc-800 text-center align-middle">
                              <div className="flex items-center justify-center gap-1.5">
                                <select
                                  value={
                                    analisis.tipo_origen ?? TipoOrigen.Interno
                                  }
                                  disabled={
                                    ga.tiene_propuesta_oro ||
                                    ga.tiene_propuesta_plata
                                  }
                                  onChange={(e) => {
                                    const nuevoTipo = e.target
                                      .value as TipoOrigen;
                                    onGuardarValoresAnalisis(analisis.id, {
                                      tipo_origen: nuevoTipo,
                                    });
                                  }}
                                  className={`text-xs font-semibold px-1 py-0.5 rounded border focus:outline-none transition-all cursor-pointer ${
                                    analisis.tipo_origen === TipoOrigen.Externo
                                      ? "bg-amber-950/60 border-amber-600/60 text-amber-300"
                                      : "bg-indigo-950/60 border-indigo-600/60 text-indigo-300"
                                  }`}
                                  title="Cambiar Tipo de Origen"
                                >
                                  <option
                                    value={TipoOrigen.Interno}
                                    className="bg-zinc-900 text-zinc-200"
                                  >
                                    Interno
                                  </option>
                                  <option
                                    value={TipoOrigen.Externo}
                                    className="bg-zinc-900 text-zinc-200"
                                  >
                                    Externo
                                  </option>
                                </select>

                                {/* Botón Ojo: Ver información adicional del análisis */}
                                <Tooltip
                                  label={
                                    esDeMuestraExterna
                                      ? "Ver información del análisis (proviene de muestra externa)"
                                      : "Ver información del análisis"
                                  }
                                  withArrow
                                >
                                  <ActionIcon
                                    size="xs"
                                    variant="subtle"
                                    color={esDeMuestraExterna ? "cyan" : "gray"}
                                    onClick={() =>
                                      setDetalleAnalisisModal({
                                        analisis,
                                        loteCorrelativo: lote.correlativo,
                                        loteProveedor:
                                          lote.proveedor_razon_social,
                                        grupoNombre: ga.nombre,
                                      })
                                    }
                                  >
                                    <IconEye size={16} />
                                  </ActionIcon>
                                </Tooltip>

                                <Tooltip
                                  disabled={
                                    !ga.tiene_propuesta_oro &&
                                    !ga.tiene_propuesta_plata
                                  }
                                  label="No se puede eliminar: el grupo está en una propuesta de valorización"
                                  withArrow
                                >
                                  <span>
                                    <ActionIcon
                                      size="xs"
                                      variant="subtle"
                                      color={
                                        !ga.tiene_propuesta_oro &&
                                        !ga.tiene_propuesta_plata
                                          ? "red"
                                          : "gray.7"
                                      }
                                      loading={Boolean(
                                        eliminandoAnalisis?.[analisis.id],
                                      )}
                                      disabled={
                                        ga.tiene_propuesta_oro ||
                                        ga.tiene_propuesta_plata ||
                                        Boolean(
                                          eliminandoAnalisis?.[analisis.id],
                                        )
                                      }
                                      onClick={() =>
                                        onEliminarAnalisis(analisis.id)
                                      }
                                      title="Eliminar fila de análisis"
                                    >
                                      <IconTrashX size={16} />
                                    </ActionIcon>
                                  </span>
                                </Tooltip>

                                {(() => {
                                  const anLogs = analisis.log_cambios || [];
                                  const gLogs = ga.log_cambios || [];
                                  let logsFila: RES_CambiosLog[] = anLogs;
                                  if (gLogs.length > 0) {
                                    if (anLogs.length === 0) {
                                      logsFila = gLogs;
                                    } else {
                                      logsFila = [...anLogs];
                                      for (const gLog of gLogs) {
                                        const gStamp = String(
                                          gLog.update_at ||
                                            (
                                              gLog as unknown as Record<
                                                string,
                                                unknown
                                              >
                                            ).fecha_hora ||
                                            "",
                                        );
                                        const yaExiste = logsFila.some(
                                          (aLog) => {
                                            const aStamp = String(
                                              aLog.update_at ||
                                                (
                                                  aLog as unknown as Record<
                                                    string,
                                                    unknown
                                                  >
                                                ).fecha_hora ||
                                                "",
                                            );
                                            if (
                                              aStamp &&
                                              gStamp &&
                                              aStamp === gStamp
                                            ) {
                                              const camposA = (
                                                aLog.cambios || []
                                              ).map((c) =>
                                                c.campo_bd?.replace(
                                                  "_cierre",
                                                  "",
                                                ),
                                              );
                                              const camposG = (
                                                gLog.cambios || []
                                              ).map((c) =>
                                                c.campo_bd?.replace(
                                                  "_cierre",
                                                  "",
                                                ),
                                              );
                                              return camposG.some(
                                                (cg) =>
                                                  cg && camposA.includes(cg),
                                              );
                                            }
                                            return false;
                                          },
                                        );
                                        if (!yaExiste) {
                                          logsFila.push(gLog);
                                        }
                                      }
                                    }
                                  }

                                  if (logsFila.length === 0) return null;

                                  return (
                                    <Tooltip
                                      label="Ver historial de cambios del análisis y leyes"
                                      withArrow
                                    >
                                      <ActionIcon
                                        size="xs"
                                        variant="subtle"
                                        color="yellow"
                                        onClick={() =>
                                          handleOpenLogModal(
                                            `Historial de Cambios — Ensayo #${analisis.numero_ensayo}`,
                                            logsFila,
                                          )
                                        }
                                        title="Historial de cambios"
                                      >
                                        <IconHistory size={16} />
                                      </ActionIcon>
                                    </Tooltip>
                                  );
                                })()}
                              </div>
                            </td>

                            {/* NWAU (ORO) */}
                            <td className="p-1 border-r border-zinc-800 text-center align-middle">
                              <Tooltip
                                disabled={
                                  !ga.tiene_propuesta_oro && !sinCertificado
                                }
                                label={
                                  ga.estado_valorizacion_oro === "Aprobado"
                                    ? "Bloqueado por valorización aprobada (Oro)"
                                    : ga.tiene_propuesta_oro
                                      ? "Bloqueado por propuesta de valorización (Oro)"
                                      : "Adjunta el certificado (evidencia) para poder escribir la ley"
                                }
                                withArrow
                              >
                                <div>
                                  <CellInput
                                    initialValue={analisis.ley_oro}
                                    initialChecked={analisis.ley_oro_confirmada}
                                    disabled={
                                      ga.tiene_propuesta_oro || sinCertificado
                                    }
                                    onSave={(val, chk) =>
                                      onGuardarValoresAnalisis(analisis.id, {
                                        ley_oro: val,
                                        ley_oro_confirmada: chk,
                                      })
                                    }
                                  />
                                </div>
                              </Tooltip>
                            </td>

                            {/* PROMEDIO ORO & LEY CIERRE */}
                            {idx === 0 && (
                              <td
                                rowSpan={numAnalisis}
                                className="p-1.5 border-r border-zinc-800 text-center align-middle bg-zinc-950/30"
                              >
                                <CierreInput
                                  value={ga.ley_oro_cierre}
                                  promedio={promedioOro}
                                  disabled={
                                    ga.tiene_propuesta_oro ||
                                    grupoSinCertificado
                                  }
                                  onSave={(val) =>
                                    onGuardarLeyesCierreGrupo(ga.id, {
                                      ley_oro_cierre: val,
                                    })
                                  }
                                  tooltipLabel={
                                    ga.tiene_propuesta_oro
                                      ? ga.estado_valorizacion_oro ===
                                        "Aprobado"
                                        ? "Bloqueado: el grupo tiene una valorización aprobada para Oro"
                                        : "Bloqueado: el grupo tiene una propuesta de valorización para Oro"
                                      : grupoSinCertificado
                                        ? "Adjunta el certificado (evidencia) de algún análisis para poder escribir la ley de cierre"
                                        : "Ley final de cierre para Oro (escribe o haz clic en el promedio arriba para aplicarlo)"
                                  }
                                />
                              </td>
                            )}

                            {/* NWAG (PLATA) */}
                            <td className="p-1 border-r border-zinc-800 text-center align-middle">
                              <Tooltip
                                disabled={
                                  !ga.tiene_propuesta_plata && !sinCertificado
                                }
                                label={
                                  ga.estado_valorizacion_plata === "Aprobado"
                                    ? "Bloqueado por valorización aprobada (Plata)"
                                    : ga.tiene_propuesta_plata
                                      ? "Bloqueado por propuesta de valorización (Plata)"
                                      : "Adjunta el certificado (evidencia) para poder escribir la ley"
                                }
                                withArrow
                              >
                                <div>
                                  <CellInput
                                    initialValue={analisis.ley_plata}
                                    initialChecked={
                                      analisis.ley_plata_confirmada
                                    }
                                    disabled={
                                      ga.tiene_propuesta_plata || sinCertificado
                                    }
                                    onSave={(val, chk) =>
                                      onGuardarValoresAnalisis(analisis.id, {
                                        ley_plata: val,
                                        ley_plata_confirmada: chk,
                                      })
                                    }
                                  />
                                </div>
                              </Tooltip>
                            </td>

                            {/* PROMEDIO PLATA & LEY CIERRE */}
                            {idx === 0 && (
                              <td
                                rowSpan={numAnalisis}
                                className="p-1.5 border-r border-zinc-800 text-center align-middle bg-zinc-950/30"
                              >
                                <CierreInput
                                  value={ga.ley_plata_cierre}
                                  promedio={promedioPlata}
                                  disabled={
                                    ga.tiene_propuesta_plata ||
                                    grupoSinCertificado
                                  }
                                  onSave={(val) =>
                                    onGuardarLeyesCierreGrupo(ga.id, {
                                      ley_plata_cierre: val,
                                    })
                                  }
                                  tooltipLabel={
                                    ga.tiene_propuesta_plata
                                      ? ga.estado_valorizacion_plata ===
                                        "Aprobado"
                                        ? "Bloqueado: el grupo tiene una valorización aprobada para Plata"
                                        : "Bloqueado: el grupo tiene una propuesta de valorización para Plata"
                                      : grupoSinCertificado
                                        ? "Adjunta el certificado (evidencia) de algún análisis para poder escribir la ley de cierre"
                                        : "Ley final de cierre para Plata (escribe o haz clic en el promedio arriba para aplicarlo)"
                                  }
                                />
                              </td>
                            )}

                            {/* HUMEDAD */}
                            {idx === 0 && (
                              <td
                                rowSpan={numAnalisis}
                                className="p-1 border-r border-zinc-800 text-center align-middle bg-zinc-950/20"
                              >
                                <Tooltip
                                  disabled={
                                    !ga.tiene_propuesta_oro &&
                                    !ga.tiene_propuesta_plata &&
                                    !grupoSinCertificado
                                  }
                                  label={
                                    ga.estado_valorizacion_oro === "Aprobado" ||
                                    ga.estado_valorizacion_plata === "Aprobado"
                                      ? "Bloqueado por valorización aprobada"
                                      : ga.tiene_propuesta_oro ||
                                          ga.tiene_propuesta_plata
                                        ? "Bloqueado por propuesta de valorización"
                                        : "Adjunta el certificado (evidencia) de algún análisis para poder escribir la ley"
                                  }
                                  withArrow
                                >
                                  <div>
                                    <CellInput
                                      initialValue={leyHumedadGrupo.valor}
                                      initialChecked={false}
                                      hideCheckbox
                                      min={0}
                                      max={100}
                                      disabled={
                                        ga.tiene_propuesta_oro ||
                                        ga.tiene_propuesta_plata ||
                                        grupoSinCertificado
                                      }
                                      onSave={async (val) => {
                                        const results = await Promise.all([
                                          onGuardarLeyesCierreGrupo(ga.id, {
                                            ley_humedad_cierre: val,
                                          }),
                                          ...analisisList.map((a) =>
                                            onGuardarValoresAnalisis(a.id, {
                                              ley_humedad: val,
                                            }),
                                          ),
                                        ]);
                                        return results.every(Boolean);
                                      }}
                                    />
                                  </div>
                                </Tooltip>
                              </td>
                            )}

                            {/* RECUPERACIÓN */}
                            {idx === 0 && (
                              <td
                                rowSpan={numAnalisis}
                                className="p-1 text-center align-middle bg-zinc-950/20"
                              >
                                <Tooltip
                                  disabled={
                                    !ga.tiene_propuesta_oro &&
                                    !ga.tiene_propuesta_plata &&
                                    !grupoSinCertificado
                                  }
                                  label={
                                    ga.estado_valorizacion_oro === "Aprobado" ||
                                    ga.estado_valorizacion_plata === "Aprobado"
                                      ? "Bloqueado por valorización aprobada"
                                      : ga.tiene_propuesta_oro ||
                                          ga.tiene_propuesta_plata
                                        ? "Bloqueado por propuesta de valorización"
                                        : "Adjunta el certificado (evidencia) de algún análisis para poder escribir la ley"
                                  }
                                  withArrow
                                >
                                  <div>
                                    <CellInput
                                      initialValue={leyRecuperacionGrupo.valor}
                                      initialChecked={false}
                                      hideCheckbox
                                      min={0}
                                      max={100}
                                      disabled={
                                        ga.tiene_propuesta_oro ||
                                        ga.tiene_propuesta_plata ||
                                        grupoSinCertificado
                                      }
                                      onSave={async (val) => {
                                        const results = await Promise.all([
                                          onGuardarLeyesCierreGrupo(ga.id, {
                                            ley_recuperacion_cierre: val,
                                          }),
                                          ...analisisList.map((a) =>
                                            onGuardarValoresAnalisis(a.id, {
                                              ley_recuperacion: val,
                                            }),
                                          ),
                                        ]);
                                        return results.every(Boolean);
                                      }}
                                    />
                                  </div>
                                </Tooltip>
                              </td>
                            )}
                          </tr>
                        );
                      });
                    })}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Detalle de Análisis (Botón Ojo) */}
      <ModalDetalleAnalisis
        opened={detalleAnalisisModal !== null}
        onClose={() => setDetalleAnalisisModal(null)}
        analisis={detalleAnalisisModal?.analisis ?? null}
        contexto={
          detalleAnalisisModal
            ? {
                loteCorrelativo: detalleAnalisisModal.loteCorrelativo,
                loteProveedor: detalleAnalisisModal.loteProveedor,
                grupoNombre: detalleAnalisisModal.grupoNombre,
              }
            : null
        }
      />

      {/* Modal Historial de Cambios */}
      <ModalEstandar
        opened={modalLogOpened}
        close={() => setModalLogOpened(false)}
        title={selectedLogInfo?.titulo ?? "Historial de Cambios"}
        size="lg"
      >
        <CambiosLogViewer cambios={selectedLogInfo?.cambios ?? []} />
      </ModalEstandar>

      {/* Modal Documentos por análisis */}
      {modalDocsAnalisisId !== null && (
        <ModalDocumentosAnalisis
          opened={true}
          onClose={() => setModalDocsAnalisisId(null)}
          idAnalisis={modalDocsAnalisisId}
          documentos={(() => {
            for (const lote of lotes) {
              const grupos =
                lote.grupos_analisis && lote.grupos_analisis.length > 0
                  ? lote.grupos_analisis
                  : lote.grupo_analisis
                    ? [lote.grupo_analisis]
                    : [];
              for (const g of grupos) {
                const an = g.analisis?.find(
                  (a) => a.id === modalDocsAnalisisId,
                );
                if (an) return an.documentos;
              }
            }
            return docsModalAnalisis;
          })()}
          onSubirDocumentos={onSubirDocumentos}
        />
      )}

      {/* Modal Muestras Asociadas al Grupo (incluye fecha_hora_ingreso de muestra_externa) */}
      {modalMuestrasInfo !== null && (
        <ModalEstandar
          opened={true}
          close={() => setModalMuestrasInfo(null)}
          title={`Muestras Asociadas — ${modalMuestrasInfo.nombre}`}
          size="md"
        >
          <div className="space-y-2.5 pt-1">
            {cargandoMuestrasGrupo &&
            (!muestrasAsociadasPorGrupo ||
              (muestrasAsociadasPorGrupo[modalMuestrasInfo.id] ?? []).length ===
                0) ? (
              <div className="flex items-center justify-center gap-2 py-8 text-zinc-400 text-xs">
                <Loader size={16} color="cyan" />
                <span>Cargando muestras asociadas...</span>
              </div>
            ) : !muestrasAsociadasPorGrupo ||
              (muestrasAsociadasPorGrupo[modalMuestrasInfo.id] ?? []).length ===
                0 ? (
              <p className="text-zinc-400 text-sm text-center py-6">
                No hay muestras externas asociadas a este grupo.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
                {(muestrasAsociadasPorGrupo[modalMuestrasInfo.id] ?? []).map(
                  (m, i) => (
                    <div
                      key={m.id_muestra_externa ?? i}
                      className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 hover:border-zinc-700/80 transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white tracking-wide whitespace-nowrap">
                            {m.correlativo ||
                              (m.codigo_cliente
                                ? `Muestra ${m.codigo_cliente}`
                                : `Muestra #${m.id_muestra_externa}`)}
                          </span>
                          {m.correlativo &&
                            m.codigo_cliente &&
                            m.correlativo !== m.codigo_cliente && (
                              <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-zinc-800/90 text-zinc-300 border border-zinc-700/60">
                                {m.codigo_cliente}
                              </span>
                            )}
                          {m.proveedor_nombre && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-zinc-800/90 text-zinc-300 border border-zinc-700/60">
                              {m.proveedor_nombre}
                            </span>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-950/80 text-indigo-300 border border-indigo-700/60 shrink-0">
                          {m.total_ensayos ?? 1} análisis
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-800/60 text-xs">
                        <div className="flex items-center gap-1.5 text-zinc-400 min-w-0">
                          <span className="text-zinc-300 font-medium shrink-0">
                            Laboratorio
                            {m.laboratorio_nombre?.includes(",") ? "s" : ""}:
                          </span>
                          <span className="text-zinc-200 font-semibold truncate">
                            {m.laboratorio_nombre || "Sin laboratorio"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-cyan-300 shrink-0">
                          <IconCalendarTime
                            size={13}
                            className="text-cyan-400"
                          />
                          <span className="text-zinc-300">Ingreso:</span>
                          <span className="font-semibold text-cyan-200">
                            {m.fecha_hora_ingreso &&
                            dayjs(m.fecha_hora_ingreso).isValid()
                              ? dayjs(m.fecha_hora_ingreso).format(
                                  "DD/MM/YYYY HH:mm",
                                )
                              : "No registrada"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        </ModalEstandar>
      )}

      {/* Modal Editar Fecha de Muestreo del Lote */}
      {modalFechaMuestreoLote !== null && (
        <ModalEstandar
          opened={true}
          close={() => {
            if (!actualizandoFechaMuestreo?.[modalFechaMuestreoLote.id]) {
              setModalFechaMuestreoLote(null);
            }
          }}
          validateClose={
            fechaMuestreoDraft !==
            (modalFechaMuestreoLote.fecha_muestreo?.slice(0, 10) ?? "")
          }
          title="Fecha de Muestreo"
          size="xs"
        >
          <div className="space-y-3">
            <div className="px-3 py-2 rounded-xl bg-zinc-900/70 border border-zinc-800 text-xs flex items-center justify-between gap-2">
              <span className="text-zinc-300">Lote:</span>
              <span className="font-mono font-bold text-indigo-200">
                {modalFechaMuestreoLote.correlativo}
              </span>
            </div>

            <TextInput
              type="date"
              label="Fecha de muestreo"
              value={fechaMuestreoDraft}
              onChange={(e) => setFechaMuestreoDraft(e.currentTarget.value)}
              disabled={Boolean(
                actualizandoFechaMuestreo?.[modalFechaMuestreoLote.id],
              )}
              size="xs"
              radius="lg"
              classNames={{
                input:
                  "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500",
                label: "text-zinc-300 mb-1 font-medium text-xs",
              }}
            />

            <Group justify="flex-end" gap="xs" pt="xs">
              {fechaMuestreoDraft && (
                <Button
                  variant="subtle"
                  color="gray"
                  size="xs"
                  radius="lg"
                  disabled={Boolean(
                    actualizandoFechaMuestreo?.[modalFechaMuestreoLote.id],
                  )}
                  onClick={() => setFechaMuestreoDraft("")}
                >
                  Limpiar
                </Button>
              )}

              <Button
                color="cyan"
                size="xs"
                radius="lg"
                loading={Boolean(
                  actualizandoFechaMuestreo?.[modalFechaMuestreoLote.id],
                )}
                onClick={handleGuardarFechaMuestreo}
              >
                Guardar
              </Button>
            </Group>
          </div>
        </ModalEstandar>
      )}

      {/* Modal Confirmación Valor Comercial */}
      {modalConfirmarLote !== null && (
        <ModalEstandar
          opened={true}
          close={() => setModalConfirmarLote(null)}
          title="Valor Comercial"
          size="md"
        >
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-400">Lote:</span>
                <span className="font-bold text-white">
                  {modalConfirmarLote.correlativo}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Proveedor:</span>
                <span className="font-medium text-zinc-300">
                  {modalConfirmarLote.proveedor_razon_social || "Sin Proveedor"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Condición actual:</span>
                <span
                  className={`font-semibold ${
                    modalConfirmarLote.con_valor_comercial === null ||
                    modalConfirmarLote.con_valor_comercial === undefined
                      ? "text-amber-400"
                      : modalConfirmarLote.con_valor_comercial
                        ? "text-emerald-400"
                        : "text-rose-400"
                  }`}
                >
                  {modalConfirmarLote.con_valor_comercial === null ||
                  modalConfirmarLote.con_valor_comercial === undefined
                    ? "Sin Definir"
                    : modalConfirmarLote.con_valor_comercial
                      ? "Con Valor Comercial"
                      : "Sin Valor Comercial"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-zinc-300 block">
                Selecciona la condición comercial para este lote:
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setValorComercialElegido(true)}
                  className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    valorComercialElegido === true
                      ? "bg-emerald-950/60 border-emerald-500 text-emerald-200 ring-1 ring-emerald-500/50 shadow-lg shadow-emerald-950/50"
                      : "bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-300"
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      valorComercialElegido === true
                        ? "border-emerald-400 bg-emerald-500"
                        : "border-zinc-600"
                    }`}
                  >
                    {valorComercialElegido === true && (
                      <span className="w-1.5 h-1.5 rounded-full bg-black" />
                    )}
                  </span>
                  <span className="text-xs font-bold text-emerald-300">
                    Con Valor Comercial
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setValorComercialElegido(false)}
                  className={`p-3 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    valorComercialElegido === false
                      ? "bg-rose-950/60 border-rose-500 text-rose-200 ring-1 ring-rose-500/50 shadow-lg shadow-rose-950/50"
                      : "bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-300"
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      valorComercialElegido === false
                        ? "border-rose-400 bg-rose-500"
                        : "border-zinc-600"
                    }`}
                  >
                    {valorComercialElegido === false && (
                      <span className="w-1.5 h-1.5 rounded-full bg-black" />
                    )}
                  </span>
                  <span className="text-xs font-bold text-rose-300">
                    Sin Valor Comercial
                  </span>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                type="button"
                disabled={
                  guardandoValor ||
                  (modalConfirmarLote
                    ? Boolean(confirmandoLote?.[modalConfirmarLote.id])
                    : false)
                }
                onClick={() => setModalConfirmarLote(null)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white border border-zinc-800 hover:bg-zinc-800 disabled:opacity-50 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  guardandoValor ||
                  (modalConfirmarLote
                    ? Boolean(confirmandoLote?.[modalConfirmarLote.id])
                    : false)
                }
                onClick={async () => {
                  if (!onConfirmarLote || !modalConfirmarLote || guardandoValor)
                    return;
                  setGuardandoValor(true);
                  try {
                    const ok = await onConfirmarLote(
                      modalConfirmarLote.id,
                      valorComercialElegido,
                    );
                    if (ok) {
                      setModalConfirmarLote(null);
                    }
                  } finally {
                    setGuardandoValor(false);
                  }
                }}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center gap-1.5 ${
                  valorComercialElegido
                    ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/50"
                    : "bg-rose-600 hover:bg-rose-500 shadow-rose-950/50"
                }`}
              >
                {guardandoValor ||
                (modalConfirmarLote &&
                  confirmandoLote?.[modalConfirmarLote.id]) ? (
                  <Loader size={13} color="white" />
                ) : (
                  <IconCheck size={14} />
                )}
                <span>
                  {guardandoValor ||
                  (modalConfirmarLote &&
                    confirmandoLote?.[modalConfirmarLote.id])
                    ? "Confirmando..."
                    : "Confirmar"}
                </span>
              </button>
            </div>
          </div>
        </ModalEstandar>
      )}

      {/* Modal Confirmación de Asociación por Arrastre */}
      {confirmDropData && (
        <ModalEstandar
          opened={true}
          close={() => !asociandoDrop && setConfirmDropData(null)}
          title="Confirmar Enlace"
          size="md"
        >
          <div className="space-y-4">
            <p className="text-sm text-zinc-300 font-medium">
              ¿Deseas asociar{" "}
              {confirmDropData.muestras.length === 1 ? (
                <span>la siguiente muestra</span>
              ) : (
                <span>
                  las siguientes{" "}
                  <strong>{confirmDropData.muestras.length}</strong> muestras
                </span>
              )}{" "}
              al grupo{" "}
              <strong className="text-white font-bold">
                {confirmDropData.grupoNombre}
              </strong>{" "}
              del lote{" "}
              <strong className="text-indigo-300  font-bold">
                {confirmDropData.loteCorrelativo}
              </strong>
              ?
            </p>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
                Muestras a asociar ({confirmDropData.muestras.length}):
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {confirmDropData.muestras.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-700/60 text-xs font-medium text-indigo-200"
                  >
                    <span className="font-bold text-white">{m.codigo}</span>
                    {m.proveedor && (
                      <span className="text-xs text-zinc-400">
                        ({m.proveedor})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {confirmDropData.loteProveedor &&
              confirmDropData.muestras.some(
                (m) =>
                  m.proveedor && m.proveedor !== confirmDropData.loteProveedor,
              ) && (
                <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-600/50 text-[11px] text-amber-300 flex items-start gap-2">
                  <span className="text-sm">⚠️</span>
                  <div>
                    Atención: El lote pertenece a{" "}
                    <strong>{confirmDropData.loteProveedor}</strong>, mientras
                    que alguna de las muestras proviene de otro proveedor.
                  </div>
                </div>
              )}

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                disabled={asociandoDrop}
                onClick={() => setConfirmDropData(null)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white border border-zinc-800 hover:bg-zinc-800 transition-all cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={asociandoDrop}
                onClick={handleEjecutarAsociacionDrop}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-indigo-900/40"
              >
                {asociandoDrop ? (
                  <>
                    <Loader size={13} color="white" />
                    <span>Asociando...</span>
                  </>
                ) : (
                  <>
                    <IconLink size={14} />
                    <span>Confirmar Asociación</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </ModalEstandar>
      )}
    </>
  );
};
