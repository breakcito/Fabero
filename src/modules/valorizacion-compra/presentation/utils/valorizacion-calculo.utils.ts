/**
 * Fórmula comercial oficial para Valorización de Compra.
 *
 * Única fuente de verdad en el frontend (espeja ValorizacionCompraService::calcularEconomiaDetalle):
 * - rec_fraccion = recuperacion / 100
 * - factor por defecto = 1.10231
 * - precio_por_tonelada = (((inter - des_inter) * ley * rec_fraccion) - maquila - consumo - monto_penalidad - monto_flete) * factor
 * - TMS = (peso_neto_kg / 1000) * (1 - ley_humedad / 100)
 * - subtotal = precio_por_tonelada * TMS
 * - descuento = 0
 * - subtotal_sin_descuento = subtotal
 * - Si con_valor_comercial = false: precio_por_tonelada = 0, subtotal = 0
 */

export const FACTOR_POR_DEFECTO = 1.10231;

export interface ParamsCalculoComercial {
  inter: number;
  desInter: number;
  ley: number;
  recuperacion: number;
  maquila: number;
  consumo: number;
  montoPenalidad: number;
  montoFlete: number;
  factor: number;
  pesoNetoKg: number;
  leyHumedad: number;
  esSinValorComercial: boolean;
}

export interface ResultadoCalculoComercial {
  tmsKg: number;
  tmsTon: number;
  precioPorTonelada: number;
  descuento: number;
  subtotalSinDescuento: number;
  subtotal: number;
}

export const calcularEconomiaComercial = (
  params: ParamsCalculoComercial,
): ResultadoCalculoComercial => {
  const tmsKg = Number(
    (params.pesoNetoKg * (1 - params.leyHumedad / 100)).toFixed(4),
  );
  const tmsTon = (params.pesoNetoKg / 1000) * (1 - params.leyHumedad / 100);

  if (params.esSinValorComercial) {
    return {
      tmsKg,
      tmsTon,
      precioPorTonelada: 0,
      descuento: 0,
      subtotalSinDescuento: 0,
      subtotal: 0,
    };
  }

  const recFraccion = params.recuperacion / 100;
  const ptn =
    ((params.inter - params.desInter) * params.ley * recFraccion -
      params.maquila -
      params.consumo -
      params.montoPenalidad -
      params.montoFlete) *
    params.factor;

  const subtotal = Number((ptn * tmsTon).toFixed(2));

  return {
    tmsKg,
    tmsTon,
    precioPorTonelada: ptn,
    descuento: 0,
    subtotalSinDescuento: subtotal,
    subtotal,
  };
};

/**
 * Convierte un valor de NumberInput a número finito respetando el 0.
 */
export const toNumero = (valor: number | string, porDefecto: number): number => {
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? valor : porDefecto;
  }
  const parseado = Number.parseFloat(String(valor).replace(",", "."));
  return Number.isFinite(parseado) ? parseado : porDefecto;
};

/**
 * Formatea una fecha YYYY-MM-DD (o ISO) a DD/MM/YYYY para lectura humana.
 */
export const fmtFechaCorta = (fecha: string | null | undefined): string => {
  if (!fecha) return "—";
  const soloFecha = String(fecha).split(" ")[0].split("T")[0];
  const partes = soloFecha.split("-");
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return soloFecha || "—";
};
