import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Badge,
  Group,
  Indicator,
  Paper,
  Stack,
  Switch,
  Text,
  TextInput,
} from "@mantine/core";
import { IconScale } from "@tabler/icons-react";
import {
  motion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

interface DisplayBalanzaDigitalProps {
  /** Valor numérico actual en Kg. */
  valorKg: number;
  /** Texto del input manual cuando el modo automático está desactivado. */
  valorTexto: string;
  automatico: boolean;
  onAutomaticoChange: (activo: boolean) => void;
  hayLectura: boolean;
  onValorManualChange: (valor: string) => void;
  disabled?: boolean;
  etiquetaActiva:
    | "Peso Inicial (Bruto)"
    | "Peso Final (Tara)"
    | "Peso Inicial (Tara)"
    | "Peso Final (Bruto)";
}

const SPRING_TRANSITION = {
  stiffness: 280,
  damping: 24,
  mass: 0.25,
};

const DIGITOS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const sanitizeNumericInput = (texto: string): string => {
  const soloDigitos = texto.replace(/[^\d.]/g, "");
  const primerPunto = soloDigitos.indexOf(".");
  if (primerPunto < 0) return soloDigitos;
  const entero = soloDigitos.slice(0, primerPunto);
  const decimales = soloDigitos.slice(primerPunto + 1).replace(/\./g, "");
  return decimales ? `${entero}.${decimales}` : entero;
};

interface SlidingGlyphProps {
  mv: MotionValue<number>;
  number: number;
  height: number;
}

const SlidingGlyph = ({ mv, number, height }: SlidingGlyphProps) => {
  const y = useTransform(mv, (latest) => {
    const placeValue = latest % 10;
    let offset = (10 + number - placeValue) % 10;
    if (offset > 5) {
      offset -= 10;
    }
    return offset * height;
  });

  return (
    <motion.span
      style={{
        y,
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {number}
    </motion.span>
  );
};

interface SlidingDigitProps {
  digit: number;
  idPrefix: string;
}

const SlidingDigit = ({ digit, idPrefix }: SlidingDigitProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(38);
  const animatedValue = useSpring(digit, SPRING_TRANSITION);

  useEffect(() => {
    animatedValue.set(digit);
  }, [animatedValue, digit]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const medir = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) setHeight(h);
    };
    medir();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        display: "inline-block",
        width: "1ch",
        overflowX: "visible",
        overflowY: "clip",
        lineHeight: 1,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div style={{ visibility: "hidden" }}>0</div>
      {DIGITOS.map((n) => (
        <SlidingGlyph
          key={`${idPrefix}-${n}`}
          mv={animatedValue}
          number={n}
          height={height}
        />
      ))}
    </div>
  );
};

interface SlidingNumberProps {
  value: number;
  color: string;
  fontSize?: number;
}

const SlidingNumber = ({ value, color, fontSize = 34 }: SlidingNumberProps) => {
  const uid = useId();
  const safeVal = Number.isFinite(value) && value >= 0 ? value : 0;

  const { integerDigits, decimalDigits } = useMemo(() => {
    const redondeado = Math.round(safeVal * 100) / 100;
    const [intPart, decPart] = redondeado.toString().split(".");
    const intChars = (intPart || "0").split("").map(Number);
    const decChars = decPart ? decPart.slice(0, 2).split("").map(Number) : [];
    return { integerDigits: intChars, decimalDigits: decChars };
  }, [safeVal]);

  const totalInt = integerDigits.length;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        fontFamily: "var(--mantine-font-family-monospace, monospace)",
        fontWeight: 800,
        fontSize,
        lineHeight: 1,
        color,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {integerDigits.map((d, idx) => {
        const place = totalInt - idx - 1;
        const mostrarComa = place > 0 && place % 3 === 0;
        return (
          <span
            key={`${uid}-i-${place}`}
            style={{ display: "inline-flex", alignItems: "center" }}
          >
            <SlidingDigit digit={d} idPrefix={`${uid}-i-${place}`} />
            {mostrarComa && (
              <span style={{ display: "inline-block", lineHeight: 1 }}>,</span>
            )}
          </span>
        );
      })}
      {decimalDigits.length > 0 && (
        <>
          <span style={{ display: "inline-block", lineHeight: 1 }}>.</span>
          {decimalDigits.map((d, idx) => (
            <SlidingDigit
              key={`${uid}-d-${idx}`}
              digit={d}
              idPrefix={`${uid}-d-${idx}`}
            />
          ))}
        </>
      )}
    </div>
  );
};

/**
 * Display digital estilo balanza industrial con animación vertical tipo odómetro
 * (sliding number) por cada dígito.
 */
export const DisplayBalanzaDigital = ({
  valorKg,
  valorTexto,
  automatico,
  onAutomaticoChange,
  hayLectura,
  onValorManualChange,
  disabled = false,
  etiquetaActiva,
}: DisplayBalanzaDigitalProps) => {
  const safeValorKg = Number.isFinite(valorKg) && valorKg >= 0 ? valorKg : 0;
  const toneladas = safeValorKg / 1000;
  const colorEstado = automatico ? (hayLectura ? "teal" : "yellow") : "gray";
  const textoEstado = automatico
    ? hayLectura
      ? "Lectura en vivo"
      : "Esperando señal…"
    : "Ingreso manual";

  return (
    <Paper
      withBorder
      radius="lg"
      p="sm"
      styles={(theme) => ({
        root: {
          backgroundColor: theme.colors.dark[8],
          borderColor:
            automatico && hayLectura
              ? theme.colors.teal[7]
              : theme.colors.dark[5],
          transition: "border-color 200ms ease",
        },
      })}
    >
      <Stack gap="xs">
        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
          <Group gap="xs" align="center">
            <Indicator
              color={colorEstado}
              processing={automatico && !disabled}
              size={8}
            >
              <IconScale size={16} />
            </Indicator>
            <Text size="xs" fw={700} tt="uppercase" c="dimmed">
              {etiquetaActiva}
            </Text>
            <Badge size="sm" variant="light" color={colorEstado}>
              {textoEstado}
            </Badge>
          </Group>

          <Switch
            label="Peso automático"
            checked={automatico}
            onChange={(e) => onAutomaticoChange(e.currentTarget.checked)}
            color="teal"
            size="xs"
            disabled={disabled}
          />
        </Group>

        <Paper
          radius="md"
          px="md"
          py="sm"
          styles={(theme) => ({
            root: {
              backgroundColor: "#060b09",
              border: `1px solid ${theme.colors.dark[6]}`,
              boxShadow:
                automatico && hayLectura
                  ? "inset 0 0 24px rgba(18, 184, 134, 0.14)"
                  : "inset 0 0 18px rgba(0, 0, 0, 0.45)",
            },
          })}
        >
          <Group justify="space-between" align="baseline" wrap="nowrap">
            <SlidingNumber
              value={safeValorKg}
              color={
                automatico && hayLectura
                  ? "var(--mantine-color-teal-3)"
                  : "var(--mantine-color-gray-2)"
              }
              fontSize={34}
            />
            <Stack gap={0} align="flex-end">
              <Text size="sm" fw={700} c="teal.4">
                KG
              </Text>
              <Text
                size="xs"
                c="gray"
                ff="monospace"
                fw={600}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {toneladas.toFixed(3)} TM
              </Text>
            </Stack>
          </Group>
        </Paper>

        {!automatico && (
          <TextInput
            label="Peso manual (Kg)"
            placeholder="Ej: 34520"
            value={valorTexto}
            onChange={(e) =>
              onValorManualChange(sanitizeNumericInput(e.currentTarget.value))
            }
            disabled={disabled}
            size="xs"
            radius="lg"
            autoFocus
            styles={{
              input: {
                fontFamily: "monospace",
                fontWeight: 700,
                fontSize: 15,
              },
            }}
          />
        )}
      </Stack>
    </Paper>
  );
};
