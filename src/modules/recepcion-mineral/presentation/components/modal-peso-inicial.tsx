import { useState, useEffect } from "react";
import { Select, TextInput, Textarea, Button, ActionIcon, Tooltip, Stack, Grid, Loader, Group, Text } from "@mantine/core";
import { IconWeight, IconUserPlus, IconFileText } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CampoPesoBalanza } from "../../../../presentation/utils/campo-peso-balanza";
import { MultiFilePicker } from "../../../../presentation/utils/archivo/multifile-picker";
import { RegistroProveedorMineroSimple } from "../../../../presentation/utils/registro-proveedor-minero-simple";
import { AuxService } from "../../../../service/auxiliar.service";
import { ProveedoresService } from "../../../proveedores-mineros/service/proveedores.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import type { RES_LoteMineral } from "../../service/recepcion-mineral.responses";
import type { DTO_PesoInicial } from "../../service/recepcion-mineral.requests";
import {
  opcionesProveedor,
  resolverProveedorInicial,
} from "../utils/proveedores-sugeridos";
import { useNotify } from "../../../../hooks/useNotify";

interface PuntoGuiaOption {
  value: string;
  label: string;
}

interface Props {
  lote: RES_LoteMineral;
  onCancel: () => void;
  onSubmit: (loteId: number, dto: DTO_PesoInicial) => Promise<void>;
  /**
   * ID alternativo para usar al llamar onSubmit (ej. id de la partición).
   */
  targetIdOverride?: number;
  /** Cliente de la recepción cuando es Otros Servicios (para listar sus puntos_guia). */
  idClienteDefault?: number | null;
  /** Guías ya registradas en la unidad (prefill opcional). */
  guiaRemitenteInicial?: string | null;
  guiaTransportistaInicial?: string | null;
}

export const ModalPesoInicial = ({
  lote,
  onCancel,
  onSubmit,
  targetIdOverride,
  idClienteDefault = null,
  guiaRemitenteInicial = null,
  guiaTransportistaInicial = null,
}: Props) => {
  const { notifyError } = useNotify();

  const proveedoresSugeridos = lote.proveedores_recepcion ?? [];
  const idProveedorCarga = lote.id_proveedor_minero ?? null;
  const idProveedorUnidad = lote.id_proveedor_minero_recepcion ?? null;
  const idProveedorSugerido =
    lote.proveedores_recepcion?.[0]?.id_proveedor ?? null;
  const [idProveedor, setIdProveedor] = useState<string | null>(
    resolverProveedorInicial(
      idProveedorCarga,
      idProveedorUnidad,
      idProveedorSugerido,
    ),
  );
  const [idPuntoOrigen, setIdPuntoOrigen] = useState<string | null>(
    lote.id_punto_origen ? String(lote.id_punto_origen) : null,
  );
  const [contacto, setContacto] = useState<string>(
    lote.numero_contacto ?? "",
  );
  const [guiaRemitente, setGuiaRemitente] = useState<string>(guiaRemitenteInicial ?? "");
  const [guiaTransportista, setGuiaTransportista] = useState<string>(guiaTransportistaInicial ?? "");
  const [pesoInicial, setPesoInicial] = useState<string>("");
  const [observaciones, setObservaciones] = useState<string>(lote.observaciones ?? "");
  const [evidencias, setEvidencias] = useState<File[]>([]);

  // Catálogos
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [puntosOrigen, setPuntosOrigen] = useState<PuntoGuiaOption[]>([]);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);
  const [loadingPuntos, setLoadingPuntos] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Sub-Modal
  const [openProveedorModal, setOpenProveedorModal] = useState(false);

  useEffect(() => {
    const fetchCatalogos = async () => {
      setLoadingCatalogos(true);
      try {
        const resProv = await AuxService.get_proveedores();
        setProveedores(resProv.data || []);
      } catch (e) {
        console.error("Error al cargar proveedores en pesaje inicial", e);
      } finally {
        setLoadingCatalogos(false);
      }
    };
    void fetchCatalogos();
  }, []);

  useEffect(() => {
    let cancelado = false;
    const cargarPuntos = async () => {
      if (idProveedor) {
        setLoadingPuntos(true);
        try {
          const puntos = await ProveedoresService.getPuntosPartidaProveedor(Number(idProveedor));
          if (cancelado) return;
          setPuntosOrigen(
            (puntos ?? [])
              .filter((pt) => pt.estado !== "Eliminado" && pt.estado !== "Inactivo")
              .map((pt) => ({
                value: String(pt.id),
                label: [pt.direccion, pt.distrito, pt.provincia].filter(Boolean).join(" — "),
              })),
          );
        } catch (e) {
          console.error("Error al cargar puntos de partida del proveedor", e);
          if (!cancelado) setPuntosOrigen([]);
        } finally {
          if (!cancelado) setLoadingPuntos(false);
        }
        return;
      }

      if (idClienteDefault) {
        setLoadingPuntos(true);
        try {
          const puntos = await PlantasDestinoService.getPuntosLlegada(idClienteDefault);
          if (cancelado) return;
          setPuntosOrigen(
            (puntos ?? [])
              .filter((pt) => pt.estado !== "Eliminado" && pt.estado !== "Inactivo")
              .map((pt) => ({
                value: String(pt.id),
                label: [pt.direccion, pt.distrito, pt.provincia].filter(Boolean).join(" — "),
              })),
          );
        } catch (e) {
          console.error("Error al cargar puntos guía del cliente", e);
          if (!cancelado) setPuntosOrigen([]);
        } finally {
          if (!cancelado) setLoadingPuntos(false);
        }
        return;
      }

      setPuntosOrigen([]);
    };

    void cargarPuntos();
    return () => {
      cancelado = true;
    };
  }, [idProveedor, idClienteDefault]);

  useEffect(() => {
    setObservaciones(lote.observaciones ?? "");
  }, [lote.observaciones]);

  useEffect(() => {
    setIdProveedor(
      resolverProveedorInicial(
        idProveedorCarga,
        idProveedorUnidad,
        idProveedorSugerido,
      ),
    );
  }, [idProveedorCarga, idProveedorUnidad, idProveedorSugerido]);

  const handleProveedorChange = (val: string | null) => {
    setIdProveedor(val);
    setIdPuntoOrigen(null);
    if (val) {
      const p = proveedores.find((x) => String(x.id_proveedor) === val);
      setContacto(p?.telefono ?? "");
    } else {
      setContacto("");
    }
  };

  const handleConfirmar = async () => {
    if (!pesoInicial || isNaN(Number(pesoInicial)) || Number(pesoInicial) <= 0) {
      notifyError("Debe ingresar un peso inicial válido y mayor a cero.");
      return;
    }

    setSubmitting(true);
    try {
      const dto: DTO_PesoInicial = {
        id_proveedor_minero: idProveedor ? Number(idProveedor) : null,
        id_punto_origen: idPuntoOrigen ? Number(idPuntoOrigen) : null,
        numero_contacto: contacto,
        peso_inicial: Number(pesoInicial),
        observaciones: observaciones.trim() ? observaciones.trim() : null,
        guia_remitente: guiaRemitente.trim() ? guiaRemitente.trim() : null,
        guia_transportista: guiaTransportista.trim() ? guiaTransportista.trim() : null,
        evidencias,
      };

      await onSubmit(targetIdOverride ?? lote.id, dto);
      onCancel();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreatedProveedor = (nuevo: RES_Proveedor) => {
    setProveedores((prev) => {
      const sinDuplicado = prev.filter((p) => p.id_proveedor !== nuevo.id_proveedor);
      return [nuevo, ...sinDuplicado];
    });
    setIdProveedor(String(nuevo.id_proveedor));
    setIdPuntoOrigen(null);
    if (nuevo.telefono) {
      setContacto(nuevo.telefono);
    }
    setOpenProveedorModal(false);
  };

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
    label: "text-zinc-300 font-semibold text-xs mb-1.5",
  };

  const sinEntidadParaPuntos = !idProveedor && !idClienteDefault;

  return (
    <>
      <Stack
        gap="md"
        className="max-h-[80vh] overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        <Grid gutter="md">
          {/* Fila 1: Proveedor Minero */}
          <Grid.Col span={12}>
            <Group gap="xs" align="flex-end" wrap="nowrap">
              <Select
                label="Proveedor Minero:"
                placeholder={loadingCatalogos ? "Cargando..." : "Seleccione proveedor"}
                searchable
                clearable
                size="xs"
                radius="lg"
                disabled={loadingCatalogos}
                rightSection={loadingCatalogos ? <Loader size={16} /> : undefined}
                data={opcionesProveedor(proveedores, proveedoresSugeridos)}
                value={idProveedor}
                onChange={handleProveedorChange}
                comboboxProps={{ withinPortal: true }}
                classNames={fieldClasses}
                className="flex-1"
              />
              <Tooltip label="Registrar Proveedor Minero" withArrow>
                <ActionIcon
                  type="button"
                  variant="filled"
                  color="indigo"
                  radius="lg"
                  size="md"
                  onClick={() => setOpenProveedorModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                >
                  <IconUserPlus size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Grid.Col>

          {/* Fila 2: N° Contacto | Punto de Origen */}
          <Grid.Col span={{ base: 12, md: 5 }}>
            <TextInput
              label="N° Contacto:"
              placeholder="Teléfono del proveedor"
              type="tel"
              inputMode="tel"
              maxLength={20}
              size="xs"
              radius="lg"
              value={contacto}
              onChange={(e) => {
                setContacto(e.target.value.replace(/[^0-9+\-\s()]/g, ""));
              }}
              classNames={fieldClasses}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 7 }}>
            <Select
              label="Punto de Origen (opcional):"
              placeholder={
                loadingPuntos
                  ? "Cargando..."
                  : sinEntidadParaPuntos
                    ? "Seleccione proveedor primero"
                    : puntosOrigen.length === 0
                      ? "Sin puntos registrados"
                      : "Seleccione punto de partida"
              }
              searchable
              clearable
              size="xs"
              radius="lg"
              disabled={loadingPuntos || sinEntidadParaPuntos}
              rightSection={loadingPuntos ? <Loader size={16} /> : undefined}
              data={puntosOrigen}
              value={idPuntoOrigen}
              onChange={setIdPuntoOrigen}
              nothingFoundMessage="Sin puntos registrados"
              comboboxProps={{ withinPortal: true }}
              classNames={fieldClasses}
            />
          </Grid.Col>

          {/* Fila 3: Guías opcionales (registro progresivo) */}
          <Grid.Col span={12}>
            <div className="bg-zinc-900/30 border border-zinc-800/80 p-3 rounded-xl space-y-2">
              <Group gap={6}>
                <IconFileText size={14} className="text-indigo-400" />
                <Text size="xs" fw={600} c="zinc.3">
                  Guías de Entrada (opcional)
                </Text>
              </Group>
              <Grid gutter="xs">
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <TextInput
                    label="Guía Remitente:"
                    placeholder="Ej. T001-00001234"
                    size="xs"
                    radius="lg"
                    value={guiaRemitente}
                    onChange={(e) => setGuiaRemitente(e.currentTarget.value.toUpperCase())}
                    classNames={fieldClasses}
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <TextInput
                    label="Guía Transportista:"
                    placeholder="Ej. V001-00005678"
                    size="xs"
                    radius="lg"
                    value={guiaTransportista}
                    onChange={(e) => setGuiaTransportista(e.currentTarget.value.toUpperCase())}
                    classNames={fieldClasses}
                  />
                </Grid.Col>
              </Grid>
            </div>
          </Grid.Col>

          {/* Fila inferior */}
          <Grid.Col span={12}>
            <Stack gap="md">
              <CampoPesoBalanza
                label="Peso Inicial (Kg):"
                valor={pesoInicial}
                onChange={setPesoInicial}
                placeholder="Ingrese peso inicial en Kilos"
              />

              <Textarea
                label="Observaciones:"
                placeholder="Observaciones adicionales del lote / pesaje (opcional)"
                value={observaciones}
                onChange={(e) => setObservaciones(e.currentTarget.value)}
                minRows={2}
                maxRows={4}
                autosize
                size="xs"
                radius="lg"
                classNames={fieldClasses}
              />

              <div className="bg-zinc-900/30 border border-zinc-800/80 p-4 rounded-2xl">
                <MultiFilePicker
                  files={evidencias}
                  onFilesChange={setEvidencias}
                  label="Evidencias de Pesaje Inicial"
                  description="Adjunte imágenes del ingreso de balanza inicial"
                />
              </div>
            </Stack>
          </Grid.Col>
        </Grid>

        {/* Botones de acción */}
        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-zinc-800">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            radius="lg"
            onClick={onCancel}
            disabled={submitting}
            classNames={{ root: "text-zinc-400 hover:bg-zinc-800" }}
          >
            Cerrar
          </Button>
          <Button
            size="xs"
            radius="lg"
            loading={submitting}
            onClick={handleConfirmar}
            leftSection={<IconWeight size={16} />}
            className="bg-yellow-500 hover:bg-yellow-600 text-zinc-950 font-bold shadow-lg shadow-yellow-900/20"
          >
            Confirmar
          </Button>
        </div>
      </Stack>

      <ModalEstandar
        opened={openProveedorModal}
        close={() => setOpenProveedorModal(false)}
        title="Registrar Nuevo Proveedor Minero"
        size="lg"
        validateClose
      >
        <RegistroProveedorMineroSimple
          onCancel={() => setOpenProveedorModal(false)}
          onSuccess={handleCreatedProveedor}
        />
      </ModalEstandar>
    </>
  );
};
