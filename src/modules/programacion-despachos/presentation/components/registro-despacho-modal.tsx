import { useEffect, useState } from "react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { mostrarConfirmacion } from "../../../../presentation/utils/modal-confirmacion";
import { formatNumber } from "../../../../shared/functions/formatNumber";
import {
  Alert,
  Loader,
  Select,
  Group,
  Button,
  ActionIcon,
  Tooltip,
  NumberInput,
  Stack,
  Text,
  Grid,
  Divider,
  TextInput,
} from "@mantine/core";
import {
  IconPlus,
  IconTrash,
  IconTruckDelivery,
  IconBox,
  IconInfoCircle,
  IconBuildingSkyscraper,
  IconMapPin,
  IconUserPlus,
} from "@tabler/icons-react";
import { useNotify } from "../../../../hooks/useNotify";
import { useRegistroDespacho } from "../../hooks/useRegistroDespacho";
import { useItemsDisponibles } from "../../hooks/useItemsDisponibles";
import { AuxService } from "../../../../service/auxiliar.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import type { RES_PuntoLlegadaCliente } from "../../../plantas-destino/service/plantas-destino.responses";
import type { RES_Empresa } from "../../../../service/responses/empresa";
import type {
  DespachoDetalle,
  ItemDisponibleDespacho,
} from "../../service/programacion-despachos.responses";

interface ClienteOption {
  id: number;
  ruc: string;
  razon_social: string;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  onSuccess: (nuevo: DespachoDetalle) => void;
  plantas: ClienteOption[];
  loadingPlantas: boolean;
  onClienteCreado?: (cliente: ClienteOption) => void;
}

const fieldClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 transition-all",
  label: "text-zinc-300 mb-1 font-medium text-xs",
};

const EMPRESA_PREFERRED_NAME_HINTS = ["fabero", "darwin", "darme"] as const;

const matchEmpresaPreferida = (lista: RES_Empresa[]): RES_Empresa | null => {
  for (const hint of EMPRESA_PREFERRED_NAME_HINTS) {
    const match = lista.find((e) =>
      (e.razon_social ?? "").toLowerCase().includes(hint),
    );
    if (match) return match;
  }

  return null;
};

export const RegistroDespachoModal = ({
  opened,
  onClose,
  onSuccess,
  plantas,
  loadingPlantas,
  onClienteCreado,
}: Props) => {
  const [empresas, setEmpresas] = useState<RES_Empresa[]>([]);
  const [loadingEmpresas, setLoadingEmpresas] = useState(false);
  const [defaultEmpresaAplicado, setDefaultEmpresaAplicado] = useState(false);

  const [clientesLocales, setClientesLocales] = useState<ClienteOption[]>([]);
  const [puntosDestino, setPuntosDestino] = useState<RES_PuntoLlegadaCliente[]>(
    [],
  );
  const [loadingPuntos, setLoadingPuntos] = useState(false);

  // Modal compacto "+ Nuevo Cliente"
  const [modalNuevoCliente, setModalNuevoCliente] = useState(false);
  const [nuevoRuc, setNuevoRuc] = useState("");
  const [nuevaRazonSocial, setNuevaRazonSocial] = useState("");
  const [nuevaDireccion, setNuevaDireccion] = useState("");
  const [nuevoTelefono, setNuevoTelefono] = useState("");
  const [nuevoCorreo, setNuevoCorreo] = useState("");
  const [creandoCliente, setCreandoCliente] = useState(false);

  const ctrl = useRegistroDespacho((nuevo) => {
    onSuccess(nuevo);
    handleClose();
  });
  const { notifyError, notifySuccess } = useNotify();

  const {
    items,
    loading: loadingItems,
    refrescar: refrescarItems,
  } = useItemsDisponibles(ctrl.idEmpresa);

  useEffect(() => {
    setClientesLocales(plantas);
  }, [plantas]);

  const handleClose = () => {
    ctrl.reset();
    setDefaultEmpresaAplicado(false);
    setPuntosDestino([]);
    onClose();
  };

  useEffect(() => {
    if (!opened) return;
    let cancelled = false;
    setLoadingEmpresas(true);
    AuxService.get_empresas({ estado: "Activo" })
      .then((resp) => {
        if (cancelled) return;
        const lista = Array.isArray(resp?.data) ? resp.data : [];
        setEmpresas(lista);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) notifyError("Error al cargar las empresas");
      })
      .finally(() => {
        if (!cancelled) setLoadingEmpresas(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  useEffect(() => {
    if (!opened || defaultEmpresaAplicado || loadingEmpresas) return;
    if (empresas.length === 0) return;
    if (ctrl.idEmpresa !== null) return;
    const match = matchEmpresaPreferida(empresas);
    if (match) {
      ctrl.setIdEmpresa(match.id_empresa);
    }
    setDefaultEmpresaAplicado(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, loadingEmpresas, empresas, defaultEmpresaAplicado]);

  useEffect(() => {
    if (opened) refrescarItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctrl.idEmpresa]);

  // Cargar puntos de destino (punto_guia) del cliente seleccionado
  useEffect(() => {
    if (!opened || !ctrl.idCliente) {
      setPuntosDestino([]);
      ctrl.setIdPuntoDestino(null);
      return;
    }

    let cancelled = false;
    setLoadingPuntos(true);
    PlantasDestinoService.getPuntosLlegada(ctrl.idCliente)
      .then((lista) => {
        if (cancelled) return;
        const activos = (Array.isArray(lista) ? lista : []).filter(
          (p) => p.estado !== "Eliminado",
        );
        setPuntosDestino(activos);
        if (activos.length === 1) {
          ctrl.setIdPuntoDestino(activos[0].id);
        } else {
          ctrl.setIdPuntoDestino(null);
        }
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) {
          setPuntosDestino([]);
          notifyError("Error al cargar los puntos de destino del cliente");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPuntos(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, ctrl.idCliente]);

  const resetNuevoCliente = () => {
    setNuevoRuc("");
    setNuevaRazonSocial("");
    setNuevaDireccion("");
    setNuevoTelefono("");
    setNuevoCorreo("");
  };

  const handleCrearCliente = async () => {
    const ruc = nuevoRuc.trim();
    const razon = nuevaRazonSocial.trim();
    if (!/^\d{11}$/.test(ruc)) {
      notifyError("El RUC debe tener exactamente 11 dígitos numéricos.");
      return;
    }
    if (razon.length < 3) {
      notifyError("La razón social debe tener al menos 3 caracteres.");
      return;
    }

    setCreandoCliente(true);
    try {
      const creado = await PlantasDestinoService.crearPlanta({
        ruc,
        razon_social: razon,
        direccion: nuevaDireccion.trim() || null,
        telefono: nuevoTelefono.trim() || null,
        correo: nuevoCorreo.trim() || null,
        para_venta_mineral: true,
      });
      const opcion: ClienteOption = {
        id: creado.id,
        ruc: creado.ruc,
        razon_social: creado.razon_social,
      };
      setClientesLocales((prev) =>
        prev.some((c) => c.id === opcion.id) ? prev : [...prev, opcion],
      );
      onClienteCreado?.(opcion);
      ctrl.setIdCliente(opcion.id);
      notifySuccess("Cliente creado y seleccionado correctamente");
      resetNuevoCliente();
      setModalNuevoCliente(false);
    } catch (e) {
      console.error(e);
      notifyError("Error al crear el cliente");
    } finally {
      setCreandoCliente(false);
    }
  };

  const clientesData = clientesLocales.map((p) => ({
    value: String(p.id),
    label: p.ruc ? `${p.razon_social} (${p.ruc})` : p.razon_social,
  }));

  const puntosData = puntosDestino.map((p) => {
    const ubigeo = [p.departamento, p.provincia, p.distrito]
      .filter(Boolean)
      .join(" / ");
    return {
      value: String(p.id),
      label: ubigeo ? `${p.direccion} (${ubigeo})` : p.direccion,
    };
  });

  const empresasData = empresas.map((e) => ({
    value: String(e.id_empresa),
    label: e.ruc ? `${e.razon_social} (${e.ruc})` : e.razon_social,
  }));

  const itemsData = items.map((it) => {
    const value = it.id_lote_mineral
      ? `LOTE-${it.id_lote_mineral}`
      : `BLENDING-${it.id_blending}`;
    const peso = it.peso_neto ?? it.peso_actual ?? 0;
    const label =
      it.tipo_item === "LOTE"
        ? `${it.correlativo} · Lote · ${it.proveedor_razon_social ?? "—"} · ${formatNumber(peso, 3)} KG`
        : `${it.correlativo} · Blending · ${formatNumber(peso, 3)} KG`;
    return { value, label };
  });

  const itemsDataParaFila = (uidActual: number) => {
    const excluidos = new Set<string>();
    for (const it of ctrl.items) {
      if (it.uid === uidActual) continue;
      if (it.id_lote_mineral) excluidos.add(`LOTE-${it.id_lote_mineral}`);
      if (it.id_blending) excluidos.add(`BLENDING-${it.id_blending}`);
    }
    return itemsData.filter((opt) => !excluidos.has(opt.value));
  };

  const handleItemSelect = (uid: number, value: string | null) => {
    if (!value) {
      ctrl.actualizarItem(uid, {
        id_lote_mineral: null,
        id_blending: null,
        peso_tomado: 0,
        peso_maximo: null,
      });
      return;
    }
    const item = items.find((it: ItemDisponibleDespacho) => {
      if (value.startsWith("LOTE-")) {
        return it.id_lote_mineral === Number(value.replace("LOTE-", ""));
      }
      if (value.startsWith("BLENDING-")) {
        return it.id_blending === Number(value.replace("BLENDING-", ""));
      }
      return false;
    });
    const pesoCompleto = item?.peso_neto ?? item?.peso_actual ?? 0;
    if (value.startsWith("LOTE-")) {
      const id = Number(value.replace("LOTE-", ""));
      ctrl.actualizarItem(uid, {
        id_lote_mineral: id,
        id_blending: null,
        peso_tomado: pesoCompleto,
        peso_maximo: pesoCompleto,
      });
    } else if (value.startsWith("BLENDING-")) {
      const id = Number(value.replace("BLENDING-", ""));
      ctrl.actualizarItem(uid, {
        id_blending: id,
        id_lote_mineral: null,
        peso_tomado: pesoCompleto,
        peso_maximo: pesoCompleto,
      });
    }
  };

  const getItemKey = (it: {
    id_lote_mineral: number | null;
    id_blending: number | null;
  }) =>
    it.id_lote_mineral
      ? `LOTE-${it.id_lote_mineral}`
      : it.id_blending
        ? `BLENDING-${it.id_blending}`
        : null;

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={handleClose}
        title="Registrar Despacho"
        size="xl"
        validateClose={
          ctrl.items.length > 0 ||
          ctrl.idCliente !== null ||
          ctrl.idEmpresa !== null
        }
        closeConfirmationTitle="¿Cerrar sin guardar?"
      >
        <Stack gap="md">
          <Grid gutter="sm">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Group gap={6} align="end" wrap="nowrap">
                <Select
                  label="Cliente"
                  placeholder={
                    loadingPlantas
                      ? "Cargando clientes..."
                      : "Seleccione el cliente"
                  }
                  data={clientesData}
                  value={ctrl.idCliente ? String(ctrl.idCliente) : null}
                  onChange={(val) =>
                    ctrl.setIdCliente(val ? Number(val) : null)
                  }
                  leftSection={
                    <IconTruckDelivery className="w-4 h-4 text-zinc-500" />
                  }
                  withAsterisk
                  required
                  searchable
                  clearable
                  radius="lg"
                  size="xs"
                  disabled={loadingPlantas || ctrl.loading}
                  rightSection={
                    loadingPlantas ? <Loader size={16} /> : undefined
                  }
                  classNames={{ ...fieldClasses, root: "flex-1 min-w-0" }}
                />
                <Tooltip
                  label="Registrar nuevo cliente de venta de mineral"
                  withArrow
                >
                  <Button
                    type="button"
                    variant="light"
                    color="indigo"
                    size="xs"
                    radius="lg"
                    leftSection={<IconUserPlus size={14} />}
                    disabled={ctrl.loading}
                    onClick={() => setModalNuevoCliente(true)}
                    className="bg-indigo-500/10! hover:bg-indigo-500/20! text-indigo-400! border-indigo-500/20! shrink-0"
                  >
                    + Nuevo Cliente
                  </Button>
                </Tooltip>
              </Group>
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Empresa"
                placeholder={
                  loadingEmpresas
                    ? "Cargando empresas..."
                    : empresas.length === 0
                      ? "Sin empresas activas"
                      : "Seleccione la empresa"
                }
                data={empresasData}
                value={ctrl.idEmpresa ? String(ctrl.idEmpresa) : null}
                onChange={(val) => ctrl.setIdEmpresa(val ? Number(val) : null)}
                leftSection={
                  <IconBuildingSkyscraper className="w-4 h-4 text-zinc-500" />
                }
                withAsterisk
                required
                searchable
                clearable
                radius="lg"
                size="xs"
                disabled={loadingEmpresas || ctrl.loading}
                rightSection={
                  loadingEmpresas ? <Loader size={16} /> : undefined
                }
                classNames={fieldClasses}
              />
            </Grid.Col>
            <Grid.Col span={12}>
              <Select
                label="Punto de Destino (opcional)"
                placeholder={
                  !ctrl.idCliente
                    ? "Seleccione un cliente primero"
                    : loadingPuntos
                      ? "Cargando puntos de destino..."
                      : puntosData.length === 0
                        ? "El cliente no tiene puntos de llegada registrados"
                        : "Seleccione el punto de destino"
                }
                data={puntosData}
                value={ctrl.idPuntoDestino ? String(ctrl.idPuntoDestino) : null}
                onChange={(val) =>
                  ctrl.setIdPuntoDestino(val ? Number(val) : null)
                }
                leftSection={<IconMapPin className="w-4 h-4 text-zinc-500" />}
                searchable
                clearable
                radius="lg"
                size="xs"
                disabled={!ctrl.idCliente || loadingPuntos || ctrl.loading}
                rightSection={loadingPuntos ? <Loader size={16} /> : undefined}
                classNames={fieldClasses}
              />
            </Grid.Col>
          </Grid>

          <Divider
            label="Items a despachar"
            labelPosition="left"
            classNames={{
              label: "text-zinc-400 text-xs uppercase tracking-wider",
            }}
          />

          <Alert
            color="indigo"
            variant="light"
            radius="lg"
            icon={<IconInfoCircle size={16} />}
            classNames={{
              root: "bg-indigo-500/10 border border-indigo-500/20",
              message: "text-zinc-300 text-xs",
              icon: "text-indigo-400",
            }}
          >
            Solo se listan <strong>blends confirmados</strong> y{" "}
            <strong>lotes completos</strong> (100% del peso neto, sin uso
            parcial). El código preliminar es opcional (máx. 20 caracteres).
          </Alert>

          <Stack gap="xs">
            {ctrl.items.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-lg">
                Aún no hay items. Haz clic en{" "}
                <strong className="text-zinc-300">Agregar item</strong> para
                empezar.
              </div>
            ) : (
              ctrl.items.map((it) => {
                const key = getItemKey(it);
                return (
                  <div
                    key={it.uid}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3"
                  >
                    <div className="flex flex-wrap items-end gap-3">
                      <Select
                        label="Item"
                        placeholder={
                          ctrl.idEmpresa === null
                            ? "Seleccione empresa primero"
                            : loadingItems
                              ? "Cargando items..."
                              : "Seleccione"
                        }
                        data={itemsDataParaFila(it.uid)}
                        value={key}
                        onChange={(val) => handleItemSelect(it.uid, val)}
                        leftSection={
                          <IconBox className="w-4 h-4 text-zinc-500" />
                        }
                        radius="lg"
                        size="xs"
                        searchable
                        clearable
                        disabled={
                          ctrl.idEmpresa === null ||
                          loadingItems ||
                          ctrl.loading
                        }
                        rightSection={
                          loadingItems ? <Loader size={16} /> : undefined
                        }
                        classNames={{
                          ...fieldClasses,
                          root: "flex-1 min-w-[200px]",
                        }}
                      />
                      <TextInput
                        label="Cód. Preliminar"
                        placeholder="MAX 20 CHARS"
                        maxLength={20}
                        value={it.codigo_preliminar}
                        onChange={(e) =>
                          ctrl.actualizarItem(it.uid, {
                            codigo_preliminar: e.currentTarget.value,
                          })
                        }
                        radius="lg"
                        size="xs"
                        disabled={!key || ctrl.loading}
                        classNames={{ ...fieldClasses, root: "w-44" }}
                      />
                      <NumberInput
                        label="Peso Neto Completo (KG)"
                        placeholder="0.000"
                        min={0}
                        fixedDecimalScale
                        hideControls
                        value={it.peso_tomado || ""}
                        readOnly
                        disabled={!key || ctrl.loading}
                        radius="lg"
                        size="xs"
                        classNames={{ ...fieldClasses, root: "w-44" }}
                      />
                      <Tooltip label="Eliminar item">
                        <ActionIcon
                          type="button"
                          variant="filled"
                          color="red"
                          radius="xl"
                          size="lg"
                          disabled={ctrl.loading}
                          onClick={() => {
                            mostrarConfirmacion({
                              title: "¿Eliminar item?",
                              message: "Se quitará esta fila de la lista.",
                              onConfirm: () => ctrl.eliminarItem(it.uid),
                              tipo: "peligro",
                              confirmLabel: "Eliminar",
                            });
                          }}
                          className="bg-red-500/10! hover:bg-red-500/20! text-red-400! border-red-500/20! mb-0.5"
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Tooltip>
                    </div>
                  </div>
                );
              })
            )}
          </Stack>

          <Group justify="center">
            <Button
              leftSection={<IconPlus size={14} />}
              variant="light"
              size="xs"
              radius="lg"
              disabled={ctrl.loading || loadingItems}
              onClick={() => ctrl.agregarItem()}
              className="bg-indigo-500/10! text-indigo-400! border-indigo-500/20!"
            >
              Agregar item
            </Button>
          </Group>

          <Group justify="flex-end" gap="md" mt="md">
            <Button
              variant="subtle"
              onClick={handleClose}
              disabled={ctrl.loading}
              radius="xl"
              size="xs"
              className="text-zinc-400 hover:text-white hover:bg-zinc-800/50"
            >
              Cancelar
            </Button>
            <Button
              loading={ctrl.loading}
              disabled={ctrl.loading}
              onClick={() => void ctrl.submit()}
              radius="xl"
              size="xs"
              leftSection={<IconTruckDelivery size={15} />}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 px-6"
            >
              Registrar Despacho
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>

      <ModalEstandar
        opened={modalNuevoCliente}
        close={() => {
          if (creandoCliente) return;
          resetNuevoCliente();
          setModalNuevoCliente(false);
        }}
        title="Nuevo Cliente (Venta de Mineral)"
        size="md"
        validateClose={
          nuevoRuc.trim() !== "" ||
          nuevaRazonSocial.trim() !== "" ||
          nuevaDireccion.trim() !== ""
        }
        closeConfirmationTitle="¿Cerrar sin guardar?"
      >
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            El cliente se registrará con la opción de venta de mineral activada
            y quedará seleccionado automáticamente.
          </Text>
          <TextInput
            label="RUC"
            placeholder="11 dígitos numéricos"
            maxLength={11}
            value={nuevoRuc}
            onChange={(e) =>
              setNuevoRuc(e.currentTarget.value.replace(/\D/g, ""))
            }
            required
            radius="lg"
            size="xs"
            disabled={creandoCliente}
            classNames={fieldClasses}
          />
          <TextInput
            label="Razón Social"
            placeholder="Nombre o razón social del cliente"
            value={nuevaRazonSocial}
            onChange={(e) => setNuevaRazonSocial(e.currentTarget.value)}
            required
            radius="lg"
            size="xs"
            disabled={creandoCliente}
            classNames={fieldClasses}
          />
          <TextInput
            label="Dirección (opcional)"
            placeholder="Dirección fiscal o de planta"
            value={nuevaDireccion}
            onChange={(e) =>
              setNuevaDireccion(e.currentTarget.value.toUpperCase())
            }
            radius="lg"
            size="xs"
            disabled={creandoCliente}
            classNames={fieldClasses}
          />
          <Grid gutter="xs">
            <Grid.Col span={6}>
              <TextInput
                label="Teléfono (opcional)"
                placeholder="Ej. 999888777"
                value={nuevoTelefono}
                onChange={(e) => setNuevoTelefono(e.currentTarget.value)}
                radius="lg"
                size="xs"
                disabled={creandoCliente}
                classNames={fieldClasses}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput
                label="Correo (opcional)"
                placeholder="correo@empresa.com"
                value={nuevoCorreo}
                onChange={(e) => setNuevoCorreo(e.currentTarget.value)}
                radius="lg"
                size="xs"
                disabled={creandoCliente}
                classNames={fieldClasses}
              />
            </Grid.Col>
          </Grid>
          <Group justify="flex-end" gap="sm" mt="xs">
            <Button
              variant="subtle"
              size="xs"
              radius="lg"
              disabled={creandoCliente}
              onClick={() => {
                resetNuevoCliente();
                setModalNuevoCliente(false);
              }}
              className="text-zinc-400 hover:text-white hover:bg-zinc-800/50"
            >
              Cancelar
            </Button>
            <Button
              size="xs"
              radius="lg"
              loading={creandoCliente}
              onClick={() => void handleCrearCliente()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Crear y seleccionar
            </Button>
          </Group>
        </Stack>
      </ModalEstandar>
    </>
  );
};
