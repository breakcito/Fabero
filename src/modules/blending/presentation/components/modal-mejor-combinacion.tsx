import React, { useMemo, useState } from "react";
import {
  Group,
  Stack,
  Button,
  NumberInput,
  Text,
  Paper,
  Badge,
  Table,
  Switch,
  Alert,
  Box,
} from "@mantine/core";
import {
  IconSparkles,
  IconX,
  IconAlertTriangle,
  IconCheck,
} from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { formatNumber } from "../../../../shared/functions/formatNumber";
import {
  optimizarCombinacionBlending,
  type AsignacionOptimizacion,
  type CandidatoOptimizacion,
  type ResultadoOptimizacion,
} from "../../utils/optimizar-combinacion";

interface ModalMejorCombinacionProps {
  opened: boolean;
  close: () => void;
  candidatos: CandidatoOptimizacion[];
  onAplicar: (asignaciones: AsignacionOptimizacion[], mensaje: string) => void;
}

const toNum = (val: number | string, fallback = 0): number => {
  if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
  const parsed = parseFloat(val);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const ModalMejorCombinacion: React.FC<ModalMejorCombinacionProps> = ({
  opened,
  close,
  candidatos,
  onAplicar,
}) => {
  const [leyMinOro, setLeyMinOro] = useState<number | string>(0);
  const [leyMinPlata, setLeyMinPlata] = useState<number | string>(0);
  const [leyMinRecuperacion, setLeyMinRecuperacion] = useState<number | string>(
    0,
  );
  const [pesoMaxOverride, setPesoMaxOverride] = useState<
    number | string | null
  >(null);
  const [oroObjetivoOz, setOroObjetivoOz] = useState<number | string>("");
  const [plataObjetivoOz, setPlataObjetivoOz] = useState<number | string>("");
  const [capMaxPorLote, setCapMaxPorLote] = useState<number | string>(100);
  const [usarRecuperacionOverride, setUsarRecuperacionOverride] = useState<
    boolean | null
  >(null);
  const [precioOro, setPrecioOro] = useState<number | string>("");
  const [precioPlata, setPrecioPlata] = useState<number | string>("");
  const [resultado, setResultado] = useState<ResultadoOptimizacion | null>(
    null,
  );

  const resumenCandidatos = useMemo(() => {
    const totalTmh = candidatos.reduce((acc, c) => acc + c.tmh_disponible, 0);
    const totalTms = candidatos.reduce(
      (acc, c) => acc + c.tmh_disponible * Math.max(0, 1 - c.ley_humedad / 100),
      0,
    );
    const tieneRecPositiva = candidatos.some((c) => c.ley_recuperacion > 0);
    return { totalTmh, totalTms, tieneRecPositiva };
  }, [candidatos]);

  const pesoMax: number | string =
    pesoMaxOverride !== null
      ? pesoMaxOverride
      : resumenCandidatos.totalTmh > 0
        ? Number(resumenCandidatos.totalTmh.toFixed(2))
        : 0;

  const usarRecuperacion: boolean =
    usarRecuperacionOverride !== null
      ? usarRecuperacionOverride
      : resumenCandidatos.tieneRecPositiva;

  const handleClose = () => {
    setPesoMaxOverride(null);
    setUsarRecuperacionOverride(null);
    setResultado(null);
    close();
  };

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  const handleCalcular = () => {
    const pOro = toNum(precioOro);
    const pPlata = toNum(precioPlata);

    const res = optimizarCombinacionBlending(candidatos, {
      leyMinOro: Math.max(0, toNum(leyMinOro)),
      leyMinPlata: Math.max(0, toNum(leyMinPlata)),
      leyMinRecuperacion: Math.max(0, Math.min(100, toNum(leyMinRecuperacion))),
      pesoMaxTmh: Math.max(0, toNum(pesoMax)),
      oroObjetivoOz: Math.max(0, toNum(oroObjetivoOz)),
      plataObjetivoOz: Math.max(0, toNum(plataObjetivoOz)),
      capMaxPorLotePct: Math.max(1, Math.min(100, toNum(capMaxPorLote, 100))),
      usarRecuperacionEnObjetivo: usarRecuperacion,
      precioOro: pOro > 0 ? pOro : undefined,
      precioPlata: pPlata > 0 ? pPlata : undefined,
    });

    setResultado(res);
  };

  const handleAplicar = () => {
    if (!resultado || resultado.asignaciones.length === 0) return;
    onAplicar(resultado.asignaciones, resultado.mensaje);
    handleClose();
  };

  return (
    <ModalEstandar
      opened={opened}
      close={handleClose}
      title={
        <Group gap="xs">
          <IconSparkles size={18} className="text-amber-400" />
          <Text fw={700} fz="sm" c="white">
            Optimización de Mezcla (Mejor Combinación)
          </Text>
        </Group>
      }
      size="lg"
      validateClose={resultado !== null}
      closeConfirmationTitle="¿Descartar simulación?"
      closeConfirmationMessage="Tienes una combinación calculada sin aplicar. ¿Deseas cerrar?"
    >
      <Stack gap="md" p="xs">
        <Paper className="bg-zinc-900/70 border border-zinc-800 p-3 rounded-xl">
          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
            <Text fz="xs" c="zinc.3">
              Evaluando{" "}
              <Text span fw={700} c="white">
                {candidatos.length}
              </Text>{" "}
              lote(s) seleccionados
            </Text>
            <Group gap="sm">
              <Badge color="blue" variant="light" size="xs">
                TMH disp: {formatNumber(resumenCandidatos.totalTmh, 2)} kg
              </Badge>
              <Badge color="emerald" variant="light" size="xs">
                TMS disp: {formatNumber(resumenCandidatos.totalTms, 2)} kg
              </Badge>
            </Group>
          </Group>
        </Paper>

        {candidatos.length === 0 ? (
          <Alert
            color="yellow"
            variant="light"
            icon={<IconAlertTriangle size={16} />}
            radius="lg"
          >
            Agrega al menos un lote en la tabla de seleccionados antes de
            optimizar la mezcla.
          </Alert>
        ) : (
          <>
            <Text
              fz="xs"
              c="zinc.5"
              fw={700}
              className="uppercase tracking-wider"
            >
              Leyes mínimas y recuperación
            </Text>

            <Group grow align="end" wrap="nowrap">
              <NumberInput
                label="Ley Mín. Oro (oz/tc)"
                placeholder="0.0000"
                value={leyMinOro}
                onChange={setLeyMinOro}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
              <NumberInput
                label="Ley Mín. Plata (oz/tc)"
                placeholder="0.0000"
                value={leyMinPlata}
                onChange={setLeyMinPlata}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
              <NumberInput
                label="Recup. Mínima (%)"
                placeholder="0.00"
                value={leyMinRecuperacion}
                onChange={setLeyMinRecuperacion}
                min={0}
                max={100}
                suffix=" %"
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
            </Group>

            <Text
              fz="xs"
              c="zinc.5"
              fw={700}
              className="uppercase tracking-wider"
            >
              Pesos y metales objetivo
            </Text>

            <Group grow align="end" wrap="nowrap">
              <NumberInput
                label="Peso Máximo (TMH kg)"
                placeholder="0.00"
                value={pesoMax}
                onChange={(val) => setPesoMaxOverride(val)}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
              <NumberInput
                label="Cap Máx. por Lote (%)"
                description="Tope por lote sobre TMH"
                placeholder="100"
                value={capMaxPorLote}
                onChange={setCapMaxPorLote}
                suffix=" %"
                min={1}
                max={100}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
            </Group>

            <Group grow align="end" wrap="nowrap">
              <NumberInput
                label="Oro Objetivo (oz)"
                description="Opcional: ajusta pesos para acercarse a este monto"
                placeholder="Ej. 12.50"
                value={oroObjetivoOz}
                onChange={setOroObjetivoOz}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
              <NumberInput
                label="Plata Objetivo (oz)"
                description="Opcional: ajusta pesos para acercarse a este monto"
                placeholder="Ej. 45.00"
                value={plataObjetivoOz}
                onChange={setPlataObjetivoOz}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
            </Group>

            <Switch
              size="xs"
              color="teal"
              checked={usarRecuperacion}
              onChange={(e) =>
                setUsarRecuperacionOverride(e.currentTarget.checked)
              }
              label="Aplicar ley de recuperación (%) al calcular onzas objetivo de Au y Ag"
              classNames={{ label: "text-zinc-300 text-xs" }}
            />

            {!resumenCandidatos.tieneRecPositiva && usarRecuperacion && (
              <Alert color="yellow" variant="light" radius="lg" p="xs">
                <Text fz="xs">
                  Ningún lote seleccionado tiene recuperación mayor a 0%.
                  Desactiva el selector para calcular sobre onzas contenidas.
                </Text>
              </Alert>
            )}

            <Group grow align="end" wrap="nowrap">
              <NumberInput
                label="Precio Oro ($/oz) — Opcional"
                placeholder="0.00"
                value={precioOro}
                onChange={setPrecioOro}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
              <NumberInput
                label="Precio Plata ($/oz) — Opcional"
                placeholder="0.00"
                value={precioPlata}
                onChange={setPrecioPlata}
                min={0}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
            </Group>

            <Group justify="flex-end">
              <Button
                color="amber"
                variant="light"
                size="xs"
                radius="lg"
                onClick={handleCalcular}
                leftSection={<IconSparkles size={14} />}
              >
                Calcular Combinación
              </Button>
            </Group>

            {resultado && (
              <Paper className="bg-zinc-900/80 border border-zinc-800 p-3 rounded-xl">
                <Stack gap="xs">
                  <Group justify="space-between" align="center">
                    <Text fw={700} fz="xs" c="zinc.2">
                      Resultado Simulado
                    </Text>
                    <Badge
                      color={resultado.factible ? "emerald" : "orange"}
                      variant="light"
                      size="xs"
                    >
                      {resultado.factible ? "Factible" : "Más cercano"}
                    </Badge>
                  </Group>

                  <Text
                    fz="xs"
                    c={resultado.factible ? "emerald.4" : "orange.3"}
                  >
                    {resultado.mensaje}
                  </Text>

                  <Group
                    justify="space-around"
                    className="py-1 border-y border-zinc-800/80"
                  >
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="blue.4">
                        {formatNumber(resultado.totales.pesoHumedoTotal, 2)}
                      </Text>
                      <Text fz={10} c="zinc.5">
                        TMH (kg)
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="emerald.4">
                        {formatNumber(resultado.totales.pesoSecoTotal, 2)}
                      </Text>
                      <Text fz={10} c="zinc.5">
                        TMS (kg)
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="cyan.4">
                        {formatNumber(resultado.totales.leyHumedad, 2)}%
                      </Text>
                      <Text fz={10} c="zinc.5">
                        H2O
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="teal.4">
                        {formatNumber(resultado.totales.leyRecuperacion, 2)}%
                      </Text>
                      <Text fz={10} c="zinc.5">
                        Recup.
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="amber.4">
                        {formatNumber(resultado.totales.leyOro, 4)}
                      </Text>
                      <Text fz={10} c="zinc.5">
                        Au oz/tc
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="zinc.2">
                        {formatNumber(resultado.totales.leyPlata, 4)}
                      </Text>
                      <Text fz={10} c="zinc.5">
                        Ag oz/tc
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="amber.3">
                        {formatNumber(
                          usarRecuperacion
                            ? resultado.totales.ozAuRecuperable
                            : resultado.totales.ozAuContenido,
                          3,
                        )}
                      </Text>
                      <Text fz={10} c="zinc.5">
                        Au (oz)
                      </Text>
                    </Box>
                    <Box className="text-center">
                      <Text fw={700} fz="xs" c="zinc.3">
                        {formatNumber(
                          usarRecuperacion
                            ? resultado.totales.ozAgRecuperable
                            : resultado.totales.ozAgContenido,
                          3,
                        )}
                      </Text>
                      <Text fz={10} c="zinc.5">
                        Ag (oz)
                      </Text>
                    </Box>
                  </Group>

                  {resultado.asignaciones.length > 0 && (
                    <Table verticalSpacing={4} horizontalSpacing="xs" fz="xs">
                      <Table.Thead className="text-zinc-400">
                        <Table.Tr>
                          <Table.Th>Lote</Table.Th>
                          <Table.Th className="text-right">
                            Peso asignado (kg)
                          </Table.Th>
                          <Table.Th className="text-right">% mezcla</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {resultado.asignaciones.map((a) => {
                          const pct =
                            resultado.totales.pesoHumedoTotal > 0
                              ? (a.peso_tomado /
                                  resultado.totales.pesoHumedoTotal) *
                                100
                              : 0;
                          return (
                            <Table.Tr key={a.key}>
                              <Table.Td className="font-semibold text-zinc-100">
                                {a.codigo}
                              </Table.Td>
                              <Table.Td className="text-right text-blue-400">
                                {formatNumber(a.peso_tomado, 2)}
                              </Table.Td>
                              <Table.Td className="text-right text-zinc-300">
                                {formatNumber(pct, 1)}%
                              </Table.Td>
                            </Table.Tr>
                          );
                        })}
                      </Table.Tbody>
                    </Table>
                  )}
                </Stack>
              </Paper>
            )}
          </>
        )}

        <Group justify="end" mt="xs" gap="xs">
          <Button
            variant="default"
            size="xs"
            radius="lg"
            onClick={handleClose}
            leftSection={<IconX size={14} />}
          >
            Cancelar
          </Button>
          <Button
            color="emerald"
            size="xs"
            radius="lg"
            disabled={!resultado || resultado.asignaciones.length === 0}
            onClick={handleAplicar}
            leftSection={<IconCheck size={14} />}
          >
            Aplicar Combinación
          </Button>
        </Group>
      </Stack>
    </ModalEstandar>
  );
};
