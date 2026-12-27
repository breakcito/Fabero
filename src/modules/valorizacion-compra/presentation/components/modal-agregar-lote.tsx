import { useState, useEffect, useMemo } from "react";
import {
  Grid,
  Select,
  NumberInput,
  Button,
  Group,
  Stack,
  Text,
  Paper,
  Loader,
  Badge,
  Box,
  Alert,
} from "@mantine/core";
import {
  IconFileText,
  IconCoins,
  IconCheck,
  IconFlask,
  IconInfoCircle,
  IconCalendar,
} from "@tabler/icons-react";
import { ElementoQuimicoValorizacion } from "../../../../shared/enums/_generic/elemento-quimico-valorizacion";
import { AuxService } from "../../../../service/auxiliar.service";
import { ValorizacionCompraService } from "../../service/valorizacion-compra.service";
import { useNotify } from "../../../../hooks/useNotify";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CustomDatePicker } from "../../../../presentation/utils/date-picker-input";
import {
  MAX_ELEMENTOS_POR_PROPUESTA,
  MAX_LOTES_POR_PROPUESTA,
  MENSAJE_MAX_LOTES,
} from "../utils/valorizacion-limites.utils";
import {
  FACTOR_POR_DEFECTO,
  calcularEconomiaComercial,
  fmtFechaCorta,
  toNumero,
} from "../utils/valorizacion-calculo.utils";
import type { REQ_ValorizacionDetalleItem } from "../../service/valorizacion-compra.requests";
import type {
  RES_GrupoAnalisisLote,
  RES_LoteDisponibleValorizacion,
  RES_ValorizacionCompraDetalle,
} from "../../service/valorizacion-compra.responses";

interface ExistingDetalleItem {
  id_lote_mineral: number;
  elemento_quimico: ElementoQuimicoValorizacion;
}

interface DetalleEditar {
  req: REQ_ValorizacionDetalleItem;
  display: RES_ValorizacionCompraDetalle;
  index: number;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  idProveedor: number | null;
  idValorizacionEdicion?: number;
  existingDetalles?: ExistingDetalleItem[];
  detalleEditar?: DetalleEditar | null;
  presetLote?: {
    idLoteMineral: number;
    elemento: ElementoQuimicoValorizacion;
  } | null;
  fechaHoraValorizacion?: string | null;
  onAgregarLote: (
    det: REQ_ValorizacionDetalleItem,
    display: RES_ValorizacionCompraDetalle,
  ) => void;
  onEditarLote?: (
    index: number,
    det: REQ_ValorizacionDetalleItem,
    display: RES_ValorizacionCompraDetalle,
  ) => void;
}

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-zinc-500 transition-all h-9.5",
  label:
    "text-zinc-400 mb-1 font-medium text-xs ml-1 flex items-center gap-1.5",
  description: "text-zinc-500 text-[10px] mt-0.5",
};

const toDateYmd = (date: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const ModalAgregarLote = ({
  opened,
  onClose,
  idProveedor,
  idValorizacionEdicion,
  existingDetalles = [],
  detalleEditar = null,
  presetLote = null,
  fechaHoraValorizacion,
  onAgregarLote,
  onEditarLote,
}: Props) => {
  const { notifyError, notifyWarning } = useNotify();

  const [loadingLotes, setLoadingLotes] = useState(false);
  const [lotes, setLotes] = useState<RES_LoteDisponibleValorizacion[]>([]);

  const [selectedLoteId, setSelectedLoteId] = useState<string | null>(null);
  const [selectedGrupoAnalisisId, setSelectedGrupoAnalisisId] = useState<
    string | null
  >(null);
  const [elemento, setElemento] = useState<ElementoQuimicoValorizacion | null>(
    ElementoQuimicoValorizacion.Oro,
  );
  const [fechaDocumento, setFechaDocumento] = useState<string | null>(null);

  const [leyOro, setLeyOro] = useState<number | string>(0);
  const [leyPlata, setLeyPlata] = useState<number | string>(0);
  const [leyHumedad, setLeyHumedad] = useState<number | string>(0);
  const [leyRecuperacion, setLeyRecuperacion] = useState<number | string>(0);

  const [recuperacion, setRecuperacion] = useState<number | string>(0);
  const [inter, setInter] = useState<number | string>(0);
  const [desInter, setDesInter] = useState<number | string>(0);
  const [maquila, setMaquila] = useState<number | string>(0);
  const [consumo, setConsumo] = useState<number | string>(0);
  const [factor, setFactor] = useState<number | string>(FACTOR_POR_DEFECTO);
  const [montoPenalidad, setMontoPenalidad] = useState<number | string>(0);
  const [montoFlete, setMontoFlete] = useState<number | string>(0);

  const [precioEncontrado, setPrecioEncontrado] = useState<{
    id: number;
    inter: number;
    fecha: string;
  } | null>(null);

  const fechaCorta = fechaHoraValorizacion?.split(" ")[0] ?? null;

  useEffect(() => {
    if (!opened) {
      setLotes([]);
      setSelectedLoteId(null);
      setSelectedGrupoAnalisisId(null);
      setFechaDocumento(null);
      return;
    }

    if (!idProveedor) {
      setLotes([]);
      setSelectedLoteId(null);
      setSelectedGrupoAnalisisId(null);
      return;
    }

    let cancelado = false;

    const cargar = async () => {
      setLoadingLotes(true);
      try {
        const data = await ValorizacionCompraService.listarLotesDisponibles(
          idProveedor,
          idValorizacionEdicion,
        );
        if (cancelado) return;

        const disponibles = data.filter(
          (l) =>
            l.con_valor_comercial !== null &&
            l.con_valor_comercial !== undefined,
        );

        const disponiblesFinal = detalleEditar
          ? disponibles
          : disponibles.filter((l) => {
              const tieneOro = existingDetalles.some(
                (d) =>
                  d.id_lote_mineral === l.id_lote_mineral &&
                  d.elemento_quimico === ElementoQuimicoValorizacion.Oro,
              );
              const tienePlata = existingDetalles.some(
                (d) =>
                  d.id_lote_mineral === l.id_lote_mineral &&
                  d.elemento_quimico === ElementoQuimicoValorizacion.Plata,
              );
              return !(tieneOro && tienePlata);
            });

        setLotes(disponiblesFinal);

        if (!detalleEditar && presetLote) {
          setSelectedLoteId(String(presetLote.idLoteMineral));
          setElemento(presetLote.elemento);
        }
      } catch (err) {
        if (!cancelado) {
          notifyError(
            err instanceof Error
              ? err.message
              : "Error al cargar lotes disponibles",
          );
        }
      } finally {
        if (!cancelado) {
          setLoadingLotes(false);
        }
      }
    };

    void cargar();

    return () => {
      cancelado = true;
    };
  }, [
    opened,
    idProveedor,
    idValorizacionEdicion,
    existingDetalles,
    detalleEditar,
    presetLote,
    notifyError,
  ]);

  useEffect(() => {
    if (!detalleEditar) return;
    const { req, display } = detalleEditar;
    setSelectedLoteId(String(req.id_lote_mineral));
    setElemento(req.elemento_quimico);
    setFechaDocumento(req.fecha_documento ?? display.fecha_documento ?? null);
    setInter(req.inter);
    setDesInter(req.des_inter);
    setRecuperacion(req.recuperacion);
    setMaquila(req.maquila);
    setConsumo(req.consumo);
    setFactor(req.factor ?? FACTOR_POR_DEFECTO);
    setMontoPenalidad(req.monto_penalidad ?? display.monto_penalidad ?? 0);
    setMontoFlete(req.monto_flete ?? display.monto_flete ?? 0);
    setSelectedGrupoAnalisisId(
      req.id_grupo_analisis ? String(req.id_grupo_analisis) : null,
    );
    setLeyOro(
      req.ley_oro_manual ??
        (req.elemento_quimico === ElementoQuimicoValorizacion.Oro
          ? display.ley
          : 0),
    );
    setLeyPlata(
      req.ley_plata_manual ??
        (req.elemento_quimico === ElementoQuimicoValorizacion.Plata
          ? display.ley
          : 0),
    );
    setLeyHumedad(req.ley_humedad_manual ?? display.ley_humedad);
    setLeyRecuperacion(req.ley_recuperacion_manual ?? 0);
    setPrecioEncontrado(
      display.id_valor_elemento_quimico
        ? {
            id: display.id_valor_elemento_quimico,
            inter: req.inter,
            fecha: fechaHoraValorizacion?.split(" ")[0] ?? "",
          }
        : null,
    );
  }, [detalleEditar, fechaHoraValorizacion]);

  // Lookup del precio INTER por (elemento, fecha). No aplica en edición.
  useEffect(() => {
    if (!opened) return;
    if (detalleEditar) return;
    if (!elemento || !fechaCorta) {
      setPrecioEncontrado(null);
      setInter(0);
      return;
    }

    let cancelado = false;
    AuxService.buscar_precio_elemento({
      elemento,
      fecha: fechaCorta,
    })
      .then((res) => {
        if (cancelado) return;
        if (res.success && res.data) {
          setPrecioEncontrado({
            id: res.data.id,
            inter: res.data.inter,
            fecha: res.data.fecha,
          });
          setInter(res.data.inter);
        } else {
          setPrecioEncontrado(null);
          setInter(0);
        }
      })
      .catch(() => {
        if (cancelado) return;
        setPrecioEncontrado(null);
        setInter(0);
      });

    return () => {
      cancelado = true;
    };
  }, [opened, elemento, fechaCorta, detalleEditar]);

  const loteEnEdicion = useMemo<RES_LoteDisponibleValorizacion | null>(() => {
    if (!detalleEditar) return null;
    const { display, req } = detalleEditar;
    const esOro = display.elemento_quimico === ElementoQuimicoValorizacion.Oro;
    const condicion = req.id_condicion_comercial
      ? {
          id_condicion_comercial: req.id_condicion_comercial,
          recuperacion: display.recuperacion,
          maquila: display.maquila,
          consumo: display.consumo,
        }
      : null;

    return {
      id_lote_mineral: display.id_lote_mineral,
      numero_correlativo: display.numero_correlativo ?? null,
      correlativo_lote: display.lote_correlativo || "",
      tiene_particion: false,
      grr: display.grr || "",
      grt: display.grt || "",
      fecha_en_planta: display.fecha_ingreso || null,
      created_at: display.lote_created_at || display.fecha_ingreso || null,
      fecha_muestreo: display.lote_fecha_muestreo || null,
      tmh: display.tmh,
      ley_humedad: display.ley_humedad,
      tms: display.tms,
      ley_oro: esOro ? display.ley : 0,
      ley_plata: !esOro ? display.ley : 0,
      esta_valorizado: false,
      con_valor_comercial: display.con_valor_comercial ?? true,
      id_grupo_analisis:
        req.id_grupo_analisis ?? display.id_grupo_analisis ?? null,
      grupos_analisis: req.id_grupo_analisis
        ? [
            {
              id: req.id_grupo_analisis,
              nombre: display.grupo_analisis_nombre || "Grupo Asignado",
              numero_correlativo: 1,
              ley_oro_cierre: req.ley_oro_manual ?? (esOro ? display.ley : 0),
              ley_plata_cierre:
                req.ley_plata_manual ?? (!esOro ? display.ley : 0),
              ley_humedad_cierre: req.ley_humedad_manual ?? display.ley_humedad,
              ley_recuperacion_cierre: req.ley_recuperacion_manual ?? 0,
              tiene_propuesta_oro: false,
              tiene_propuesta_plata: false,
            },
          ]
        : [],
      condicion_oro: esOro ? condicion : null,
      condicion_plata: !esOro ? condicion : null,
    };
  }, [detalleEditar]);

  const loteSeleccionado = useMemo(() => {
    if (loteEnEdicion) {
      const real = lotes.find(
        (l) => l.id_lote_mineral === loteEnEdicion.id_lote_mineral,
      );
      if (real) {
        return {
          ...loteEnEdicion,
          created_at: real.created_at ?? loteEnEdicion.created_at,
          fecha_muestreo: real.fecha_muestreo ?? loteEnEdicion.fecha_muestreo,
          condiciones_comerciales: real.condiciones_comerciales,
          grupos_analisis:
            real.grupos_analisis && real.grupos_analisis.length > 0
              ? real.grupos_analisis
              : loteEnEdicion.grupos_analisis,
        };
      }
      return loteEnEdicion;
    }
    if (!selectedLoteId) return null;
    return (
      lotes.find((l) => String(l.id_lote_mineral) === selectedLoteId) || null
    );
  }, [selectedLoteId, lotes, loteEnEdicion]);

  // Precargar grupo de análisis, leyes y fecha_documento sugerida al seleccionar lote
  useEffect(() => {
    if (detalleEditar) return;
    if (!loteSeleccionado) {
      setSelectedGrupoAnalisisId(null);
      setLeyOro(0);
      setLeyPlata(0);
      setLeyHumedad(0);
      setLeyRecuperacion(0);
      setFechaDocumento(null);
      return;
    }

    const grupos = loteSeleccionado.grupos_analisis || [];
    if (grupos.length > 0) {
      const g = grupos[0];
      setSelectedGrupoAnalisisId(String(g.id));
      setLeyOro(g.ley_oro_cierre);
      setLeyPlata(g.ley_plata_cierre);
      setLeyHumedad(
        g.ley_humedad_cierre > 0
          ? g.ley_humedad_cierre
          : loteSeleccionado.ley_humedad,
      );
      setLeyRecuperacion(g.ley_recuperacion_cierre || 0);
    } else {
      setSelectedGrupoAnalisisId(null);
      setLeyOro(loteSeleccionado.ley_oro || 0);
      setLeyPlata(loteSeleccionado.ley_plata || 0);
      setLeyHumedad(loteSeleccionado.ley_humedad || 0);
      setLeyRecuperacion(loteSeleccionado.ley_recuperacion || 0);
    }

    // Sugerencia inicial de fecha_documento: fecha de ingreso si existe
    setFechaDocumento(loteSeleccionado.created_at ?? null);
  }, [loteSeleccionado, detalleEditar]);

  const gruposDelLote = useMemo<RES_GrupoAnalisisLote[]>(() => {
    const actuales = loteSeleccionado?.grupos_analisis ?? [];
    if (!detalleEditar) return actuales;

    const loteReal = lotes.find(
      (l) => l.id_lote_mineral === detalleEditar.req.id_lote_mineral,
    );
    const reales = loteReal?.grupos_analisis ?? [];
    if (reales.length === 0) return actuales;

    const ids = new Set(reales.map((g) => g.id));
    const faltantes = actuales.filter((g) => !ids.has(g.id));
    return [...reales, ...faltantes];
  }, [loteSeleccionado, detalleEditar, lotes]);

  const handleSelectGrupo = (grupoIdStr: string | null) => {
    const anterior = selectedGrupoAnalisisId;
    setSelectedGrupoAnalisisId(grupoIdStr);
    if (!grupoIdStr) return;
    if (detalleEditar && anterior === grupoIdStr) return;
    const g = gruposDelLote.find((item) => String(item.id) === grupoIdStr);
    if (g) {
      setLeyOro(g.ley_oro_cierre);
      setLeyPlata(g.ley_plata_cierre);
      setLeyHumedad(
        g.ley_humedad_cierre > 0
          ? g.ley_humedad_cierre
          : (loteSeleccionado?.ley_humedad ?? 0),
      );
      setLeyRecuperacion(g.ley_recuperacion_cierre || 0);
    }
  };

  const opcionesGrupos = useMemo(() => {
    return gruposDelLote.map((g) => ({
      value: String(g.id),
      label: `${g.nombre} — Au: ${g.ley_oro_cierre} | Ag: ${g.ley_plata_cierre}`,
    }));
  }, [gruposDelLote]);

  const handleSelectElemento = (valor: string | null) => {
    const nuevoElemento = valor as ElementoQuimicoValorizacion | null;
    if (!nuevoElemento || nuevoElemento === elemento) return;
    setElemento(nuevoElemento);
    const g = gruposDelLote.find(
      (item) => String(item.id) === selectedGrupoAnalisisId,
    );
    if (g) {
      setLeyOro(g.ley_oro_cierre);
      setLeyPlata(g.ley_plata_cierre);
    }
  };

  const grupoSeleccionadoObj = useMemo(() => {
    if (!selectedGrupoAnalisisId) return null;
    return (
      gruposDelLote.find((g) => String(g.id) === selectedGrupoAnalisisId) ||
      null
    );
  }, [selectedGrupoAnalisisId, gruposDelLote]);

  const opcionesElementos = useMemo(() => {
    if (detalleEditar) {
      const label =
        detalleEditar.display.elemento_quimico ===
        ElementoQuimicoValorizacion.Oro
          ? "Oro (Au)"
          : "Plata (Ag)";
      return [{ value: detalleEditar.display.elemento_quimico, label }];
    }

    if (!loteSeleccionado) {
      return [
        { value: ElementoQuimicoValorizacion.Oro, label: "Oro (Au)" },
        { value: ElementoQuimicoValorizacion.Plata, label: "Plata (Ag)" },
      ];
    }

    const tieneOro = existingDetalles.some(
      (d) =>
        d.id_lote_mineral === loteSeleccionado.id_lote_mineral &&
        d.elemento_quimico === ElementoQuimicoValorizacion.Oro,
    );
    const tienePlata = existingDetalles.some(
      (d) =>
        d.id_lote_mineral === loteSeleccionado.id_lote_mineral &&
        d.elemento_quimico === ElementoQuimicoValorizacion.Plata,
    );

    const list = [];
    if (!tieneOro) {
      list.push({ value: ElementoQuimicoValorizacion.Oro, label: "Oro (Au)" });
    }
    if (!tienePlata) {
      list.push({
        value: ElementoQuimicoValorizacion.Plata,
        label: "Plata (Ag)",
      });
    }
    return list;
  }, [loteSeleccionado, existingDetalles, detalleEditar]);

  useEffect(() => {
    if (detalleEditar || !loteSeleccionado) return;

    const tieneOro = existingDetalles.some(
      (d) =>
        d.id_lote_mineral === loteSeleccionado.id_lote_mineral &&
        d.elemento_quimico === ElementoQuimicoValorizacion.Oro,
    );
    const tienePlata = existingDetalles.some(
      (d) =>
        d.id_lote_mineral === loteSeleccionado.id_lote_mineral &&
        d.elemento_quimico === ElementoQuimicoValorizacion.Plata,
    );

    if (tieneOro && !tienePlata) {
      setElemento(ElementoQuimicoValorizacion.Plata);
    } else if (tienePlata && !tieneOro) {
      setElemento(ElementoQuimicoValorizacion.Oro);
    } else if (
      !elemento ||
      (elemento === ElementoQuimicoValorizacion.Oro && tieneOro) ||
      (elemento === ElementoQuimicoValorizacion.Plata && tienePlata)
    ) {
      if (!tieneOro) setElemento(ElementoQuimicoValorizacion.Oro);
      else if (!tienePlata) setElemento(ElementoQuimicoValorizacion.Plata);
    }
  }, [loteSeleccionado, existingDetalles, elemento, detalleEditar]);

  const esOro = elemento === ElementoQuimicoValorizacion.Oro;
  const numHum = toNumero(leyHumedad, 0);
  const numOro = toNumero(leyOro, 0);
  const numPlata = toNumero(leyPlata, 0);
  const numRecLey = toNumero(leyRecuperacion, 0);

  const condicionActual = useMemo(() => {
    if (!loteSeleccionado || !elemento) return null;
    const currentLey =
      elemento === ElementoQuimicoValorizacion.Oro ? numOro : numPlata;

    if (
      loteSeleccionado.condiciones_comerciales &&
      loteSeleccionado.condiciones_comerciales.length > 0
    ) {
      const match = loteSeleccionado.condiciones_comerciales.find((c) => {
        const matchElem = c.elemento_quimico === elemento;
        const inicio = Number(c.ley_inicio) || 0;
        const fin = Number(c.ley_fin) || 0;
        return matchElem && currentLey >= inicio && currentLey <= fin;
      });
      if (match) {
        return {
          id_condicion_comercial: match.id,
          recuperacion: Number(match.recuperacion),
          maquila: Number(match.maquila),
          consumo: Number(match.consumo),
          ley_inicio: Number(match.ley_inicio),
          ley_fin: Number(match.ley_fin),
        };
      }
    }

    const fallback =
      elemento === ElementoQuimicoValorizacion.Oro
        ? loteSeleccionado.condicion_oro
        : loteSeleccionado.condicion_plata;

    if (fallback) {
      return {
        ...fallback,
        ley_inicio: null as number | null,
        ley_fin: null as number | null,
      };
    }

    return null;
  }, [loteSeleccionado, elemento, numOro, numPlata]);

  useEffect(() => {
    if (detalleEditar) return;
    if (!loteSeleccionado || !elemento) {
      setRecuperacion(0);
      setMaquila(0);
      setConsumo(0);
      return;
    }

    if (condicionActual) {
      setRecuperacion(condicionActual.recuperacion);
      setMaquila(condicionActual.maquila);
      setConsumo(condicionActual.consumo);
    } else {
      setRecuperacion(0);
      setMaquila(0);
      setConsumo(0);
    }
  }, [condicionActual, loteSeleccionado, elemento, detalleEditar]);

  const recuperacionMaxima = useMemo<number | null>(() => {
    if (detalleEditar) {
      const idCondicion = detalleEditar.req.id_condicion_comercial;
      if (!idCondicion) return null;
      const loteReal = lotes.find(
        (l) => l.id_lote_mineral === detalleEditar.req.id_lote_mineral,
      );
      const condicion = loteReal?.condiciones_comerciales?.find(
        (c) => c.id === idCondicion,
      );
      return condicion ? Number(condicion.recuperacion) : null;
    }
    if (!condicionActual) return null;
    return Number(condicionActual.recuperacion);
  }, [detalleEditar, lotes, condicionActual]);

  const handleRecuperacionChange = (valor: number | string) => {
    const numero = toNumero(valor, 0);
    if (
      recuperacionMaxima !== null &&
      recuperacionMaxima > 0 &&
      numero > recuperacionMaxima
    ) {
      notifyWarning(
        `La recuperación no puede superar el máximo de la condición comercial (${recuperacionMaxima}%). Se ajustó al máximo permitido.`,
      );
      setRecuperacion(recuperacionMaxima);
      return;
    }
    setRecuperacion(valor);
  };

  const esSinValorComercial = loteSeleccionado?.con_valor_comercial === false;

  const ley = useMemo(() => {
    if (!loteSeleccionado || !elemento) return 0;
    return elemento === ElementoQuimicoValorizacion.Oro ? numOro : numPlata;
  }, [loteSeleccionado, elemento, numOro, numPlata]);

  const calculo = useMemo(() => {
    return calcularEconomiaComercial({
      inter: toNumero(inter, 0),
      desInter: toNumero(desInter, 0),
      ley,
      recuperacion: toNumero(recuperacion, 0),
      maquila: toNumero(maquila, 0),
      consumo: toNumero(consumo, 0),
      montoPenalidad: toNumero(montoPenalidad, 0),
      montoFlete: toNumero(montoFlete, 0),
      factor: toNumero(factor, FACTOR_POR_DEFECTO),
      pesoNetoKg: loteSeleccionado?.tmh ?? 0,
      leyHumedad: numHum,
      esSinValorComercial,
    });
  }, [
    inter,
    desInter,
    ley,
    recuperacion,
    maquila,
    consumo,
    montoPenalidad,
    montoFlete,
    factor,
    loteSeleccionado,
    numHum,
    esSinValorComercial,
  ]);

  const handleAgregar = () => {
    if (!loteSeleccionado) {
      notifyWarning("Debe seleccionar un lote");
      return;
    }
    if (!elemento) {
      notifyWarning("Debe seleccionar un elemento químico");
      return;
    }
    if (!selectedGrupoAnalisisId) {
      notifyWarning("Debe seleccionar un grupo de análisis");
      return;
    }

    const uniqueLotsCount = new Set(
      existingDetalles.map((d) => d.id_lote_mineral),
    ).size;
    const isEditingThisDetail = Boolean(
      detalleEditar &&
      detalleEditar.display.id_lote_mineral ===
        loteSeleccionado.id_lote_mineral,
    );
    const isLotAlreadyInDetalles = existingDetalles.some(
      (d) => d.id_lote_mineral === loteSeleccionado.id_lote_mineral,
    );

    if (
      !isEditingThisDetail &&
      existingDetalles.length >= MAX_ELEMENTOS_POR_PROPUESTA
    ) {
      notifyWarning(MENSAJE_MAX_LOTES);
      return;
    }

    if (
      !isEditingThisDetail &&
      !isLotAlreadyInDetalles &&
      uniqueLotsCount >= MAX_LOTES_POR_PROPUESTA
    ) {
      notifyWarning(MENSAJE_MAX_LOTES);
      return;
    }

    if (!esSinValorComercial && !detalleEditar && !precioEncontrado) {
      notifyWarning(
        `No se encontró precio INTER para ${elemento} en la fecha de la valorización.`,
      );
      return;
    }

    const numRec = toNumero(recuperacion, 0);
    const numInter = toNumero(inter, 0);
    const numDes = toNumero(desInter, 0);
    const numMaq = toNumero(maquila, 0);
    const numRea = toNumero(consumo, 0);
    const numPen = toNumero(montoPenalidad, 0);
    const numFle = toNumero(montoFlete, 0);
    const numFac = toNumero(factor, FACTOR_POR_DEFECTO);
    const cond = condicionActual;

    const reqItem: REQ_ValorizacionDetalleItem = {
      id_lote_mineral: loteSeleccionado.id_lote_mineral,
      elemento_quimico: elemento,
      id_grupo_analisis: Number(selectedGrupoAnalisisId),
      id_condicion_comercial: esSinValorComercial
        ? null
        : cond
          ? cond.id_condicion_comercial
          : null,
      id_valor_elemento_quimico: esSinValorComercial
        ? null
        : (precioEncontrado?.id ?? null),
      inter: esSinValorComercial ? 0 : numInter,
      des_inter: esSinValorComercial ? 0 : numDes,
      recuperacion: esSinValorComercial ? 0 : numRec,
      maquila: esSinValorComercial ? 0 : numMaq,
      consumo: esSinValorComercial ? 0 : numRea,
      factor: numFac,
      monto_penalidad: esSinValorComercial ? 0 : numPen,
      monto_flete: esSinValorComercial ? 0 : numFle,
      fecha_documento: fechaDocumento,
      ley_oro_manual: numOro,
      ley_plata_manual: numPlata,
      ley_humedad_manual: numHum,
      ley_recuperacion_manual: numRecLey,
    };

    const displayItem: RES_ValorizacionCompraDetalle = {
      id: detalleEditar ? detalleEditar.display.id : 0,
      id_valorizacion_compra: detalleEditar
        ? detalleEditar.display.id_valorizacion_compra
        : 0,
      id_lote_mineral: loteSeleccionado.id_lote_mineral,
      id_grupo_analisis: Number(selectedGrupoAnalisisId),
      grupo_analisis_nombre: grupoSeleccionadoObj
        ? grupoSeleccionadoObj.nombre
        : null,
      id_condicion_comercial: esSinValorComercial
        ? null
        : cond
          ? cond.id_condicion_comercial
          : null,
      id_valor_elemento_quimico: esSinValorComercial
        ? null
        : (precioEncontrado?.id ?? null),
      elemento_quimico: elemento,
      numero_correlativo: loteSeleccionado.numero_correlativo,
      lote_correlativo: loteSeleccionado.correlativo_lote,
      con_valor_comercial: loteSeleccionado.con_valor_comercial,
      grr: loteSeleccionado.grr,
      grt: loteSeleccionado.grt,
      fecha_ingreso:
        loteSeleccionado.fecha_en_planta ?? loteSeleccionado.created_at,
      lote_created_at: loteSeleccionado.created_at,
      lote_fecha_muestreo: loteSeleccionado.fecha_muestreo,
      fecha_documento: fechaDocumento,
      tmh: loteSeleccionado.tmh,
      ley_humedad: numHum,
      tms: calculo.tmsKg,
      ley,
      inter: esSinValorComercial ? 0 : numInter,
      des_inter: esSinValorComercial ? 0 : numDes,
      recuperacion: esSinValorComercial ? 0 : numRec,
      maquila: esSinValorComercial ? 0 : numMaq,
      consumo: esSinValorComercial ? 0 : numRea,
      factor: numFac,
      precio_por_tonelada: Number(calculo.precioPorTonelada.toFixed(6)),
      monto_penalidad: esSinValorComercial ? 0 : numPen,
      monto_flete: esSinValorComercial ? 0 : numFle,
      descuento: 0,
      subtotal_sin_descuento: calculo.subtotalSinDescuento,
      subtotal: calculo.subtotal,
    };

    if (detalleEditar) {
      onEditarLote?.(detalleEditar.index, reqItem, displayItem);
    } else {
      onAgregarLote(reqItem, displayItem);
    }

    setSelectedLoteId(null);
    setSelectedGrupoAnalisisId(null);
    setFechaDocumento(null);
    setInter(0);
    setDesInter(0);
    setFactor(FACTOR_POR_DEFECTO);
    setMontoPenalidad(0);
    setMontoFlete(0);
    setPrecioEncontrado(null);
    onClose();
  };

  return (
    <ModalEstandar
      opened={opened}
      close={onClose}
      title={
        detalleEditar
          ? "Editar Condiciones del Lote"
          : "Agregar Lote a Valorización"
      }
      size="xl"
      validateClose
    >
      <Stack gap="sm" mt="xs">
        <button
          data-autofocus
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only opacity-0 w-0 h-0 p-0 m-0 pointer-events-none absolute -z-50"
        />

        {/* Selección de Lote y Elemento */}
        <Grid gutter="xs">
          <Grid.Col span={{ base: 12, sm: 8 }}>
            <Select
              label="Lote Disponible:"
              placeholder={loadingLotes ? "Cargando..." : "[Seleccione Lote]"}
              disabled={loadingLotes || Boolean(detalleEditar)}
              rightSection={loadingLotes ? <Loader size={16} /> : undefined}
              data={
                detalleEditar
                  ? [
                      {
                        value: String(detalleEditar.display.id_lote_mineral),
                        label: detalleEditar.display.lote_correlativo || "-",
                      },
                    ]
                  : lotes.map((l) => ({
                      value: String(l.id_lote_mineral),
                      label:
                        l.con_valor_comercial === false
                          ? `${l.correlativo_lote} (Sin Valor Comercial)`
                          : l.correlativo_lote,
                    }))
              }
              value={selectedLoteId}
              onChange={(val) => setSelectedLoteId(val)}
              searchable
              size="xs"
              radius="lg"
              classNames={fieldClasses}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select
              label="Elemento:"
              placeholder="[Seleccione]"
              disabled={Boolean(detalleEditar)}
              data={opcionesElementos}
              value={elemento}
              onChange={handleSelectElemento}
              size="xs"
              radius="lg"
              classNames={fieldClasses}
            />
          </Grid.Col>
        </Grid>

        {/* Card de Información del Lote + Fecha Documento */}
        {loteSeleccionado ? (
          <Paper
            p="sm"
            radius="md"
            bg="#18181b"
            className="border border-zinc-800/80 space-y-2.5"
          >
            <Group justify="space-between" align="center" wrap="wrap" gap={6}>
              <Group gap={6}>
                <IconFileText size={16} className="text-amber-400" />
                <Text fw={700} fz="xs" c="white">
                  Lote: {loteSeleccionado.correlativo_lote}
                </Text>
                {esSinValorComercial && (
                  <Badge variant="filled" color="red" size="xs" radius="sm">
                    SIN VALOR COMERCIAL
                  </Badge>
                )}
              </Group>
              <Group gap={6} wrap="wrap">
                <Badge variant="outline" color="blue" size="xs" radius="sm">
                  G.R.R: {loteSeleccionado.grr || "—"}
                </Badge>
                <Badge variant="outline" color="indigo" size="xs" radius="sm">
                  G.R.T: {loteSeleccionado.grt || "—"}
                </Badge>
                <Badge variant="light" color="gray" size="xs" radius="sm">
                  Ing: {fmtFechaCorta(loteSeleccionado.created_at)}
                </Badge>
                <Badge variant="light" color="violet" size="xs" radius="sm">
                  Muest: {fmtFechaCorta(loteSeleccionado.fecha_muestreo)}
                </Badge>
              </Group>
            </Group>

            <Grid gutter="xs" pt={2}>
              <Grid.Col span={3}>
                <Box
                  p="xs"
                  bg="#27272a"
                  className="rounded-lg text-center border border-zinc-800"
                >
                  <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                    TMH (t)
                  </Text>
                  <Text fz="xs" fw={700} c="cyan.3" className="font-mono">
                    {(loteSeleccionado.tmh / 1000).toFixed(3)}
                  </Text>
                </Box>
              </Grid.Col>
              <Grid.Col span={3}>
                <Box
                  p="xs"
                  bg="#27272a"
                  className="rounded-lg text-center border border-zinc-800"
                >
                  <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                    % H₂O
                  </Text>
                  <Text fz="xs" fw={700} c="amber.3" className="font-mono">
                    {numHum.toFixed(2)}%
                  </Text>
                </Box>
              </Grid.Col>
              <Grid.Col span={3}>
                <Box
                  p="xs"
                  bg="#27272a"
                  className="rounded-lg text-center border border-zinc-800"
                >
                  <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                    TMS (t)
                  </Text>
                  <Text fz="xs" fw={700} c="emerald.3" className="font-mono">
                    {calculo.tmsTon.toFixed(3)}
                  </Text>
                </Box>
              </Grid.Col>
              <Grid.Col span={3}>
                <Box
                  p="xs"
                  bg="#27272a"
                  className="rounded-lg text-center border border-zinc-800"
                >
                  <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                    Ley ({esOro ? "Au" : "Ag"})
                  </Text>
                  <Text fz="xs" fw={700} c="yellow.3" className="font-mono">
                    {ley.toFixed(3)} oz/tc
                  </Text>
                </Box>
              </Grid.Col>
            </Grid>

            {/* Selector de fecha_documento con 2 botones rápidos */}
            <Grid gutter="xs" align="flex-end" pt={2}>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <CustomDatePicker
                  label="Fecha Documento (Lote):"
                  value={fechaDocumento ?? undefined}
                  onChange={(d) => setFechaDocumento(d ? toDateYmd(d) : null)}
                  placeholder="DD/MM/YYYY"
                  size="xs"
                  radius="lg"
                  classNames={fieldClasses}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Group gap="xs" pb={2}>
                  <Button
                    size="xs"
                    radius="lg"
                    variant={
                      fechaDocumento &&
                      fechaDocumento === loteSeleccionado.created_at
                        ? "filled"
                        : "light"
                    }
                    color="cyan"
                    disabled={!loteSeleccionado.created_at}
                    leftSection={<IconCalendar size={13} />}
                    onClick={() =>
                      loteSeleccionado.created_at &&
                      setFechaDocumento(loteSeleccionado.created_at)
                    }
                  >
                    Ingreso ({fmtFechaCorta(loteSeleccionado.created_at)})
                  </Button>
                  <Button
                    size="xs"
                    radius="lg"
                    variant={
                      fechaDocumento &&
                      fechaDocumento === loteSeleccionado.fecha_muestreo
                        ? "filled"
                        : "light"
                    }
                    color="violet"
                    disabled={!loteSeleccionado.fecha_muestreo}
                    leftSection={<IconCalendar size={13} />}
                    onClick={() =>
                      loteSeleccionado.fecha_muestreo &&
                      setFechaDocumento(loteSeleccionado.fecha_muestreo)
                    }
                  >
                    Muestreo ({fmtFechaCorta(loteSeleccionado.fecha_muestreo)})
                  </Button>
                </Group>
              </Grid.Col>
            </Grid>
          </Paper>
        ) : (
          <Box
            p="sm"
            bg="#18181b"
            className="rounded-lg border border-dashed border-zinc-800 text-center"
          >
            <Text fz="xs" c="zinc.5">
              Seleccione un lote para visualizar su información y balances.
            </Text>
          </Box>
        )}

        {/* Selector de Grupo de Análisis y Ajuste de Leyes */}
        {loteSeleccionado && (
          <Paper
            p="sm"
            radius="md"
            bg="#18181b"
            className="border border-zinc-800/80 space-y-2.5"
          >
            <Group justify="space-between" align="center">
              <Text
                fw={700}
                fz="xs"
                c="cyan.4"
                className="flex items-center gap-1.5"
              >
                <IconFlask size={16} /> Grupo de Análisis y Leyes
              </Text>
              {grupoSeleccionadoObj ? (
                <Badge
                  color="cyan"
                  variant="light"
                  size="xs"
                  radius="sm"
                  fw={600}
                >
                  {grupoSeleccionadoObj.nombre}
                </Badge>
              ) : (
                <Badge color="zinc" variant="outline" size="xs" radius="sm">
                  Sin grupo asignado
                </Badge>
              )}
            </Group>

            {detalleEditar && (
              <Alert
                variant="light"
                color="yellow"
                icon={<IconInfoCircle size={16} />}
                className="text-xs"
              >
                Al cambiar el grupo de análisis, el grupo anterior queda libre y
                el nuevo queda con propuesta en Cierre de Leyes.
              </Alert>
            )}

            <Grid gutter="xs" align="flex-end">
              <Grid.Col span={{ base: 12, sm: 8 }}>
                <Select
                  label="Seleccionar Grupo de Análisis:"
                  placeholder="[Seleccione Grupo de Análisis]"
                  data={opcionesGrupos}
                  value={selectedGrupoAnalisisId}
                  onChange={handleSelectGrupo}
                  size="xs"
                  radius="lg"
                  classNames={fieldClasses}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <NumberInput
                  label={!elemento ? "Ley:" : esOro ? "Ley Oro:" : "Ley Plata:"}
                  value={!elemento ? 0 : esOro ? leyOro : leyPlata}
                  onChange={(val) => {
                    if (esOro) setLeyOro(val ?? 0);
                    else setLeyPlata(val ?? 0);
                  }}
                  min={0}
                  step={0.001}
                  size="xs"
                  radius="lg"
                  hideControls
                  rightSection={
                    <Text fz={10} c="zinc.5" mr={6}>
                      oz/tc
                    </Text>
                  }
                  rightSectionWidth={46}
                  classNames={fieldClasses}
                />
              </Grid.Col>
            </Grid>
          </Paper>
        )}

        {/* Inputs de Condiciones de Valorización */}
        <Paper
          p="sm"
          radius="md"
          bg="#18181b"
          className="border border-zinc-800/80"
        >
          <Group
            justify="space-between"
            align="center"
            mb="xs"
            wrap="wrap"
            gap={8}
          >
            <Text
              fw={600}
              fz="xs"
              c="amber.4"
              className="flex items-center gap-1.5"
            >
              <IconCoins size={15} /> Condiciones Comerciales y Valorización
            </Text>
            {condicionActual ? (
              <Badge color="teal" variant="light" size="xs" radius="sm">
                {condicionActual.ley_inicio !== null &&
                condicionActual.ley_fin !== null
                  ? `Condición: [${condicionActual.ley_inicio} - ${condicionActual.ley_fin} oz/tc] (Rec: ${condicionActual.recuperacion}%, Maq: $${condicionActual.maquila})`
                  : `Condición aplicada (Rec: ${condicionActual.recuperacion}%, Maq: $${condicionActual.maquila})`}
              </Badge>
            ) : (
              <Badge color="zinc" variant="outline" size="xs" radius="sm">
                Sin condición registrada para esta ley (valores manuales)
              </Badge>
            )}
          </Group>

          <Grid gutter="xs">
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="INTER ($/oz):"
                description={
                  esSinValorComercial
                    ? "Sin valor comercial."
                    : precioEncontrado
                      ? `INTER (${precioEncontrado.fecha})`
                      : "Sin INTER para la fecha."
                }
                value={inter}
                onChange={(val) => setInter(val ?? 0)}
                min={0}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    $/oz
                  </Text>
                }
                rightSectionWidth={42}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="DES. INTER ($/oz):"
                value={desInter}
                onChange={(val) => setDesInter(val ?? 0)}
                min={0}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    $/oz
                  </Text>
                }
                rightSectionWidth={42}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="RECUPERACIÓN (%):"
                description={
                  recuperacionMaxima !== null && recuperacionMaxima > 0
                    ? `Máx: ${recuperacionMaxima.toFixed(2)}%`
                    : undefined
                }
                value={recuperacion}
                onChange={handleRecuperacionChange}
                min={0}
                max={100}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    %
                  </Text>
                }
                rightSectionWidth={30}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="FACTOR:"
                description="Default: 1.10231"
                value={factor}
                onChange={(val) => setFactor(val ?? FACTOR_POR_DEFECTO)}
                min={0}
                step={0.00001}
                size="xs"
                radius="lg"
                hideControls
                classNames={fieldClasses}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="MAQUILA ($/tc):"
                value={maquila}
                onChange={(val) => setMaquila(val ?? 0)}
                min={0}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    $/tc
                  </Text>
                }
                rightSectionWidth={42}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="RC / REACT ($/tc):"
                value={consumo}
                onChange={(val) => setConsumo(val ?? 0)}
                min={0}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    $/tc
                  </Text>
                }
                rightSectionWidth={42}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="PENALIDAD ($/tc):"
                value={montoPenalidad}
                onChange={(val) => setMontoPenalidad(val ?? 0)}
                min={0}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    $/tc
                  </Text>
                }
                rightSectionWidth={42}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <NumberInput
                label="FLETE ($/tc):"
                value={montoFlete}
                onChange={(val) => setMontoFlete(val ?? 0)}
                min={0}
                size="xs"
                radius="lg"
                hideControls
                rightSection={
                  <Text fz={10} c="zinc.5" mr={6}>
                    $/tc
                  </Text>
                }
                rightSectionWidth={42}
                classNames={fieldClasses}
                disabled={esSinValorComercial}
              />
            </Grid.Col>
          </Grid>
        </Paper>

        {/* Resumen en vivo con la fórmula oficial */}
        <Paper
          p="xs"
          radius="md"
          bg="#14532d/20"
          className="border border-emerald-800/60"
        >
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Stack gap={1}>
              <Text fz={10} c="emerald.4" fw={700} tt="uppercase">
                Precio / TMS (((Inter - Des) × Ley × Rec%) - Maq - RC - Pen -
                Flete) × Factor
              </Text>
              <Text fz="sm" fw={800} c="white" className="font-mono">
                $ {calculo.precioPorTonelada.toFixed(2)} / TMS
              </Text>
            </Stack>

            <Group gap="lg">
              <Stack gap={1} align="end">
                <Text fz={10} c="zinc.4" fw={600} tt="uppercase">
                  TMS
                </Text>
                <Text fz="sm" fw={700} c="zinc.2" className="font-mono">
                  {calculo.tmsTon.toFixed(3)} t
                </Text>
              </Stack>

              <Stack gap={1} align="end">
                <Text fz={10} c="emerald.4" fw={700} tt="uppercase">
                  Subtotal (Precio/TMS × TMS)
                </Text>
                <Text fz="md" fw={800} c="emerald.3" className="font-mono">
                  $ {calculo.subtotal.toFixed(2)}
                </Text>
              </Stack>
            </Group>
          </Group>
        </Paper>

        {/* Acciones */}
        <Group justify="end" gap="xs" mt="xs">
          <Button
            variant="subtle"
            color="gray"
            onClick={onClose}
            radius="lg"
            size="xs"
          >
            Cancelar
          </Button>
          <Button
            color="indigo"
            onClick={handleAgregar}
            radius="lg"
            size="xs"
            leftSection={<IconCheck size={16} />}
            disabled={
              !loteSeleccionado ||
              !selectedGrupoAnalisisId ||
              (!esSinValorComercial && !detalleEditar && !precioEncontrado)
            }
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {detalleEditar ? "Guardar Cambios" : "Agregar Lote"}
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
