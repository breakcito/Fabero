import { useState, useEffect, useMemo } from "react";
import {
  Grid,
  Select,
  Button,
  Group,
  Stack,
  Text,
  Paper,
  Badge,
  Loader,
  Box,
  NumberInput,
  TextInput,
} from "@mantine/core";
import {
  IconPlus,
  IconFileText,
  IconBuildingBank,
  IconCheck,
  IconPaperclip,
  IconReceiptTax,
  IconUser,
} from "@tabler/icons-react";
import { AuxService } from "../../../../service/auxiliar.service";
import { useFormValorizacionCompra } from "../../hooks/useFormValorizacionCompra";
import { ModalAgregarLote } from "./modal-agregar-lote";
import { LoteDesgloseCard, agruparDetallesPorLote } from "./lote-desglose-card";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { CustomDatePicker } from "../../../../presentation/utils/date-picker-input";
import { CuentasBancariasGenerico } from "../../../../presentation/utils/cuentas-bancarias";
import { proveedorCuentasAdapter } from "../../../proveedores-mineros/service/cuentas-bancarias.adapter";
import type {
  CuentaBancariaResponse,
  ProveedorResponse,
} from "../../../proveedores-mineros/service/proveedores.responses";
import { EstadoBase } from "../../../../shared/enums/_generic/estado-base";
import type { ElementoQuimicoValorizacion } from "../../../../shared/enums/_generic/elemento-quimico-valorizacion";
import {
  MAX_ELEMENTOS_POR_PROPUESTA,
  MAX_LOTES_POR_PROPUESTA,
} from "../utils/valorizacion-limites.utils";
import { fmtMonedaUsd } from "../utils/valorizacion-grupo.utils";
import type {
  RES_ValorizacionCompra,
  RES_ValorizacionCompraDetalle,
} from "../../service/valorizacion-compra.responses";
import type { REQ_ValorizacionDetalleItem } from "../../service/valorizacion-compra.requests";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";

interface Props {
  opened: boolean;
  onClose: () => void;
  valorizacionEditar?: RES_ValorizacionCompra | null;
  onSuccess: (idGuardado?: number) => void;
}

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-zinc-500 transition-all h-9.5",
  label:
    "text-zinc-400 mb-1 font-medium text-xs ml-1 flex items-center gap-1.5",
};

const getProveedorId = (p: RES_Proveedor): number => {
  const conId = p as RES_Proveedor & { id?: number };
  return p.id_proveedor ?? conId.id ?? 0;
};

const getProveedorDoc = (p: RES_Proveedor): string => {
  const conRuc = p as RES_Proveedor & { ruc?: string };
  return p.documento || conRuc.ruc || "";
};

export const ModalFormValorizacionCompra = ({
  opened,
  onClose,
  valorizacionEditar,
  onSuccess,
}: Props) => {
  const isEdit = Boolean(valorizacionEditar);
  const [modalMotivoOpened, setModalMotivoOpened] = useState(false);
  const [modalCuentasOpened, setModalCuentasOpened] = useState(false);
  const [motivoEdicion, setMotivoEdicion] = useState("");
  const [loadingProveedores, setLoadingProveedores] = useState(false);
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [detalleEditando, setDetalleEditando] = useState<{
    req: REQ_ValorizacionDetalleItem;
    display: RES_ValorizacionCompraDetalle;
    index: number;
  } | null>(null);
  const [presetLote, setPresetLote] = useState<{
    idLoteMineral: number;
    elemento: ElementoQuimicoValorizacion;
  } | null>(null);

  const {
    loadingSubmit,
    loadingCatalogo,
    loadingContactos,
    idProveedor,
    setIdProveedor,
    idContactoProveedor,
    setIdContactoProveedor,
    contactosProveedor,
    contactoSeleccionado,
    idConcesion,
    setIdConcesion,
    detalles,
    concesiones,
    concesionSeleccionada,
    totalCuentasProveedor,
    recargarCuentasBancarias,
    totalSubtotal,
    evidencias,
    setEvidencias,
    evidenciasExistentes,
    setEvidenciasExistentes,
    fechaHoraValorizacion,
    setFechaHoraValorizacion,
    porcentajeIgv,
    setPorcentajeIgv,
    porcentajeDetraccion,
    setPorcentajeDetraccion,
    modalLoteOpened,
    setModalLoteOpened,
    handleAgregarDetalle,
    handleEditarDetalle,
    handleEliminarDetalle,
    validarFormulario,
    handleSubmit,
  } = useFormValorizacionCompra({
    opened,
    valorizacionEditar,
    onSuccess: (idGuardado?: number) => {
      onSuccess(idGuardado);
      onClose();
    },
  });

  const gruposLote = useMemo(
    () => agruparDetallesPorLote(detalles.map((d) => d.display)),
    [detalles],
  );

  const lotesUnicosCount = gruposLote.length;

  const proveedorEntity = useMemo<ProveedorResponse | null>(() => {
    if (!idProveedor) return null;
    const encontrado = proveedores.find(
      (p) => getProveedorId(p) === idProveedor,
    );
    return {
      id_proveedor: idProveedor,
      tipo_entidad: "juridica",
      dni: null,
      ruc: encontrado
        ? getProveedorDoc(encontrado)
        : (valorizacionEditar?.proveedor_ruc ?? null),
      razon_social:
        encontrado?.razon_social ??
        valorizacionEditar?.proveedor_nombre ??
        `Proveedor #${idProveedor}`,
      direccion: valorizacionEditar?.proveedor_direccion ?? null,
      telefono: null,
      correo: null,
      cantidad_cuentas_bancarias: totalCuentasProveedor,
      cantidad_contactos: contactosProveedor.length,
      cantidad_puntos_partida: 0,
      estado: EstadoBase.Activo,
    };
  }, [
    idProveedor,
    proveedores,
    valorizacionEditar,
    totalCuentasProveedor,
    contactosProveedor.length,
  ]);

  const handlePresionarGuardar = () => {
    if (!validarFormulario()) return;
    if (isEdit) {
      setMotivoEdicion("");
      setModalMotivoOpened(true);
    } else {
      void handleSubmit();
    }
  };

  const handleConfirmarMotivo = async () => {
    setModalMotivoOpened(false);
    await handleSubmit(motivoEdicion);
  };

  useEffect(() => {
    if (!opened) return;

    const cargarProv = async () => {
      setLoadingProveedores(true);
      try {
        if (valorizacionEditar) {
          const res = await AuxService.get_proveedores({
            estado: EstadoBase.Activo,
          });
          if (res.success && res.data) {
            setProveedores(res.data);
          }
        } else {
          const data = await AuxService.get_proveedores_valorizacion();
          setProveedores(data || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingProveedores(false);
      }
    };

    void cargarProv();
  }, [opened, valorizacionEditar]);

  const igvEstimado = totalSubtotal * (porcentajeIgv / 100);
  const detraccionEstimada =
    (totalSubtotal + igvEstimado) * (porcentajeDetraccion / 100);

  const modalTitle = (
    <Group gap="xs">
      <Text fw={700} fz="sm" c="white">
        {isEdit && valorizacionEditar
          ? `Editar Propuesta: N° ${valorizacionEditar.numero_correlativo} | ${valorizacionEditar.proveedor_nombre}`
          : "Nueva Propuesta de Compra"}
      </Text>
    </Group>
  );

  const modalHeaderRight = (
    <Group gap="md" wrap="nowrap" align="center">
      <Select
        placeholder={
          loadingProveedores ? "Cargando..." : "[Seleccione Proveedor]"
        }
        disabled={loadingProveedores || isEdit}
        rightSection={loadingProveedores ? <Loader size={16} /> : undefined}
        data={proveedores.map((p) => {
          const idVal = getProveedorId(p);
          const doc = getProveedorDoc(p);
          return {
            value: String(idVal),
            label: doc ? `${doc} - ${p.razon_social}` : p.razon_social,
          };
        })}
        value={idProveedor ? String(idProveedor) : null}
        onChange={(val) => setIdProveedor(val ? Number(val) : null)}
        searchable
        size="xs"
        radius="lg"
        w={260}
        classNames={{
          ...fieldClasses,
          label: "text-zinc-400 mb-1 font-medium text-[10px] ml-1",
          input: "h-8 text-xs",
        }}
        comboboxProps={{ withinPortal: true }}
      />
      <Group gap={6} wrap="nowrap" align="center">
        <Text fz={10} fw={600} c="zinc.400" tt="uppercase" lts="0.04em">
          Fecha Valorización:
        </Text>
        <CustomDatePicker
          value={fechaHoraValorizacion ?? undefined}
          onChange={(d) => {
            if (!d) {
              setFechaHoraValorizacion(null);
              return;
            }
            const pad = (n: number) => n.toString().padStart(2, "0");
            const now = new Date();
            const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
            setFechaHoraValorizacion(iso);
          }}
          placeholder="DD/MM/YYYY"
          style={{ width: 150 }}
        />
      </Group>
      <Badge
        color="yellow"
        variant="filled"
        size="lg"
        radius="lg"
        className="h-8 px-3 text-xs font-bold uppercase tracking-wide"
      >
        PROPUESTA
      </Badge>
    </Group>
  );

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={onClose}
        title={modalTitle}
        size="1500px"
        rightSection={modalHeaderRight}
        validateClose
      >
        <Stack gap="sm" mt="xs" pb="md">
          <button
            data-autofocus
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only opacity-0 w-0 h-0 p-0 m-0 pointer-events-none absolute -z-50"
          />

          <Grid gutter="sm" align="stretch">
            {/* Recuadro 1: Concesión, Contacto, Cuentas, Tributación y Evidencias */}
            <Grid.Col span={{ base: 12, md: 4, lg: 3.5 }}>
              <Paper
                p="sm"
                radius="md"
                bg="#18181b"
                className="border border-zinc-800 h-full flex flex-col justify-between"
              >
                <Stack gap="xs">
                  <Text
                    fw={700}
                    fz="xs"
                    c="amber.4"
                    className="flex items-center gap-1.5"
                  >
                    <IconBuildingBank size={15} /> Información Concesión
                  </Text>

                  <Select
                    label="Concesión:"
                    placeholder={
                      loadingCatalogo ? "Cargando..." : "[Seleccione Concesión]"
                    }
                    disabled={loadingCatalogo || !idProveedor}
                    rightSection={
                      loadingCatalogo ? <Loader size={16} /> : undefined
                    }
                    data={concesiones.map((c) => ({
                      value: String(c.id),
                      label: c.nombre,
                    }))}
                    value={idConcesion ? String(idConcesion) : null}
                    onChange={(val) => setIdConcesion(val ? Number(val) : null)}
                    searchable
                    size="xs"
                    radius="lg"
                    classNames={fieldClasses}
                  />

                  {concesionSeleccionada ? (
                    <Box
                      p="xs"
                      bg="#27272a"
                      className="rounded-lg border border-zinc-800 space-y-1"
                    >
                      <Group justify="space-between">
                        <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                          Código Único:
                        </Text>
                        <Badge color="cyan" variant="outline" size="xs">
                          {concesionSeleccionada.codigo_reinfo || "-"}
                        </Badge>
                      </Group>
                      <Group justify="space-between">
                        <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                          Procedencia:
                        </Text>
                        <Text fz={11} c="white" fw={600}>
                          {concesionSeleccionada.procedencia || "-"}
                        </Text>
                      </Group>
                    </Box>
                  ) : (
                    <Box
                      p="xs"
                      bg="#27272a"
                      className="rounded-lg border border-dashed border-zinc-800 text-center"
                    >
                      <Text fz={11} c="zinc.5">
                        Sin concesión seleccionada
                      </Text>
                    </Box>
                  )}

                  {/* Contacto del Proveedor */}
                  <Text
                    fw={700}
                    fz="xs"
                    c="amber.4"
                    className="flex items-center gap-1.5 mt-1"
                  >
                    <IconUser size={15} /> Contacto y Cuentas
                  </Text>

                  <Select
                    label="Contacto del Proveedor (Opcional):"
                    placeholder={
                      loadingContactos
                        ? "Cargando contactos..."
                        : !idProveedor
                          ? "[Seleccione primero un proveedor]"
                          : contactosProveedor.length === 0
                            ? "Sin contactos registrados"
                            : "[Seleccione Contacto]"
                    }
                    disabled={loadingContactos || !idProveedor}
                    rightSection={
                      loadingContactos ? <Loader size={16} /> : undefined
                    }
                    data={contactosProveedor.map((c) => ({
                      value: String(c.id),
                      label: c.telefono
                        ? `${c.nombre_completo} (${c.telefono})`
                        : c.nombre_completo,
                    }))}
                    value={
                      idContactoProveedor ? String(idContactoProveedor) : null
                    }
                    onChange={(val) =>
                      setIdContactoProveedor(val ? Number(val) : null)
                    }
                    searchable
                    clearable
                    size="xs"
                    radius="lg"
                    classNames={fieldClasses}
                  />

                  {contactoSeleccionado && (
                    <Box
                      p="xs"
                      bg="#27272a"
                      className="rounded-lg border border-zinc-800 space-y-0.5"
                    >
                      <Text fz={11} fw={600} c="white">
                        {contactoSeleccionado.nombre_completo}
                      </Text>
                      <Text fz={10} c="zinc.4" className="font-mono">
                        {contactoSeleccionado.telefono || "Sin teléfono"}
                        {contactoSeleccionado.correo
                          ? ` · ${contactoSeleccionado.correo}`
                          : ""}
                      </Text>
                    </Box>
                  )}

                  <Button
                    variant="light"
                    color="cyan"
                    size="xs"
                    radius="lg"
                    disabled={!idProveedor}
                    leftSection={<IconBuildingBank size={14} />}
                    onClick={() => setModalCuentasOpened(true)}
                  >
                    Cuentas bancarias del proveedor ({totalCuentasProveedor})
                  </Button>

                  <Text
                    fw={700}
                    fz="xs"
                    c="amber.4"
                    className="flex items-center gap-1.5 mt-1"
                  >
                    <IconReceiptTax size={15} /> Configuración Tributaria
                  </Text>

                  <Grid gutter="xs">
                    <Grid.Col span={6}>
                      <NumberInput
                        label="% IGV:"
                        placeholder="0.00"
                        value={porcentajeIgv}
                        onChange={(val) =>
                          setPorcentajeIgv(typeof val === "number" ? val : 0)
                        }
                        min={0}
                        max={100}
                        suffix=" %"
                        size="xs"
                        radius="lg"
                        classNames={fieldClasses}
                      />
                    </Grid.Col>
                    <Grid.Col span={6}>
                      <NumberInput
                        label="% Detracción:"
                        placeholder="0.00"
                        value={porcentajeDetraccion}
                        onChange={(val) =>
                          setPorcentajeDetraccion(
                            typeof val === "number" ? val : 0,
                          )
                        }
                        min={0}
                        max={100}
                        suffix=" %"
                        size="xs"
                        radius="lg"
                        classNames={fieldClasses}
                      />
                    </Grid.Col>
                  </Grid>

                  <Box
                    p="xs"
                    bg="#27272a"
                    className="rounded-lg border border-zinc-800 space-y-1 mt-1"
                  >
                    <Group justify="space-between" align="center">
                      <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                        IGV Estimado ({porcentajeIgv}%):
                      </Text>
                      <Text fz={11} fw={700} c="blue.3" className="font-mono">
                        {fmtMonedaUsd(igvEstimado)}
                      </Text>
                    </Group>
                    <Group justify="space-between" align="center">
                      <Text fz={10} c="zinc.4" tt="uppercase" fw={600}>
                        Detracción Estimada ({porcentajeDetraccion}%):
                      </Text>
                      <Text fz={11} fw={700} c="amber.3" className="font-mono">
                        {fmtMonedaUsd(detraccionEstimada)}
                      </Text>
                    </Group>
                  </Box>

                  <Box className="mt-1">
                    <Group gap="xs" mb={4}>
                      <IconPaperclip size={14} className="text-amber-400" />
                      <Text fw={700} fz="xs" c="amber.4">
                        Evidencias (
                        {evidencias.length + evidenciasExistentes.length})
                      </Text>
                    </Group>
                    <MultiFilePicker
                      files={evidencias}
                      onFilesChange={setEvidencias}
                      existingFiles={evidenciasExistentes}
                      onRemoveExisting={(path: string) =>
                        setEvidenciasExistentes((prev) =>
                          prev.filter((e) => e.path_relativo !== path),
                        )
                      }
                      label="Comprobantes / Evidencias (Opcional)"
                    />
                  </Box>
                </Stack>
              </Paper>
            </Grid.Col>

            {/* Recuadro 2: Desglose por lote estilo imprimible (Au + Ag -> Total/TMS y Total Lote) */}
            <Grid.Col span={{ base: 12, md: 8, lg: 8.5 }}>
              <Paper
                p="sm"
                radius="md"
                bg="#18181b"
                className="border border-zinc-800 h-full flex flex-col justify-between space-y-3"
              >
                <Stack gap="xs" className="flex-1 flex flex-col">
                  <Group justify="space-between" align="center">
                    <Group gap="xs">
                      <IconFileText size={16} className="text-amber-400" />
                      <Text fw={700} fz="xs" c="white">
                        Lotes Valorizados ({lotesUnicosCount}/
                        {MAX_LOTES_POR_PROPUESTA} lotes | {detalles.length}/
                        {MAX_ELEMENTOS_POR_PROPUESTA} ítems)
                      </Text>
                    </Group>
                    <Button
                      leftSection={<IconPlus size={16} />}
                      color="indigo"
                      size="xs"
                      radius="lg"
                      disabled={
                        !idProveedor ||
                        detalles.length >= MAX_ELEMENTOS_POR_PROPUESTA
                      }
                      onClick={() => {
                        setDetalleEditando(null);
                        setPresetLote(null);
                        setModalLoteOpened(true);
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white h-8 text-xs font-semibold"
                    >
                      Nuevo Lote
                    </Button>
                  </Group>

                  {gruposLote.length === 0 ? (
                    <Box
                      p="xl"
                      bg="#27272a"
                      className="rounded-lg border border-dashed border-zinc-800 text-center flex-1 flex flex-col justify-center items-center py-16"
                    >
                      <IconFileText size={28} className="text-zinc-600 mb-2" />
                      <Text fz="xs" c="zinc.4">
                        No hay lotes agregados a la valorización.
                      </Text>
                      <Text fz={11} c="zinc.5">
                        Haga clic en &quot;Nuevo Lote&quot; para comenzar a
                        valorar minerales.
                      </Text>
                    </Box>
                  ) : (
                    <Stack
                      gap="xs"
                      className="max-h-[58vh] overflow-y-auto pr-1 flex-1"
                    >
                      {gruposLote.map((grupo, gIdx) => (
                        <LoteDesgloseCard
                          key={grupo.idLoteMineral}
                          grupo={grupo}
                          numeroOrden={gIdx + 1}
                          editable
                          onEditItem={(index) => {
                            const target = detalles[index];
                            if (!target) return;
                            setPresetLote(null);
                            setDetalleEditando({
                              req: target.req,
                              display: target.display,
                              index,
                            });
                            setModalLoteOpened(true);
                          }}
                          onDeleteItem={(index) => handleEliminarDetalle(index)}
                          onAddElemento={(idLoteMineral, elemento) => {
                            setDetalleEditando(null);
                            setPresetLote({ idLoteMineral, elemento });
                            setModalLoteOpened(true);
                          }}
                        />
                      ))}
                    </Stack>
                  )}
                </Stack>

                {/* Footer Total General */}
                <Group
                  justify="space-between"
                  align="center"
                  pt="xs"
                  className="border-t border-zinc-800"
                  wrap="wrap"
                  gap="xs"
                >
                  <Text fz="xs" c="zinc.4">
                    Lotes únicos:{" "}
                    <span className="text-white font-semibold">
                      {lotesUnicosCount} / {MAX_LOTES_POR_PROPUESTA}
                    </span>{" "}
                    <span className="text-zinc-500">
                      ({detalles.length} / {MAX_ELEMENTOS_POR_PROPUESTA} ítems)
                    </span>
                  </Text>
                  <Group gap={6} align="center" wrap="nowrap">
                    <Text fz={10} c="zinc.5" tt="uppercase" fw={700}>
                      Total Valorización:
                    </Text>
                    <Text fz="sm" fw={800} c="emerald.4" className="font-mono">
                      {fmtMonedaUsd(totalSubtotal)}
                    </Text>
                  </Group>
                </Group>
              </Paper>
            </Grid.Col>
          </Grid>

          {/* Botones de Acción Formulario */}
          <Group justify="end" gap="xs" mt="xs">
            <Button
              variant="subtle"
              color="gray"
              onClick={onClose}
              disabled={loadingSubmit}
              radius="lg"
              size="xs"
            >
              Cancelar
            </Button>
            <Button
              color="indigo"
              onClick={handlePresionarGuardar}
              loading={loadingSubmit}
              disabled={loadingSubmit || !idProveedor || detalles.length === 0}
              radius="lg"
              size="xs"
              leftSection={<IconCheck size={16} />}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 px-6"
            >
              {isEdit ? "Guardar Propuesta" : "Crear Propuesta"}
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      {/* Modal Motivo de Edición */}
      <ModalEstandar
        opened={modalMotivoOpened}
        close={() => setModalMotivoOpened(false)}
        title="Motivo de la Modificación"
        size="sm"
        validateClose
      >
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            Ingrese un motivo u observación para esta modificación (Opcional).
            Si lo deja en blanco, se guardará con la descripción por defecto.
          </Text>
          <TextInput
            label="Motivo o Justificación del Cambio"
            placeholder="Ej: Actualización de contacto / ajuste de parámetros..."
            value={motivoEdicion}
            onChange={(e) => setMotivoEdicion(e.currentTarget.value)}
            size="xs"
            radius="lg"
            classNames={fieldClasses}
            data-autofocus
          />
          <Group justify="end" gap="xs" mt="xs">
            <Button
              variant="subtle"
              color="gray"
              onClick={() => setModalMotivoOpened(false)}
              size="xs"
              radius="lg"
            >
              Cancelar
            </Button>
            <Button
              color="indigo"
              onClick={() => void handleConfirmarMotivo()}
              loading={loadingSubmit}
              size="xs"
              radius="lg"
              leftSection={<IconCheck size={14} />}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Confirmar y Guardar
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      {/* Modal compacto de Cuentas Bancarias del Proveedor */}
      <ModalEstandar
        opened={modalCuentasOpened}
        close={() => {
          setModalCuentasOpened(false);
          void recargarCuentasBancarias();
        }}
        title={
          <Group gap="xs">
            <IconBuildingBank size={18} className="text-cyan-400" />
            <Text fw={700} fz="sm" c="white">
              Cuentas Bancarias — {proveedorEntity?.razon_social ?? "Proveedor"}
            </Text>
          </Group>
        }
        size="xl"
        validateClose
      >
        {proveedorEntity && (
          <CuentasBancariasGenerico<CuentaBancariaResponse, ProveedorResponse>
            entity={proveedorEntity}
            adapter={proveedorCuentasAdapter}
            onCuentasCountChange={() => {
              void recargarCuentasBancarias();
            }}
          />
        )}
      </ModalEstandar>

      {/* Modal Agregar / Editar Lote */}
      <ModalAgregarLote
        opened={modalLoteOpened}
        onClose={() => {
          setModalLoteOpened(false);
          setDetalleEditando(null);
          setPresetLote(null);
        }}
        idProveedor={idProveedor}
        idValorizacionEdicion={valorizacionEditar?.id}
        existingDetalles={detalles.map((d) => ({
          id_lote_mineral: d.req.id_lote_mineral,
          elemento_quimico: d.req.elemento_quimico,
        }))}
        detalleEditar={detalleEditando}
        presetLote={presetLote}
        onAgregarLote={handleAgregarDetalle}
        onEditarLote={handleEditarDetalle}
        fechaHoraValorizacion={fechaHoraValorizacion}
      />
    </>
  );
};
