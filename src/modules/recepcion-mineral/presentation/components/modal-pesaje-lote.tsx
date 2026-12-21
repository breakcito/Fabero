import { useState, useEffect } from "react";
import {
  ActionIcon,
  Button,
  Divider,
  FileInput,
  Grid,
  Group,
  Loader,
  Pill,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconPlus, IconUpload, IconUserPlus } from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { CampoPesoBalanza } from "../../../../presentation/utils/campo-peso-balanza";
import { RegistroProveedorMineroSimple } from "../../../../presentation/utils/registro-proveedor-minero-simple";
import { RegistroPuntoOrigenForm } from "../../../programar-recepcion/presentation/components/registro-punto-origen-form";
import { AuxService } from "../../../../service/auxiliar.service";
import { ProveedoresService } from "../../../proveedores-mineros/service/proveedores.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import type { RES_PuntoPartidaProveedor } from "../../../proveedores-mineros/service/proveedores.responses";
import type { IGuiaRecepcion } from "../../../../shared/interfaces/guia-recepcion";
import type { RES_LoteMineral } from "../../service/recepcion-mineral.responses";
import type {
  DTO_PesoFinal,
  DTO_PesoInicial,
} from "../../service/recepcion-mineral.requests";
import {
  opcionesProveedor,
  resolverProveedorInicial,
} from "../utils/proveedores-sugeridos";
import { useNotify } from "../../../../hooks/useNotify";

interface PuntoGuiaOption {
  value: string;
  label: string;
}

interface BaseProps {
  lote: RES_LoteMineral;
  onCancel: () => void;
  /** ID alternativo al llamar onSubmit (ej. id de la partición). */
  targetIdOverride?: number;
  /** Cliente de la recepción cuando es Otros Servicios (para listar sus puntos_guia). */
  idClienteDefault?: number | null;
  /** Guías de la recepción de unidad para precargar punto de origen y números por proveedor/cliente. */
  guiasUnidad?: IGuiaRecepcion[];
  /** Guías ya registradas en la unidad (prefill opcional). */
  guiaRemitenteInicial?: string | null;
  guiaTransportistaInicial?: string | null;
}

const buscarGuiaEntrada = (
  guias: IGuiaRecepcion[],
  idProveedor: number | null,
  idCliente: number | null,
): IGuiaRecepcion | null => {
  const entradas = guias.filter((g) => !g.momento || g.momento === "Entrada");
  if (entradas.length === 0) return null;

  if (idProveedor !== null) {
    const exacta = entradas.find(
      (g) =>
        g.id_proveedor_emisor === idProveedor || g.id_proveedor === idProveedor,
    );
    if (exacta) return exacta;
  }

  if (idCliente !== null) {
    const exactaCliente = entradas.find(
      (g) => g.id_cliente_emisor === idCliente,
    );
    if (exactaCliente) return exactaCliente;
  }

  return null;
};

type ModalPesajeLoteProps =
  | (BaseProps & {
      modo: "inicial";
      onSubmit: (loteId: number, dto: DTO_PesoInicial) => Promise<void>;
    })
  | (BaseProps & {
      modo: "final";
      onSubmit: (loteId: number, dto: DTO_PesoFinal) => Promise<void>;
    });

export const ModalPesajeLote = (props: ModalPesajeLoteProps) => {
  const {
    modo,
    lote,
    onCancel,
    targetIdOverride,
    idClienteDefault = null,
    guiasUnidad = [],
  } = props;
  const esFinal = modo === "final";

  const { notifyError } = useNotify();

  const proveedoresSugeridos = lote.proveedores_recepcion ?? [];
  const idProveedorCarga = lote.id_proveedor_minero ?? null;
  const idProveedorUnidad = lote.id_proveedor_minero_recepcion ?? null;
  const idProveedorSugerido =
    lote.proveedores_recepcion?.[0]?.id_proveedor ?? null;

  const proveedorInicialStr = resolverProveedorInicial(
    idProveedorCarga,
    idProveedorUnidad,
    idProveedorSugerido,
  );
  const guiaInicial = buscarGuiaEntrada(
    guiasUnidad,
    proveedorInicialStr ? Number(proveedorInicialStr) : null,
    idClienteDefault,
  );

  const [idProveedor, setIdProveedor] = useState<string | null>(
    proveedorInicialStr,
  );
  const [idPuntoOrigen, setIdPuntoOrigen] = useState<string | null>(
    guiaInicial?.id_punto_origen ? String(guiaInicial.id_punto_origen) : null,
  );
  const [contacto, setContacto] = useState<string>(
    guiaInicial?.numero_contacto ?? "",
  );
  const [guiaRemitente, setGuiaRemitente] = useState<string>(
    guiaInicial?.guia_remitente ?? "",
  );
  const [guiaTransportista, setGuiaTransportista] = useState<string>(
    guiaInicial?.guia_transportista ?? "",
  );
  const [pesoInicial, setPesoInicial] = useState<string>(
    esFinal && lote.peso_inicial && lote.peso_inicial > 0
      ? String(lote.peso_inicial)
      : "",
  );
  const [pesoFinal, setPesoFinal] = useState<string>(
    esFinal && lote.peso_final && lote.peso_final > 0
      ? String(lote.peso_final)
      : "",
  );
  const [observaciones, setObservaciones] = useState<string>(
    lote.observaciones ?? "",
  );
  const [evidencias, setEvidencias] = useState<File[]>([]);

  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [puntosOrigen, setPuntosOrigen] = useState<PuntoGuiaOption[]>([]);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);
  const [loadingPuntos, setLoadingPuntos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [openProveedorModal, setOpenProveedorModal] = useState(false);
  const [openPuntoOrigenModal, setOpenPuntoOrigenModal] = useState(false);

  useEffect(() => {
    const fetchCatalogos = async () => {
      setLoadingCatalogos(true);
      try {
        const resProv = await AuxService.get_proveedores();
        setProveedores(resProv.data || []);
      } catch (e) {
        console.error("Error al cargar proveedores en pesaje", e);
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
          const puntos = await ProveedoresService.getPuntosPartidaProveedor(
            Number(idProveedor),
          );
          if (cancelado) return;
          setPuntosOrigen(
            (puntos ?? [])
              .filter(
                (pt) => pt.estado !== "Eliminado" && pt.estado !== "Inactivo",
              )
              .map((pt) => ({
                value: String(pt.id),
                label: [pt.direccion, pt.distrito, pt.provincia]
                  .filter(Boolean)
                  .join(" — "),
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
          const puntos =
            await PlantasDestinoService.getPuntosLlegada(idClienteDefault);
          if (cancelado) return;
          setPuntosOrigen(
            (puntos ?? [])
              .filter(
                (pt) => pt.estado !== "Eliminado" && pt.estado !== "Inactivo",
              )
              .map((pt) => ({
                value: String(pt.id),
                label: [pt.direccion, pt.distrito, pt.provincia]
                  .filter(Boolean)
                  .join(" — "),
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
    const guia = buscarGuiaEntrada(
      guiasUnidad,
      val ? Number(val) : null,
      idClienteDefault,
    );
    setIdPuntoOrigen(
      guia?.id_punto_origen ? String(guia.id_punto_origen) : null,
    );
    setGuiaRemitente(guia?.guia_remitente ?? "");
    setGuiaTransportista(guia?.guia_transportista ?? "");
    setContacto(guia?.numero_contacto ?? "");
  };

  const handlePuntoOrigenCreado = (nuevo: RES_PuntoPartidaProveedor) => {
    const label = [nuevo.direccion, nuevo.distrito, nuevo.provincia]
      .filter(Boolean)
      .join(" — ");
    const value = String(nuevo.id);
    setPuntosOrigen((prev) =>
      prev.some((p) => p.value === value) ? prev : [{ value, label }, ...prev],
    );
    setIdPuntoOrigen(value);
    setOpenPuntoOrigenModal(false);
  };

  const handleCreatedProveedor = (nuevo: RES_Proveedor) => {
    setProveedores((prev) => {
      const sinDuplicado = prev.filter(
        (p) => p.id_proveedor !== nuevo.id_proveedor,
      );
      return [nuevo, ...sinDuplicado];
    });
    setIdProveedor(String(nuevo.id_proveedor));
    setIdPuntoOrigen(null);
    if (nuevo.telefono) {
      setContacto(nuevo.telefono);
    }
    setOpenProveedorModal(false);
  };

  const handleEvidenciasChange = (nuevos: File[]) => {
    if (nuevos.length === 0) {
      setEvidencias([]);
      return;
    }
    setEvidencias((prev) => {
      const claves = new Set(
        prev.map((f) => `${f.name}-${f.size}-${f.lastModified}`),
      );
      const agregados = nuevos.filter(
        (f) => !claves.has(`${f.name}-${f.size}-${f.lastModified}`),
      );
      return [...prev, ...agregados];
    });
  };

  const quitarEvidencia = (idx: number) => {
    setEvidencias((prev) => prev.filter((_, i) => i !== idx));
  };

  const pesoBruto = pesoInicial ? Number(pesoInicial) : 0;
  const tara = pesoFinal ? Number(pesoFinal) : 0;
  const pesoNeto = pesoBruto - tara;

  const handleConfirmar = async () => {
    if (!pesoInicial || isNaN(pesoBruto) || pesoBruto <= 0) {
      notifyError("Debe ingresar un peso inicial válido y mayor a cero.");
      return;
    }

    if (props.modo === "final") {
      if (!pesoFinal || isNaN(tara) || tara <= 0) {
        notifyError("Debe ingresar un peso final (tara) válido.");
        return;
      }
      if (tara >= pesoBruto) {
        notifyError(
          "El peso final (tara) no puede ser mayor o igual al peso inicial (bruto).",
        );
        return;
      }
    }

    const baseDto = {
      id_proveedor_minero: idProveedor ? Number(idProveedor) : null,
      id_punto_origen: idPuntoOrigen ? Number(idPuntoOrigen) : null,
      numero_contacto: contacto,
      peso_inicial: pesoBruto,
      observaciones: observaciones.trim() ? observaciones.trim() : null,
      guia_remitente: guiaRemitente.trim() ? guiaRemitente.trim() : null,
      guia_transportista: guiaTransportista.trim()
        ? guiaTransportista.trim()
        : null,
      evidencias,
    };

    setSubmitting(true);
    try {
      const targetId = targetIdOverride ?? lote.id;
      if (props.modo === "inicial") {
        await props.onSubmit(targetId, baseDto);
      } else {
        await props.onSubmit(targetId, {
          ...baseDto,
          peso_final: tara,
        });
      }
      onCancel();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const sinEntidadParaPuntos = !idProveedor && !idClienteDefault;

  return (
    <>
      <ScrollArea.Autosize mah="78vh" type="auto" offsetScrollbars>
        <Stack gap="sm">
          <Grid gutter="sm">
            <Grid.Col span={12}>
              <Group gap="xs" align="flex-end" wrap="nowrap">
                <Select
                  label="Proveedor Minero"
                  placeholder={
                    loadingCatalogos ? "Cargando..." : "Seleccione proveedor"
                  }
                  searchable
                  clearable
                  size="xs"
                  radius="lg"
                  flex={1}
                  disabled={loadingCatalogos}
                  rightSection={
                    loadingCatalogos ? <Loader size={14} /> : undefined
                  }
                  data={opcionesProveedor(proveedores, proveedoresSugeridos)}
                  value={idProveedor}
                  onChange={handleProveedorChange}
                  comboboxProps={{ withinPortal: true }}
                />
                <Tooltip label="Registrar Proveedor Minero" withArrow>
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="indigo"
                    radius="lg"
                    size="md"
                    onClick={() => setOpenProveedorModal(true)}
                  >
                    <IconUserPlus size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 5 }}>
              <TextInput
                label="N° Contacto"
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
              />
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 7 }}>
              <Group gap="xs" align="flex-end" wrap="nowrap">
                <Select
                  label="Punto de Origen (opcional)"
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
                  flex={1}
                  disabled={loadingPuntos || sinEntidadParaPuntos}
                  rightSection={
                    loadingPuntos ? <Loader size={14} /> : undefined
                  }
                  data={puntosOrigen}
                  value={idPuntoOrigen}
                  onChange={setIdPuntoOrigen}
                  nothingFoundMessage="Sin puntos registrados"
                  comboboxProps={{ withinPortal: true }}
                />
                <Tooltip
                  label={
                    idProveedor
                      ? "Registrar nuevo punto de origen"
                      : "Seleccione un proveedor primero"
                  }
                  withArrow
                >
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="indigo"
                    radius="lg"
                    size="md"
                    disabled={!idProveedor}
                    onClick={() => setOpenPuntoOrigenModal(true)}
                  >
                    <IconPlus size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Grid.Col>

            <Grid.Col span={12}>
              <Stack gap="xs">
                <Grid gutter="xs">
                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <TextInput
                      label="Guía Remitente"
                      placeholder="Ej. T001-00001234"
                      size="xs"
                      radius="lg"
                      value={guiaRemitente}
                      onChange={(e) =>
                        setGuiaRemitente(e.currentTarget.value.toUpperCase())
                      }
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 12, sm: 6 }}>
                    <TextInput
                      label="Guía Transportista"
                      placeholder="Ej. V001-00005678"
                      size="xs"
                      radius="lg"
                      value={guiaTransportista}
                      onChange={(e) =>
                        setGuiaTransportista(
                          e.currentTarget.value.toUpperCase(),
                        )
                      }
                    />
                  </Grid.Col>
                </Grid>
              </Stack>
            </Grid.Col>

            <Grid.Col span={12}>
              <Stack gap="sm">
                {esFinal ? (
                  <>
                    <TextInput
                      label="Peso Inicial (Kg)"
                      placeholder="Ingrese peso inicial en Kilos"
                      value={pesoInicial}
                      onChange={(e) =>
                        setPesoInicial(
                          e.currentTarget.value.replace(/[^\d.]/g, ""),
                        )
                      }
                      size="xs"
                      radius="lg"
                      required
                      disabled
                      styles={{
                        input: { textAlign: "center", fontWeight: 700 },
                      }}
                      classNames={{
                        input: "!text-sm !font-bold !text-white !opacity-100",
                      }}
                    />

                    <CampoPesoBalanza
                      label="Peso Final (Kg):"
                      valor={pesoFinal}
                      onChange={setPesoFinal}
                      placeholder="Ingrese tara en Kilos"
                    />

                    <Group justify="space-between" align="center">
                      <Text size="xs" fw={700} tt="uppercase" c="teal">
                        Peso Neto (Kg)
                      </Text>
                      <Text size="lg" fw={900} c="teal">
                        {Math.max(0, pesoNeto).toLocaleString(undefined, {
                          maximumFractionDigits: 3,
                        })}
                      </Text>
                    </Group>
                  </>
                ) : (
                  <CampoPesoBalanza
                    label="Peso Inicial (Kg):"
                    valor={pesoInicial}
                    onChange={setPesoInicial}
                    placeholder="Ingrese peso inicial en Kilos"
                  />
                )}

                <Textarea
                  label="Observaciones"
                  placeholder="Observaciones adicionales del lote / pesaje (opcional)"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.currentTarget.value)}
                  minRows={2}
                  maxRows={4}
                  autosize
                  size="xs"
                  radius="lg"
                />

                <Stack gap={6}>
                  <FileInput
                    label={esFinal ? "Evidencias" : "Evidencias"}
                    placeholder="Seleccionar archivos..."
                    multiple
                    clearable
                    accept="image/*,application/pdf"
                    size="xs"
                    radius="lg"
                    leftSection={<IconUpload size={14} />}
                    value={evidencias}
                    onChange={handleEvidenciasChange}
                  />
                  {evidencias.length > 0 && (
                    <Group gap={6}>
                      {evidencias.map((file, idx) => (
                        <Pill
                          key={`${file.name}-${file.size}-${file.lastModified}`}
                          withRemoveButton
                          size="sm"
                          onRemove={() => quitarEvidencia(idx)}
                        >
                          {file.name}
                        </Pill>
                      ))}
                    </Group>
                  )}
                </Stack>
              </Stack>
            </Grid.Col>
          </Grid>

          <Divider />

          <Group justify="flex-end" gap="xs">
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              radius="lg"
              onClick={onCancel}
              disabled={submitting}
            >
              Cerrar
            </Button>
            <Button
              color="yellow"
              size="xs"
              radius="lg"
              loading={submitting}
              onClick={handleConfirmar}
            >
              Confirmar
            </Button>
          </Group>
        </Stack>
      </ScrollArea.Autosize>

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

      <ModalEstandar
        opened={openPuntoOrigenModal}
        close={() => setOpenPuntoOrigenModal(false)}
        title="Nuevo Punto de Origen"
        size="md"
        validateClose
      >
        {idProveedor && (
          <RegistroPuntoOrigenForm
            idProveedor={Number(idProveedor)}
            onCancel={() => setOpenPuntoOrigenModal(false)}
            onSuccess={handlePuntoOrigenCreado}
          />
        )}
      </ModalEstandar>
    </>
  );
};
