export interface ItemCalculoBlending {
  peso_tomado: number;
  ley_humedad: number;
  ley_oro: number;
  ley_plata: number;
  ley_recuperacion: number;
}

export interface TotalesBlendingCalculados {
  pesoHumedoTotal: number;
  pesoSecoTotal: number;
  leyOro: number;
  leyPlata: number;
  leyHumedad: number;
  leyRecuperacion: number;
  ozAuContenido: number;
  ozAgContenido: number;
  ozAuRecuperable: number;
  ozAgRecuperable: number;
  valorAuEstimado: number;
  valorAgEstimado: number;
  valorTotalEstimado: number;
}

export const calcularTmsKg = (pesoHumedoKg: number, humedadPct: number): number => {
  const factor = Math.max(0, 1 - humedadPct / 100);
  return pesoHumedoKg * factor;
};

/**
 * Calcula pesos y leyes ponderadas por TMS de una mezcla de lotes/blendings.
 * Consistente con `BlendingService` en backend.
 */
export const calcularTotalesBlending = (
  items: ItemCalculoBlending[],
  precioOro = 0,
  precioPlata = 0
): TotalesBlendingCalculados => {
  let pesoHumedoTotal = 0;
  let pesoSecoTotal = 0;
  let sumAuTMS = 0;
  let sumAgTMS = 0;
  let sumRecTMS = 0;
  let ozAuRecuperable = 0;
  let ozAgRecuperable = 0;
  const humedades: number[] = [];

  for (const item of items) {
    if (item.peso_tomado <= 0) continue;
    const tmsKg = calcularTmsKg(item.peso_tomado, item.ley_humedad);
    const rec = item.ley_recuperacion || 0;
    pesoHumedoTotal += item.peso_tomado;
    pesoSecoTotal += tmsKg;
    sumAuTMS += tmsKg * item.ley_oro;
    sumAgTMS += tmsKg * item.ley_plata;
    sumRecTMS += tmsKg * rec;
    ozAuRecuperable += (tmsKg / 1000) * item.ley_oro * (rec / 100);
    ozAgRecuperable += (tmsKg / 1000) * item.ley_plata * (rec / 100);
    humedades.push(item.ley_humedad);
  }

  const leyOro = pesoSecoTotal > 0 ? sumAuTMS / pesoSecoTotal : 0;
  const leyPlata = pesoSecoTotal > 0 ? sumAgTMS / pesoSecoTotal : 0;
  const leyHumedad =
    humedades.length > 0 ? humedades.reduce((a, b) => a + b, 0) / humedades.length : 0;
  const leyRecuperacion = pesoSecoTotal > 0 ? sumRecTMS / pesoSecoTotal : 0;

  const ozAuContenido = (pesoSecoTotal / 1000) * leyOro;
  const ozAgContenido = (pesoSecoTotal / 1000) * leyPlata;
  const valorAuEstimado = ozAuContenido * (precioOro || 0);
  const valorAgEstimado = ozAgContenido * (precioPlata || 0);

  return {
    pesoHumedoTotal,
    pesoSecoTotal,
    leyOro,
    leyPlata,
    leyHumedad,
    leyRecuperacion,
    ozAuContenido,
    ozAgContenido,
    ozAuRecuperable,
    ozAgRecuperable,
    valorAuEstimado,
    valorAgEstimado,
    valorTotalEstimado: valorAuEstimado + valorAgEstimado,
  };
};

export interface CandidatoOptimizacion {
  key: string;
  codigo: string;
  proveedor_nombre: string;
  tmh_disponible: number;
  ley_oro: number;
  ley_plata: number;
  ley_humedad: number;
  ley_recuperacion: number;
}

export interface ParametrosOptimizacion {
  leyMinOro: number;
  leyMinPlata: number;
  leyMinRecuperacion: number;
  pesoMaxTmh: number;
  oroObjetivoOz: number;
  plataObjetivoOz: number;
  capMaxPorLotePct: number;
  usarRecuperacionEnObjetivo: boolean;
  precioOro?: number;
  precioPlata?: number;
}

export interface AsignacionOptimizacion {
  key: string;
  codigo: string;
  peso_tomado: number;
}

export interface ResultadoOptimizacion {
  asignaciones: AsignacionOptimizacion[];
  totales: TotalesBlendingCalculados;
  factible: boolean;
  errorObjetivoPct: number;
  incumplimientos: string[];
  mensaje: string;
}

const EPS = 0.0001;

interface EvaluacionSubset {
  pesos: number[];
  totales: TotalesBlendingCalculados;
  factible: boolean;
  penalizacionRestricciones: number;
  errorObjetivo: number;
  valorScore: number;
}

const calcularOzObjetivo = (
  cand: CandidatoOptimizacion,
  pesoTmh: number,
  usarRecuperacion: boolean
): { au: number; ag: number } => {
  const tmsKg = calcularTmsKg(pesoTmh, cand.ley_humedad);
  const factorRec = usarRecuperacion ? Math.max(0, cand.ley_recuperacion) / 100 : 1;
  return {
    au: (tmsKg / 1000) * cand.ley_oro * factorRec,
    ag: (tmsKg / 1000) * cand.ley_plata * factorRec,
  };
};

const evaluarVector = (
  subset: CandidatoOptimizacion[],
  pesos: number[],
  params: ParametrosOptimizacion
): EvaluacionSubset => {
  const items: ItemCalculoBlending[] = subset.map((c, idx) => ({
    peso_tomado: pesos[idx],
    ley_humedad: c.ley_humedad,
    ley_oro: c.ley_oro,
    ley_plata: c.ley_plata,
    ley_recuperacion: c.ley_recuperacion,
  }));

  const totales = calcularTotalesBlending(items, params.precioOro ?? 0, params.precioPlata ?? 0);

  let pen = 0;
  if (totales.pesoHumedoTotal <= EPS) {
    pen += 1000;
  }
  if (params.pesoMaxTmh > 0 && totales.pesoHumedoTotal > params.pesoMaxTmh + 0.01) {
    pen += ((totales.pesoHumedoTotal - params.pesoMaxTmh) / params.pesoMaxTmh) * 100;
  }
  if (params.leyMinOro > 0 && totales.leyOro + EPS < params.leyMinOro) {
    pen += ((params.leyMinOro - totales.leyOro) / params.leyMinOro) * 40;
  }
  if (params.leyMinPlata > 0 && totales.leyPlata + EPS < params.leyMinPlata) {
    pen += ((params.leyMinPlata - totales.leyPlata) / params.leyMinPlata) * 40;
  }
  if (params.leyMinRecuperacion > 0 && totales.leyRecuperacion + EPS < params.leyMinRecuperacion) {
    pen += ((params.leyMinRecuperacion - totales.leyRecuperacion) / params.leyMinRecuperacion) * 30;
  }

  const auActual = params.usarRecuperacionEnObjetivo ? totales.ozAuRecuperable : totales.ozAuContenido;
  const agActual = params.usarRecuperacionEnObjetivo ? totales.ozAgRecuperable : totales.ozAgContenido;

  let errorObjetivo = 0;
  let countObjetivos = 0;
  if (params.oroObjetivoOz > 0) {
    errorObjetivo += Math.abs(auActual - params.oroObjetivoOz) / params.oroObjetivoOz;
    countObjetivos++;
  }
  if (params.plataObjetivoOz > 0) {
    errorObjetivo += Math.abs(agActual - params.plataObjetivoOz) / params.plataObjetivoOz;
    countObjetivos++;
  }
  if (countObjetivos > 0) {
    errorObjetivo /= countObjetivos;
  }

  const usaPrecios = (params.precioOro ?? 0) > 0 || (params.precioPlata ?? 0) > 0;
  const valorScore = usaPrecios
    ? totales.valorTotalEstimado
    : totales.ozAuContenido * 2 + totales.ozAgContenido + totales.pesoSecoTotal * 0.0001;

  const factible =
    totales.pesoHumedoTotal > EPS &&
    pen <= 0.0005 &&
    (countObjetivos === 0 || errorObjetivo <= 0.05);

  return {
    pesos: [...pesos],
    totales,
    factible,
    penalizacionRestricciones: pen,
    errorObjetivo,
    valorScore,
  };
};

const esMejorEvaluacion = (
  a: EvaluacionSubset,
  b: EvaluacionSubset | null,
  tieneObjetivos: boolean
): boolean => {
  if (!b) return true;
  if (a.factible !== b.factible) return a.factible;

  if (a.factible) {
    if (tieneObjetivos) {
      if (Math.abs(a.errorObjetivo - b.errorObjetivo) > 0.002) {
        return a.errorObjetivo < b.errorObjetivo;
      }
    }
    if (Math.abs(a.valorScore - b.valorScore) > 0.0001) {
      return a.valorScore > b.valorScore;
    }
    return a.totales.pesoHumedoTotal > b.totales.pesoHumedoTotal;
  }

  const costoA = a.penalizacionRestricciones + (tieneObjetivos ? a.errorObjetivo * 25 : 0);
  const costoB = b.penalizacionRestricciones + (tieneObjetivos ? b.errorObjetivo * 25 : 0);
  if (Math.abs(costoA - costoB) > 0.0001) return costoA < costoB;
  return a.valorScore > b.valorScore;
};

/**
 * Optimiza los pesos de un subconjunto fijo mediante escalado proporcional
 * inicial y búsqueda por coordenadas con paso decreciente.
 */
const optimizarPesosSubset = (
  subset: CandidatoOptimizacion[],
  params: ParametrosOptimizacion
): EvaluacionSubset => {
  const capPct = Math.min(100, Math.max(1, params.capMaxPorLotePct));
  const capAbs = params.pesoMaxTmh > 0 ? (capPct / 100) * params.pesoMaxTmh : Number.POSITIVE_INFINITY;
  const limites = subset.map((c) => Math.max(0, Math.min(c.tmh_disponible, capAbs)));

  const sumaLimites = limites.reduce((a, b) => a + b, 0);
  const pesoInicialTotal =
    params.pesoMaxTmh > 0 ? Math.min(sumaLimites, params.pesoMaxTmh) : sumaLimites;

  const pesos = limites.map((lim) =>
    sumaLimites > EPS ? (lim / sumaLimites) * pesoInicialTotal : 0
  );

  const tieneObjetivos = params.oroObjetivoOz > 0 || params.plataObjetivoOz > 0;

  // Escalado proporcional inicial si existen objetivos Au/Ag.
  if (tieneObjetivos) {
    let auSum = 0;
    let agSum = 0;
    subset.forEach((c, i) => {
      const oz = calcularOzObjetivo(c, pesos[i], params.usarRecuperacionEnObjetivo);
      auSum += oz.au;
      agSum += oz.ag;
    });
    const ratios: number[] = [];
    if (params.oroObjetivoOz > 0 && auSum > EPS) ratios.push(params.oroObjetivoOz / auSum);
    if (params.plataObjetivoOz > 0 && agSum > EPS) ratios.push(params.plataObjetivoOz / agSum);
    if (ratios.length > 0) {
      const factor = ratios.reduce((a, b) => a + b, 0) / ratios.length;
      if (Number.isFinite(factor) && factor > 0) {
        for (let i = 0; i < pesos.length; i++) {
          pesos[i] = Math.min(limites[i], Math.max(0, pesos[i] * factor));
        }
        const suma = pesos.reduce((a, b) => a + b, 0);
        if (params.pesoMaxTmh > 0 && suma > params.pesoMaxTmh) {
          const esc = params.pesoMaxTmh / suma;
          for (let i = 0; i < pesos.length; i++) {
            pesos[i] *= esc;
          }
        }
      }
    }
  }

  let mejor = evaluarVector(subset, pesos, params);
  const pasos = [0.5, 0.25, 0.12, 0.05, 0.02];

  // Búsqueda por coordenadas respetando límites por lote y peso máximo.
  for (const fraccion of pasos) {
    let mejoro = true;
    let iter = 0;
    while (mejoro && iter < 6) {
      mejoro = false;
      iter++;
      for (let i = 0; i < subset.length; i++) {
        const paso = limites[i] * fraccion;
        if (paso < 0.5) continue;

        for (const dir of [-1, 1]) {
          const candidatoPesos = [...mejor.pesos];
          const nuevoVal = Math.max(0, Math.min(limites[i], candidatoPesos[i] + dir * paso));
          if (Math.abs(nuevoVal - candidatoPesos[i]) < 0.01) continue;
          candidatoPesos[i] = nuevoVal;

          // Si se excede el peso máximo, reescalar proporcionalmente los demás.
          const sumaTotal = candidatoPesos.reduce((a, b) => a + b, 0);
          if (params.pesoMaxTmh > 0 && sumaTotal > params.pesoMaxTmh) {
            const exceso = sumaTotal - params.pesoMaxTmh;
            const otrosSum = sumaTotal - candidatoPesos[i];
            if (otrosSum > EPS) {
              const factor = Math.max(0, (otrosSum - exceso) / otrosSum);
              for (let j = 0; j < candidatoPesos.length; j++) {
                if (j !== i) candidatoPesos[j] *= factor;
              }
            } else {
              candidatoPesos[i] = params.pesoMaxTmh;
            }
          }

          const ev = evaluarVector(subset, candidatoPesos, params);
          if (esMejorEvaluacion(ev, mejor, tieneObjetivos)) {
            mejor = ev;
            mejoro = true;
          }
        }
      }
    }
  }

  return mejor;
};

const generarSubconjuntos = (n: number): number[][] => {
  const result: number[][] = [];
  const totalMasks = 1 << n;
  for (let mask = 1; mask < totalMasks; mask++) {
    const idxs: number[] = [];
    for (let i = 0; i < n; i++) {
      if ((mask & (1 << i)) !== 0) idxs.push(i);
    }
    result.push(idxs);
  }
  return result;
};

/**
 * Encuentra la mejor combinación de los N lotes seleccionados cumpliendo
 * leyes mínimas, recuperación, peso máximo (TMH/TMS) y objetivos de Oro/Plata.
 */
export const optimizarCombinacionBlending = (
  candidatosInput: CandidatoOptimizacion[],
  params: ParametrosOptimizacion
): ResultadoOptimizacion => {
  const conStock = candidatosInput.filter((c) => c.tmh_disponible > 0);
  const totalesVacios = calcularTotalesBlending([], params.precioOro ?? 0, params.precioPlata ?? 0);

  if (conStock.length === 0) {
    return {
      asignaciones: [],
      totales: totalesVacios,
      factible: false,
      errorObjetivoPct: 0,
      incumplimientos: ["No hay lotes con stock disponible."],
      mensaje: "No hay lotes con stock disponible para optimizar.",
    };
  }

  const usaPrecios = (params.precioOro ?? 0) > 0 || (params.precioPlata ?? 0) > 0;
  const rankScore = (c: CandidatoOptimizacion): number => {
    const seco = 1 - c.ley_humedad / 100;
    const rec = params.usarRecuperacionEnObjetivo ? Math.max(0, c.ley_recuperacion) / 100 : 1;
    const leyes = usaPrecios
      ? c.ley_oro * (params.precioOro ?? 0) + c.ley_plata * (params.precioPlata ?? 0)
      : c.ley_oro * 2 + c.ley_plata;
    return seco * rec * leyes;
  };

  // Búsqueda combinatoria exacta hasta 12 lotes; para >12, top 12 + evaluación completa.
  const MAX_EXACTO = 12;
  const pool =
    conStock.length <= MAX_EXACTO
      ? conStock
      : [...conStock].sort((a, b) => rankScore(b) - rankScore(a)).slice(0, MAX_EXACTO);

  const subsetsIdxs = generarSubconjuntos(pool.length);
  const tieneObjetivos = params.oroObjetivoOz > 0 || params.plataObjetivoOz > 0;

  let mejorEval: EvaluacionSubset | null = null;
  let mejorSubset: CandidatoOptimizacion[] = [];

  for (const idxs of subsetsIdxs) {
    const subset = idxs.map((i) => pool[i]);
    const ev = optimizarPesosSubset(subset, params);
    if (esMejorEvaluacion(ev, mejorEval, tieneObjetivos)) {
      mejorEval = ev;
      mejorSubset = subset;
    }
  }

  if (conStock.length > MAX_EXACTO) {
    const evCompleto = optimizarPesosSubset(conStock, params);
    if (esMejorEvaluacion(evCompleto, mejorEval, tieneObjetivos)) {
      mejorEval = evCompleto;
      mejorSubset = conStock;
    }
  }

  if (!mejorEval) {
    return {
      asignaciones: [],
      totales: totalesVacios,
      factible: false,
      errorObjetivoPct: 0,
      incumplimientos: ["No se encontró una combinación válida."],
      mensaje: "No se pudo calcular una combinación con los parámetros ingresados.",
    };
  }

  const asignaciones: AsignacionOptimizacion[] = [];
  mejorSubset.forEach((c, idx) => {
    const peso = Number(mejorEval.pesos[idx].toFixed(2));
    if (peso > 0.01) {
      asignaciones.push({
        key: c.key,
        codigo: c.codigo,
        peso_tomado: peso,
      });
    }
  });

  // Recalcular totales exactos con pesos redondeados a 2 decimales
  const itemsFinales: ItemCalculoBlending[] = asignaciones.map((a) => {
    const c = mejorSubset.find((s) => s.key === a.key) as CandidatoOptimizacion;
    return {
      peso_tomado: a.peso_tomado,
      ley_humedad: c.ley_humedad,
      ley_oro: c.ley_oro,
      ley_plata: c.ley_plata,
      ley_recuperacion: c.ley_recuperacion,
    };
  });
  const totales = calcularTotalesBlending(itemsFinales, params.precioOro ?? 0, params.precioPlata ?? 0);

  const incumplimientos: string[] = [];
  if (params.leyMinOro > 0 && totales.leyOro + 0.0005 < params.leyMinOro) {
    incumplimientos.push(`Ley Au ${totales.leyOro.toFixed(4)} < ${params.leyMinOro.toFixed(4)} oz/tc`);
  }
  if (params.leyMinPlata > 0 && totales.leyPlata + 0.0005 < params.leyMinPlata) {
    incumplimientos.push(`Ley Ag ${totales.leyPlata.toFixed(4)} < ${params.leyMinPlata.toFixed(4)} oz/tc`);
  }
  if (params.leyMinRecuperacion > 0 && totales.leyRecuperacion + 0.01 < params.leyMinRecuperacion) {
    incumplimientos.push(`Recup. ${totales.leyRecuperacion.toFixed(2)}% < ${params.leyMinRecuperacion.toFixed(2)}%`);
  }

  const auActual = params.usarRecuperacionEnObjetivo ? totales.ozAuRecuperable : totales.ozAuContenido;
  const agActual = params.usarRecuperacionEnObjetivo ? totales.ozAgRecuperable : totales.ozAgContenido;
  if (params.oroObjetivoOz > 0 && Math.abs(auActual - params.oroObjetivoOz) / params.oroObjetivoOz > 0.05) {
    incumplimientos.push(`Au ${auActual.toFixed(3)} oz vs objetivo ${params.oroObjetivoOz.toFixed(3)} oz`);
  }
  if (params.plataObjetivoOz > 0 && Math.abs(agActual - params.plataObjetivoOz) / params.plataObjetivoOz > 0.05) {
    incumplimientos.push(`Ag ${agActual.toFixed(3)} oz vs objetivo ${params.plataObjetivoOz.toFixed(3)} oz`);
  }

  const factible = asignaciones.length > 0 && incumplimientos.length === 0;
  const errorObjetivoPct = Number((mejorEval.errorObjetivo * 100).toFixed(2));
  const mensaje = factible
    ? `Combinación óptima: ${asignaciones.length} lote(s), ${totales.pesoHumedoTotal.toFixed(2)} kg TMH (${totales.pesoSecoTotal.toFixed(2)} kg TMS).`
    : `Combinación más cercana encontrada (${asignaciones.length} lote(s)), con restricciones pendientes: ${incumplimientos.join(" · ")}.`;

  return {
    asignaciones,
    totales,
    factible,
    errorObjetivoPct,
    incumplimientos,
    mensaje,
  };
};
