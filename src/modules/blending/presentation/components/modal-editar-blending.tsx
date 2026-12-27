import React, { useState } from "react";
import {
  Group,
  Stack,
  Button,
  Select,
  NumberInput,
  Text,
  Table,
  ActionIcon,
  Textarea,
  Loader,
  Paper,
  Box,
  Badge,
  Alert,
} from "@mantine/core";
import {
  IconPlus,
  IconMinus,
  IconSearch,
  IconSparkles,
  IconX,
  IconCheck,
  IconPencil,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { DateTimePicker } from "@mantine/dates";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { useBlendingDisponibles } from "../../hooks/useBlendingDisponibles";
import { useEditarBlending } from "../../hooks/useEditarBlending";
import { ModalMejorCombinacion } from "./modal-mejor-combinacion";
import type { BlendingResponse } from "../../service/blending.responses";
import { formatNumber } from "../../../../shared/functions/formatNumber";

const MOSTRAR_VALORIZACION_ESTIMADA = false;

interface ModalEditarBlendingProps {
  blending: BlendingResponse | null;
  opened: boolean;
  close: () => void;
  onSuccess: () => void;
}

export const ModalEditarBlending: React.FC<ModalEditarBlendingProps> = ({
  blending,
  opened,
  close,
  onSuccess,
}) => {
  const [modalOptimizacionAbierto, setModalOptimizacionAbierto] =
    useState<boolean>(false);

  const {
    disponibles,
    proveedores,
    empresas,
    idProveedorSeleccionado,
    setIdProveedorSeleccionado,
    idEmpresaSeleccionada,
    setIdEmpresaSeleccionada,
    loadingDisponibles,
    loadingProveedores,
    loadingEmpresas,
    refetchDisponibles,
  } = useBlendingDisponibles();

  const {
    fechaHora,
    setFechaHora,
    observacion,
    setObservacion,
    notas,
    setNotas,
    evidenciasPersistidas,
    evidenciasFiles,
    setEvidenciasFiles,
    quitarEvidenciaPersistida,
    detallesConLimite,
    precioOro,
    setPrecioOro,
    precioPlata,
    setPrecioPlata,
    valoresEstimados,
    candidatosOptimizacion,
    hayCambios,
    agregarDetalle,
    quitarDetalle,
    actualizarPesoDetalle,
    aplicarAsignacionesOptimizadas,
    submit,
    loading,
  } = useEditarBlending(blending, disponibles, () => {
    onSuccess();
    close();
  });

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  if (!blending) return null;

  const bloqueado = blending.esta_confirmado || blending.usado_en_despacho;
  const disponiblesParaAgregar = disponibles.filter(
    (d) =>
      d.tmh_disponible > 0 &&
      !(d.tipo_origen === "blending" && d.id_reblending === blending.id),
  );

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={close}
        title={
          <Group gap="xs">
            <IconPencil size={22} className="text-amber-400" />
            <Text fw={700} fz="lg" c="white">
              Editar Blending — {blending.correlativo}
            </Text>
          </Group>
        }
        rightSection={
          <Group gap="xs" align="center">
            <Box w={160}>
              <DateTimePicker
                placeholder="Fecha y Hora"
                value={fechaHora}
                onChange={(val) => setFechaHora(val as Date | null)}
                valueFormat="DD/MM/YYYY HH:mm"
                disabled={bloqueado}
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />
            </Box>
            <Select
              placeholder={
                loadingEmpresas ? "Cargando..." : "Seleccionar Empresa"
              }
              disabled={
                loadingEmpresas || bloqueado || detallesConLimite.length > 0
              }
              rightSection={loadingEmpresas ? <Loader size={14} /> : undefined}
              allowDeselect={false}
              searchable
              comboboxProps={{ withinPortal: true }}
              data={empresas.map((e) => ({
                value: String(e.id_empresa),
                label: e.razon_social,
              }))}
              value={
                idEmpresaSeleccionada ? String(idEmpresaSeleccionada) : null
              }
              onChange={(val) =>
                setIdEmpresaSeleccionada(val ? Number(val) : null)
              }
              size="xs"
              radius="lg"
              w={200}
              classNames={fieldClasses}
            />
            <Select
              placeholder={
                loadingProveedores
                  ? "Cargando..."
                  : "Filtrar por Proveedor (Opcional)"
              }
              disabled={loadingProveedores || bloqueado}
              rightSection={
                loadingProveedores ? <Loader size={14} /> : undefined
              }
              clearable
              searchable
              comboboxProps={{ withinPortal: true }}
              data={proveedores.map((p) => ({
                value: String(p.id_proveedor),
                label: `${p.razon_social} (${p.documento || ""})`,
              }))}
              value={
                idProveedorSeleccionado ? String(idProveedorSeleccionado) : null
              }
              onChange={(val) =>
                setIdProveedorSeleccionado(val ? Number(val) : null)
              }
              size="xs"
              radius="lg"
              w={220}
              classNames={fieldClasses}
            />
            <Button
              color="blue"
              size="xs"
              radius="lg"
              disabled={bloqueado}
              onClick={refetchDisponibles}
              loading={loadingDisponibles}
              leftSection={<IconSearch size={14} />}
            >
              Buscar Lotes
            </Button>
          </Group>
        }
        size="75rem"
        validateClose={hayCambios && !bloqueado}
        closeConfirmationTitle="¿Descartar cambios en blending?"
        closeConfirmationMessage="Tienes modificaciones pendientes. Si cierras, se perderán los cambios no guardados."
      >
        <Stack gap="lg" p="xs">
          <button
            data-autofocus
            className="sr-only opacity-0 w-0 h-0 p-0 m-0 pointer-events-none absolute -z-50"
            tabIndex={-1}
            aria-hidden="true"
          />

          {bloqueado && (
            <Alert
              color="orange"
              variant="light"
              radius="lg"
              icon={<IconAlertTriangle size={16} />}
            >
              {blending.esta_confirmado
                ? "Este blending ya está confirmado y no puede editarse."
                : "Este blending está siendo utilizado en un despacho activo y no puede editarse."}
            </Alert>
          )}

          {/* Lotes Disponibles */}
          <Stack gap="xs">
            <Text fw={700} fz="sm" c="zinc.2">
              Lotes Disponibles:
            </Text>
            <Paper className="bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
              <Table
                striped
                highlightOnHover
                verticalSpacing="xs"
                horizontalSpacing="sm"
              >
                <Table.Thead className="bg-zinc-900/90 text-zinc-300">
                  <Table.Tr>
                    <Table.Th className="text-left">Empresa</Table.Th>
                    <Table.Th className="text-left">Proveedor</Table.Th>
                    <Table.Th className="text-center">Código</Table.Th>
                    <Table.Th className="text-right">
                      TMH (Peso Húmedo)
                    </Table.Th>
                    <Table.Th className="text-right">H2O (Humedad)</Table.Th>
                    <Table.Th className="text-right">TMS (Peso Seco)</Table.Th>
                    <Table.Th className="text-right">Ley Au</Table.Th>
                    <Table.Th className="text-right">Ley Ag</Table.Th>
                    <Table.Th className="text-right">Recup. %</Table.Th>
                    <Table.Th className="text-center" w={60}>
                      Acción
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {loadingDisponibles ? (
                    <Table.Tr>
                      <Table.Td
                        colSpan={10}
                        className="text-center py-6 text-zinc-400"
                      >
                        <Group justify="center" gap="xs">
                          <Loader size={18} />
                          <Text fz="xs">Cargando lotes disponibles...</Text>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ) : disponiblesParaAgregar.length === 0 ? (
                    <Table.Tr>
                      <Table.Td
                        colSpan={10}
                        className="text-center py-6 text-zinc-500"
                      >
                        No hay lotes ni blendings disponibles con stock actual.
                      </Table.Td>
                    </Table.Tr>
                  ) : (
                    disponiblesParaAgregar.map((item, idx) => {
                      const yaSeleccionado = detallesConLimite.some(
                        (d) =>
                          (item.tipo_origen === "lote" &&
                            d.id_lote_mineral === item.id_lote_mineral) ||
                          (item.tipo_origen === "blending" &&
                            d.id_reblending === item.id_reblending),
                      );

                      return (
                        <Table.Tr
                          key={`${item.tipo_origen}-${item.codigo}-${idx}`}
                        >
                          <Table.Td className="font-medium text-zinc-300">
                            {item.empresa_nombre || "-"}
                          </Table.Td>
                          <Table.Td className="font-medium text-zinc-200">
                            {item.tipo_origen === "blending"
                              ? "Blending"
                              : item.proveedor_nombre}
                          </Table.Td>
                          <Table.Td className="text-center font-bold text-zinc-100">
                            {item.codigo}
                          </Table.Td>
                          <Table.Td className="text-right text-zinc-300">
                            {formatNumber(item.tmh_disponible, 2)}
                          </Table.Td>
                          <Table.Td className="text-right text-zinc-300">
                            {formatNumber(item.ley_humedad, 3)}
                          </Table.Td>
                          <Table.Td className="text-right font-bold text-emerald-400">
                            {formatNumber(item.tms_disponible, 2)}
                          </Table.Td>
                          <Table.Td className="text-right text-zinc-300">
                            {formatNumber(item.ley_oro, 2)}
                          </Table.Td>
                          <Table.Td className="text-right text-zinc-300">
                            {formatNumber(item.ley_plata, 2)}
                          </Table.Td>
                          <Table.Td className="text-right text-teal-400">
                            {formatNumber(item.ley_recuperacion, 2)}%
                          </Table.Td>
                          <Table.Td className="text-center">
                            <ActionIcon
                              color="teal"
                              variant="filled"
                              size="sm"
                              radius="md"
                              disabled={yaSeleccionado || bloqueado}
                              onClick={() => agregarDetalle(item)}
                            >
                              <IconPlus size={16} />
                            </ActionIcon>
                          </Table.Td>
                        </Table.Tr>
                      );
                    })
                  )}
                </Table.Tbody>
              </Table>
            </Paper>
          </Stack>

          {/* Lotes Seleccionados (editables: peso, agregar y quitar) */}
          <Stack gap="xs">
            <Text fw={700} fz="sm" c="zinc.2">
              Composición del Blending:
            </Text>
            <Paper className="bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
              <Table
                striped
                highlightOnHover
                verticalSpacing="xs"
                horizontalSpacing="sm"
              >
                <Table.Thead className="bg-emerald-950/40 text-emerald-200">
                  <Table.Tr>
                    <Table.Th className="text-left">Proveedor</Table.Th>
                    <Table.Th className="text-center">Código</Table.Th>
                    <Table.Th className="text-right">Máx. Disponible</Table.Th>
                    <Table.Th className="text-right">H2O (Humedad)</Table.Th>
                    <Table.Th className="text-right">Ley Au</Table.Th>
                    <Table.Th className="text-right">Ley Ag</Table.Th>
                    <Table.Th className="text-right">Recup. %</Table.Th>
                    <Table.Th className="text-right" w={160}>
                      Peso a Tomar (kg)
                    </Table.Th>
                    <Table.Th className="text-center" w={80}>
                      Acción
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {detallesConLimite.length === 0 ? (
                    <Table.Tr>
                      <Table.Td
                        colSpan={9}
                        className="text-center py-6 text-zinc-500"
                      >
                        Debe incluir al menos un lote o blending en la
                        composición.
                      </Table.Td>
                    </Table.Tr>
                  ) : (
                    detallesConLimite.map((d) => (
                      <Table.Tr key={d.key}>
                        <Table.Td className="font-medium text-zinc-200">
                          <Group gap={6}>
                            <Text fz="xs" fw={500}>
                              {d.proveedor_nombre}
                            </Text>
                            {d.es_existente && (
                              <Badge color="gray" variant="light" size="xs">
                                Actual
                              </Badge>
                            )}
                          </Group>
                        </Table.Td>
                        <Table.Td className="text-center font-bold text-zinc-100">
                          {d.codigo}
                        </Table.Td>
                        <Table.Td className="text-right text-zinc-300">
                          {formatNumber(d.peso_maximo, 2)}
                        </Table.Td>
                        <Table.Td className="text-right text-zinc-300">
                          {formatNumber(d.ley_humedad, 3)}
                        </Table.Td>
                        <Table.Td className="text-right text-zinc-300">
                          {formatNumber(d.ley_oro, 2)}
                        </Table.Td>
                        <Table.Td className="text-right text-zinc-300">
                          {formatNumber(d.ley_plata, 2)}
                        </Table.Td>
                        <Table.Td className="text-right text-teal-400">
                          {formatNumber(d.ley_recuperacion, 2)}%
                        </Table.Td>
                        <Table.Td className="text-right">
                          <NumberInput
                            value={d.peso_tomado}
                            onChange={(val) => {
                              const pesoNuevo =
                                typeof val === "number"
                                  ? val
                                  : parseFloat(String(val)) || 0;
                              actualizarPesoDetalle(d.key, pesoNuevo);
                            }}
                            disabled={bloqueado}
                            min={0.01}
                            max={d.peso_maximo > 0 ? d.peso_maximo : undefined}
                            hideControls
                            size="xs"
                            radius="md"
                            classNames={fieldClasses}
                          />
                        </Table.Td>
                        <Table.Td className="text-center">
                          <ActionIcon
                            color="red"
                            variant="filled"
                            size="sm"
                            radius="md"
                            disabled={bloqueado}
                            onClick={() => quitarDetalle(d.key)}
                          >
                            <IconMinus size={16} />
                          </ActionIcon>
                        </Table.Td>
                      </Table.Tr>
                    ))
                  )}
                </Table.Tbody>
              </Table>
            </Paper>
          </Stack>

          {/* PROMEDIOS FÍSICOS Y LEYES DE MEZCLA */}
          <Paper className="bg-zinc-900/80 border border-zinc-800 p-4 rounded-xl">
            <Stack gap="xs">
              <Group justify="space-between" align="center">
                <Text
                  fw={700}
                  fz="xs"
                  c="zinc.4"
                  className="uppercase tracking-wider"
                >
                  PROMEDIOS FÍSICOS Y LEYES DE MEZCLA
                </Text>
                <Button
                  color="amber"
                  variant="light"
                  size="xs"
                  radius="lg"
                  leftSection={<IconSparkles size={16} />}
                  onClick={() => setModalOptimizacionAbierto(true)}
                  disabled={bloqueado || detallesConLimite.length === 0}
                >
                  Mejor Combinación
                </Button>
              </Group>

              <Group justify="space-around" align="center" className="py-1">
                <Stack gap={2} align="center">
                  <Text fw={800} fz="1.4rem" className="text-blue-400">
                    {formatNumber(valoresEstimados.pesoHumedoTotal, 2)}
                  </Text>
                  <Text fz="xs" fw={700} c="zinc.4" className="uppercase">
                    PESO HÚMEDO (kg)
                  </Text>
                </Stack>

                <Stack gap={2} align="center">
                  <Text fw={800} fz="1.4rem" className="text-cyan-400">
                    {formatNumber(valoresEstimados.leyHumedad, 3)}%
                  </Text>
                  <Text fz="xs" fw={700} c="zinc.4" className="uppercase">
                    HUMEDAD %
                  </Text>
                </Stack>

                <Stack gap={2} align="center">
                  <Text fw={800} fz="1.4rem" className="text-emerald-400">
                    {formatNumber(valoresEstimados.pesoSecoTotal, 2)}
                  </Text>
                  <Text fz="xs" fw={700} c="zinc.4" className="uppercase">
                    PESO SECO (tms)
                  </Text>
                </Stack>

                <Stack gap={2} align="center">
                  <Text fw={800} fz="1.4rem" className="text-amber-400">
                    {formatNumber(valoresEstimados.leyOro, 4)}
                  </Text>
                  <Text fz="xs" fw={700} c="zinc.4" className="uppercase">
                    LEY AU (Oro)
                  </Text>
                </Stack>

                <Stack gap={2} align="center">
                  <Text fw={800} fz="1.4rem" className="text-zinc-300">
                    {formatNumber(valoresEstimados.leyPlata, 4)}
                  </Text>
                  <Text fz="xs" fw={700} c="zinc.4" className="uppercase">
                    LEY AG (Plata)
                  </Text>
                </Stack>

                <Stack gap={2} align="center">
                  <Text fw={800} fz="1.4rem" className="text-teal-400">
                    {formatNumber(valoresEstimados.leyRecuperacion, 2)}%
                  </Text>
                  <Text fz="xs" fw={700} c="zinc.4" className="uppercase">
                    RECUPERACIÓN %
                  </Text>
                </Stack>
              </Group>
            </Stack>
          </Paper>

          {MOSTRAR_VALORIZACION_ESTIMADA && (
            <Paper className="bg-zinc-900/80 border border-zinc-800 p-4 rounded-xl">
              <Group justify="space-between" gap="md">
                <NumberInput
                  label="Precio Oro ($/oz)"
                  value={precioOro}
                  onChange={(val) =>
                    setPrecioOro(typeof val === "number" ? val : 0)
                  }
                  min={0}
                  size="xs"
                  radius="lg"
                  classNames={fieldClasses}
                />
                <NumberInput
                  label="Precio Plata ($/oz)"
                  value={precioPlata}
                  onChange={(val) =>
                    setPrecioPlata(typeof val === "number" ? val : 0)
                  }
                  min={0}
                  size="xs"
                  radius="lg"
                  classNames={fieldClasses}
                />
              </Group>
            </Paper>
          )}

          {/* Observación y Notas */}
          <Group grow align="start">
            <Textarea
              label="Observación / Anotación"
              placeholder="Ingrese comentarios u observaciones del blending (opcional)"
              value={observacion}
              onChange={(e) => setObservacion(e.currentTarget.value)}
              disabled={bloqueado}
              rows={2}
              size="xs"
              radius="lg"
              classNames={fieldClasses}
            />
            <Textarea
              label="Notas internas"
              placeholder="Notas adicionales del blending (máx. 512 caracteres, opcional)"
              value={notas}
              onChange={(e) => setNotas(e.currentTarget.value)}
              disabled={bloqueado}
              maxLength={512}
              rows={2}
              size="xs"
              radius="lg"
              classNames={fieldClasses}
            />
          </Group>

          {/* Evidencias */}
          <MultiFilePicker
            label="Evidencias / Adjuntos del Blending"
            description="Imágenes o documentos adjuntos (PDF, JPG, PNG, etc.)"
            files={evidenciasFiles}
            onFilesChange={setEvidenciasFiles}
            existingFiles={evidenciasPersistidas}
            onRemoveExisting={(path) => quitarEvidenciaPersistida(path)}
            multiple
          />

          {/* Acciones */}
          <Group justify="end" gap="xs" mt="xs">
            <Button
              variant="default"
              size="xs"
              radius="lg"
              onClick={close}
              leftSection={<IconX size={14} />}
            >
              Cancelar
            </Button>
            <Button
              color="amber"
              size="xs"
              radius="lg"
              onClick={() => void submit()}
              loading={loading}
              disabled={!hayCambios || bloqueado}
              leftSection={<IconCheck size={14} />}
            >
              Guardar Cambios
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      <ModalMejorCombinacion
        opened={modalOptimizacionAbierto}
        close={() => setModalOptimizacionAbierto(false)}
        candidatos={candidatosOptimizacion}
        onAplicar={aplicarAsignacionesOptimizadas}
      />
    </>
  );
};

export default ModalEditarBlending;
