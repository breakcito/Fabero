import { NivelAcceso } from "../enums/_generic/nivel-acceso";
import { RUTAS_LEGACY } from "../variables/rutas-legacy";

/**
 * Resuelve el nivel de acceso (Visor | Editor) de una ruta.
 *
 * El mapa viene del backend (`niveles` en la respuesta del login) y está
 * indexado por la ruta de cada vista: {'/cuentas': 'Editor'}. Las rutas sin
 * entrada usan el nivel por defecto: Editor.
 */
export const nivelDeRuta = (
  ruta: string,
  niveles: Record<string, string>,
): NivelAcceso => {
  const efectiva = RUTAS_LEGACY[ruta] ?? ruta;

  const exacto = niveles[efectiva];
  if (exacto) return exacto as NivelAcceso;

  // Vista anidada: manda la coincidencia más larga (/contabilidad/... > /).
  const coincidentes = Object.keys(niveles).filter((p) =>
    efectiva.startsWith(`${p}/`),
  );
  if (coincidentes.length > 0) {
    const masLarga = coincidentes.reduce((a, b) =>
      b.length > a.length ? b : a,
    );
    return niveles[masLarga] as NivelAcceso;
  }

  return NivelAcceso.Editor;
};
