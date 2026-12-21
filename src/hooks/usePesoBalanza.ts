import { useCallback, useEffect, useRef, useState } from "react";
import { InterfacesPesosBalanzasService } from "../service/interfaces-pesosbalanzas.service";

/** Frecuencia de lectura del peso desde la balanza (milisegundos). */
const INTERVALO_MS = 100;

interface UsePesoBalanzaParams {
  /**
   * Si el peso automático está activo. Mientras sea `true` se lee la balanza
   * de forma secuencial; al desactivarlo, el último valor se congela y el
   * operador escribe a mano.
   */
  activo: boolean;
  /** Código de balanza. Si no se envía, se usa el configurado en el backend. */
  codBalanza?: number | null;
  /**
   * Se invoca cada vez que la balanza publica un peso válido. El valor llega
   * en Kg como texto.
   */
  onPeso: (peso: string) => void;
}

interface UsePesoBalanzaResultado {
  /** Último peso leído de la balanza (`null` si aún no leyó ninguno). */
  pesoActual: number | null;
  /** `true` mientras hay una lectura pendiente en la balanza. */
  hayLectura: boolean;
}

/**
 * Lectura del peso publicado por una balanza física.
 *
 * Encadena peticiones secuenciales con `setTimeout` para evitar que se
 * solapen si una respuesta demora. Cuando el backend devuelve `null` (o `< 0`,
 * centinela `-1`), se considera que no hay lectura pendiente y no se pisa el
 * input del operador.
 */
export const usePesoBalanza = ({
  activo,
  codBalanza,
  onPeso,
}: UsePesoBalanzaParams): UsePesoBalanzaResultado => {
  const [pesoActual, setPesoActual] = useState<number | null>(null);
  const [hayLectura, setHayLectura] = useState(false);

  // El callback se guarda en un ref para no reiniciar el ciclo en cada render.
  const onPesoRef = useRef(onPeso);
  useEffect(() => {
    onPesoRef.current = onPeso;
  }, [onPeso]);

  const leer = useCallback(async (): Promise<boolean> => {
    try {
      const respuesta = await InterfacesPesosBalanzasService.get_peso(
        codBalanza ?? undefined,
      );
      const peso = respuesta?.peso ?? null;

      if (peso === null || peso < 0) {
        setHayLectura(false);
        return false;
      }

      setHayLectura(true);
      setPesoActual(peso);
      onPesoRef.current(String(peso));
      return true;
    } catch (error) {
      // Una lectura fallida no debe romper el formulario: se reintenta.
      console.error("[Balanza] Error al leer el peso:", error);
      return false;
    }
  }, [codBalanza]);

  useEffect(() => {
    if (!activo) return;

    let cancelado = false;
    let temporizador: number | undefined;

    const ciclo = async () => {
      await leer();
      if (!cancelado) {
        temporizador = window.setTimeout(() => {
          void ciclo();
        }, INTERVALO_MS);
      }
    };

    temporizador = window.setTimeout(() => {
      void ciclo();
    }, 0);

    return () => {
      cancelado = true;
      if (temporizador !== undefined) {
        window.clearTimeout(temporizador);
      }
    };
  }, [activo, leer]);

  return { pesoActual, hayLectura };
};
