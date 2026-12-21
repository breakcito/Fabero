import { useState } from "react";
import { Group, Switch, Text, TextInput } from "@mantine/core";
import { usePesoBalanza } from "../../hooks/usePesoBalanza";

interface CampoPesoBalanzaProps {
  /** Etiqueta del campo (ej. "Peso Inicial (Kg):"). */
  label: string;
  /** Valor actual del campo. */
  valor: string;
  /** Se invoca con el peso escrito o el leído de la balanza. */
  onChange: (valor: string) => void;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  /** Código de balanza. Si no se envía, se usa el configurado en el backend. */
  codBalanza?: number | null;
  /** Si el peso automático arranca activo. Por defecto `true`. */
  automaticoInicial?: boolean;
  /** Notifica el cambio de modo (para persistir la preferencia). */
  onAutomaticoChange?: (activo: boolean) => void;
}

/**
 * Campo de peso conectado a una balanza física.
 *
 * La computadora de la balanza publica el peso en la tabla
 * `interfaces_pesosbalanzas`; con el interruptor "Peso automático" activo el
 * valor se rellena solo. Al desactivarlo, el último valor se congela y el
 * operador escribe a mano.
 */
export const CampoPesoBalanza = ({
  label,
  valor,
  onChange,
  error,
  disabled,
  placeholder = "Ingrese peso en Kilos",
  codBalanza,
  automaticoInicial = true,
  onAutomaticoChange,
}: CampoPesoBalanzaProps) => {
  const [automatico, setAutomatico] = useState(automaticoInicial);

  const { hayLectura } = usePesoBalanza({
    activo: automatico && !disabled,
    codBalanza,
    onPeso: (peso) => onChange(peso),
  });

  const handleChange = (texto: string) => {
    // Solo dígitos y un separador decimal: el segundo punto se descarta.
    const soloDigitos = texto.replace(/[^\d.]/g, "");
    const primerPunto = soloDigitos.indexOf(".");

    if (primerPunto < 0) {
      onChange(soloDigitos);
      return;
    }

    const entero = soloDigitos.slice(0, primerPunto);
    const decimales = soloDigitos.slice(primerPunto + 1).replace(/\./g, "");
    onChange(decimales ? `${entero}.${decimales}` : entero);
  };

  const handleToggle = (activo: boolean) => {
    setAutomatico(activo);
    onAutomaticoChange?.(activo);
  };

  return (
    <div>
      <Group justify="space-between" gap="xs" mb="xs">
        <Text size="xs" fw={700}>
          {label}
        </Text>
        <Switch
          label="Peso automático"
          checked={automatico}
          onChange={(e) => handleToggle(e.currentTarget.checked)}
          color="indigo"
          size="xs"
          disabled={disabled}
        />
      </Group>

      <TextInput
        placeholder={placeholder}
        value={valor}
        onChange={(e) => handleChange(e.currentTarget.value)}
        disabled={disabled}
        size="xs"
        radius="lg"
        styles={{
          input: { textAlign: "center", fontWeight: 700 },
        }}
        autoFocus
        classNames={{
          input: "!text-sm !font-bold !text-white !opacity-100",
        }}
        required
        error={error}
      />

      {automatico ? (
        <Text size="xs" c="dimmed" mt={6}>
          {hayLectura
            ? "Peso recibido de la balanza."
            : "Esperando el peso de la balanza…"}
        </Text>
      ) : null}
    </div>
  );
};
