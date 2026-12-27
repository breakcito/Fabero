import { useState, useEffect } from "react";
import {
  TextInput,
  Button,
  Stack,
  Text,
  Group,
  Grid,
  Select,
  Tooltip,
  ActionIcon,
  Input,
  Loader,
  Badge,
  FileButton,
  Paper,
} from "@mantine/core";
import {
  IconPlus,
  IconDeviceFloppy,
  IconUpload,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { ArchivoCard } from "../../../../presentation/utils/archivo/archivo-card";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { RegistroPlanta } from "../../../plantas-destino/presentation/registro-planta/registro-planta";
import { RegistroPuntoOrigenForm } from "../../../programar-recepcion/presentation/components/registro-punto-origen-form";
import { AuxService } from "../../../../service/auxiliar.service";
import { ProveedoresService } from "../../../proveedores-mineros/service/proveedores.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import { RecepcionMineralService } from "../../../recepcion-mineral/service/recepcion-mineral.service";
import type { RES_Cliente } from "../../../../service/responses/cliente";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import type {
  PlantaDestinoResponse,
  RES_PuntoLlegadaCliente,
} from "../../../plantas-destino/service/plantas-destino.responses";
import type { RES_PuntoPartidaProveedor } from "../../../proveedores-mineros/service/proveedores.responses";
import type { RES_Conductor } from "../../../../service/responses/conductor";
import type { RES_Vehiculo } from "../../../../service/responses/vehiculo";
import type { RES_TipoVehiculo } from "../../../../service/responses/tipo-vehiculo";
import type { RES_EmpresaTransporte } from "../../../../service/responses/empresa-transporte";
import {
  normalizarEvidenciasPesaje,
  type RES_ResumenBalanzaItem,
} from "../../service/resumen-balanza.responses";
import type { DTO_PesoFinal } from "../../../recepcion-mineral/service/recepcion-mineral.requests";
import type { IArchivo } from "../../../../shared/interfaces/archivo";
import { useNotify } from "../../../../hooks/useNotify";
import { RegistroVehiculoSimple } from "../../../../presentation/utils/registro-vehiculo-simple";
import { RegistroProveedorMineroSimple } from "../../../../presentation/utils/registro-proveedor-minero-simple";
import { RegistroConductor } from "../../../../presentation/utils/registro-conductor";
import { RegistroEmpresaTransporte } from "../../../../presentation/utils/registro-empresa-transporte";
import type { EmpresaTransporteResponse } from "../../../empresas-transporte/service/empresas-transporte.responses";
import { TipoProducto } from "../../../../shared/enums/_generic/tipo-producto";
import { EstadoBase } from "../../../../shared/enums/_generic/estado-base";

interface Props {
  opened: boolean;
  lote: RES_ResumenBalanzaItem;
  onClose: () => void;
  onSuccess: () => void;
}

export const ModalEditarResumenLote = ({
  opened,
  lote,
  onClose,
  onSuccess,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  // Estados Catálogos
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [clientes, setClientes] = useState<RES_Cliente[]>([]);
  const [puntosOrigen, setPuntosOrigen] = useState<
    { value: string; label: string }[]
  >([]);
  const [conductores, setConductores] = useState<RES_Conductor[]>([]);
  const [vehiculos, setVehiculos] = useState<RES_Vehiculo[]>([]);
  const [tiposVehiculo, setTiposVehiculo] = useState<RES_TipoVehiculo[]>([]);
  const [empresasTransporte, setEmpresasTransporte] = useState<
    RES_EmpresaTransporte[]
  >([]);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);
  const [loadingPuntos, setLoadingPuntos] = useState(false);

  const esOtrosServicios = lote.tipo_ingreso === "Otros Servicios";
  const esDespacho = lote.tipo_ingreso === "Despacho de Mineral";
  const labelEvidenciaInicial = esDespacho
    ? "Peso Inicial (Tara)"
    : "Peso Inicial (Bruto)";
  const labelEvidenciaFinal = esDespacho
    ? "Peso Final (Bruto)"
    : "Peso Final (Tara)";

  // Estados Sub-Modals
  const [openPuntoOrigenModal, setOpenPuntoOrigenModal] = useState(false);
  const [openVehiculoModal, setOpenVehiculoModal] = useState(false);
  const [openProveedorModal, setOpenProveedorModal] = useState(false);
  const [openClienteModal, setOpenClienteModal] = useState(false);
  const [openConductorModal, setOpenConductorModal] = useState(false);
  const [openEmpresaTransporteModal, setOpenEmpresaTransporteModal] =
    useState(false);

  // Estados Formulario
  const [motivo, setMotivo] = useState<string>("");
  const [idProveedor, setIdProveedor] = useState<string | null>(
    lote.id_proveedor ? String(lote.id_proveedor) : null,
  );
  const [idCliente, setIdCliente] = useState<string | null>(
    lote.id_cliente ? String(lote.id_cliente) : null,
  );
  const [idPuntoOrigen, setIdPuntoOrigen] = useState<string | null>(
    lote.id_punto_origen ? String(lote.id_punto_origen) : null,
  );
  const [contacto, setContacto] = useState<string>(
    lote.lote_numero_contacto || "",
  );
  const [producto, setProducto] = useState<string>(
    lote.lote_tipo_producto || TipoProducto.Aurifero,
  );
  const [material, setMaterial] = useState<string>(
    lote.lote_tipo_mineral || "Mixto",
  );
  const [pesoInicial, setPesoInicial] = useState<string>(
    lote.peso_inicial ? String(lote.peso_inicial) : "",
  );

  const [pesoFinal, setPesoFinal] = useState<string>(
    lote.peso_final ? String(lote.peso_final) : "",
  );

  // Transporte
  const [idVehiculo, setIdVehiculo] = useState<string | null>(
    lote.id_vehiculo ? String(lote.id_vehiculo) : null,
  );
  const [idEmpresaTransporte, setIdEmpresaTransporte] = useState<string | null>(
    lote.id_empresa_transporte ? String(lote.id_empresa_transporte) : null,
  );
  const [idConductor, setIdConductor] = useState<string | null>(
    lote.id_conductor ? String(lote.id_conductor) : null,
  );

  // Evidencias separadas por etapa (peso_inicial / peso_final)
  const [evidenciaInicialExistente, setEvidenciaInicialExistente] =
    useState<IArchivo | null>(
      () => normalizarEvidenciasPesaje(lote.lote_evidencias).peso_inicial,
    );
  const [evidenciaFinalExistente, setEvidenciaFinalExistente] =
    useState<IArchivo | null>(
      () => normalizarEvidenciasPesaje(lote.lote_evidencias).peso_final,
    );
  const [evidenciasExtras, setEvidenciasExtras] = useState<IArchivo[]>(
    () => normalizarEvidenciasPesaje(lote.lote_evidencias).extras,
  );
  const [nuevaEvidenciaInicial, setNuevaEvidenciaInicial] =
    useState<File | null>(null);
  const [nuevaEvidenciaFinal, setNuevaEvidenciaFinal] = useState<File | null>(
    null,
  );
  const [eliminarInicial, setEliminarInicial] = useState(false);
  const [eliminarFinal, setEliminarFinal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Carga de catálogos
  const fetchCatalogos = async () => {
    setLoadingCatalogos(true);
    try {
      const [resEntidad, resCond, resVeh, resTipos, resEmp] = await Promise.all(
        [
          esOtrosServicios
            ? AuxService.get_clientes()
            : AuxService.get_proveedores(),
          AuxService.get_conductores(),
          AuxService.get_vehiculos(),
          AuxService.get_tipos_vehiculo(),
          AuxService.get_empresas_transporte(),
        ],
      );

      if (esOtrosServicios) {
        setClientes((resEntidad.data as RES_Cliente[]) || []);
      } else {
        setProveedores((resEntidad.data as RES_Proveedor[]) || []);
      }
      setConductores(resCond || []);
      setVehiculos(resVeh || []);
      setTiposVehiculo(resTipos || []);
      setEmpresasTransporte(resEmp || []);
    } catch (e) {
      console.error("Error al cargar catálogos en edición de lote", e);
      notifyError(
        "Ocurrió un error al cargar la información de los catálogos.",
      );
    } finally {
      setLoadingCatalogos(false);
    }
  };

  useEffect(() => {
    if (opened) {
      fetchCatalogos();
      // Reiniciar estados del formulario con el lote seleccionado
      setIdProveedor(lote.id_proveedor ? String(lote.id_proveedor) : null);
      setIdCliente(lote.id_cliente ? String(lote.id_cliente) : null);
      setIdPuntoOrigen(
        lote.id_punto_origen ? String(lote.id_punto_origen) : null,
      );
      setContacto(lote.lote_numero_contacto || "");
      setProducto(lote.lote_tipo_producto || TipoProducto.Aurifero);
      setMaterial(lote.lote_tipo_mineral || "Mixto");
      setPesoInicial(lote.peso_inicial ? String(lote.peso_inicial) : "");
      setPesoFinal(lote.peso_final ? String(lote.peso_final) : "");
      setIdVehiculo(lote.id_vehiculo ? String(lote.id_vehiculo) : null);
      setIdEmpresaTransporte(
        lote.id_empresa_transporte ? String(lote.id_empresa_transporte) : null,
      );
      setIdConductor(lote.id_conductor ? String(lote.id_conductor) : null);
      const evNorm = normalizarEvidenciasPesaje(lote.lote_evidencias);
      setEvidenciaInicialExistente(evNorm.peso_inicial);
      setEvidenciaFinalExistente(evNorm.peso_final);
      setEvidenciasExtras(evNorm.extras);
      setNuevaEvidenciaInicial(null);
      setNuevaEvidenciaFinal(null);
      setEliminarInicial(false);
      setEliminarFinal(false);
      setMotivo("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, lote]);

  useEffect(() => {
    if (!opened) {
      setLoadingPuntos(false);
      return;
    }
    let active = true;

    const cargarPuntos = async () => {
      if (esOtrosServicios) {
        if (!idCliente) {
          setPuntosOrigen([]);
          setLoadingPuntos(false);
          return;
        }
        setLoadingPuntos(true);
        try {
          const pts = await PlantasDestinoService.getPuntosLlegada(
            Number(idCliente),
          );
          if (!active) return;
          setPuntosOrigen(
            (pts ?? [])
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
        } catch {
          if (active) setPuntosOrigen([]);
        } finally {
          if (active) setLoadingPuntos(false);
        }
        return;
      }

      if (!idProveedor) {
        setPuntosOrigen([]);
        setLoadingPuntos(false);
        return;
      }
      setLoadingPuntos(true);
      try {
        const pts = await ProveedoresService.getPuntosPartidaProveedor(
          Number(idProveedor),
        );
        if (!active) return;
        setPuntosOrigen(
          (pts ?? [])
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
      } catch {
        if (active) setPuntosOrigen([]);
      } finally {
        if (active) setLoadingPuntos(false);
      }
    };

    void cargarPuntos();
    return () => {
      active = false;
      setLoadingPuntos(false);
    };
  }, [opened, esOtrosServicios, idProveedor, idCliente]);

  const handleProveedorChange = (val: string | null) => {
    setIdProveedor(val);
    if (val !== idProveedor) {
      setIdPuntoOrigen(null);
    }
    if (val) {
      const p = proveedores.find((x) => String(x.id_proveedor) === val);
      if (p && p.telefono) {
        setContacto(p.telefono);
      }
    }
  };

  const handleClienteChange = (val: string | null) => {
    setIdCliente(val);
    if (val !== idCliente) {
      setIdPuntoOrigen(null);
    }
    if (val) {
      const c = clientes.find((x) => String(x.id_cliente) === val);
      if (c && c.telefono) {
        setContacto(c.telefono);
      }
    }
  };

  const handleCreatedCliente = (nuevo: PlantaDestinoResponse) => {
    const cliente: RES_Cliente = {
      id: nuevo.id,
      id_cliente: nuevo.id,
      ruc: nuevo.ruc,
      razon_social: nuevo.razon_social,
      direccion: nuevo.direccion,
      telefono: nuevo.telefono,
      correo: nuevo.correo,
      para_venta_mineral: nuevo.para_venta_mineral,
      estado: nuevo.estado,
    };
    setClientes((prev) => [
      cliente,
      ...prev.filter((c) => c.id_cliente !== cliente.id_cliente),
    ]);
    handleClienteChange(String(cliente.id_cliente));
    setOpenClienteModal(false);
  };

  const handlePuntoOrigenCreado = (
    nuevo: RES_PuntoPartidaProveedor | RES_PuntoLlegadaCliente,
  ) => {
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
    if (nuevo.telefono) {
      setContacto(nuevo.telefono);
    }
    setOpenProveedorModal(false);
  };

  const handleCreatedConductor = (nuevo: RES_Conductor) => {
    setConductores((prev) => {
      const sinDuplicado = prev.filter(
        (c) => c.id_conductor !== nuevo.id_conductor,
      );
      return [nuevo, ...sinDuplicado];
    });
    setIdConductor(String(nuevo.id_conductor));
    setOpenConductorModal(false);
  };

  const handleCreatedEmpresaTransporte = (nuevo: EmpresaTransporteResponse) => {
    const mapped: RES_EmpresaTransporte = {
      id_empresa_transporte: nuevo.id,
      ruc: nuevo.ruc,
      razon_social: nuevo.razon_social,
      estado: nuevo.estado,
    };
    setEmpresasTransporte((prev) => {
      const sinDuplicado = prev.filter(
        (et) => et.id_empresa_transporte !== mapped.id_empresa_transporte,
      );
      return [mapped, ...sinDuplicado];
    });
    setIdEmpresaTransporte(String(nuevo.id));
    setOpenEmpresaTransporteModal(false);
  };

  // Valores calculados
  const pesoBruto = pesoInicial ? Number(pesoInicial) : 0;
  const tara = pesoFinal ? Number(pesoFinal) : 0;
  const pesoNeto = pesoBruto - tara;

  const handleConfirmar = async () => {
    if (!pesoBruto || pesoBruto <= 0) {
      notifyError("Debe ingresar un peso inicial válido y mayor a cero.");
      return;
    }

    if (pesoFinal && (isNaN(Number(pesoFinal)) || Number(pesoFinal) <= 0)) {
      notifyError("Debe ingresar un peso final (tara) válido.");
      return;
    }

    if (pesoFinal && Number(pesoFinal) >= pesoBruto) {
      notifyError(
        "El peso final (tara) no puede ser mayor o igual al peso inicial (bruto).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const dto: DTO_PesoFinal = {
        peso_inicial: pesoBruto,
        peso_final: pesoFinal ? Number(pesoFinal) : 0,
        id_proveedor_minero:
          !esOtrosServicios && idProveedor ? Number(idProveedor) : null,
        id_cliente: esOtrosServicios && idCliente ? Number(idCliente) : null,
        id_punto_origen: idPuntoOrigen ? Number(idPuntoOrigen) : null,
        numero_contacto: contacto,
        tipo_producto: producto,
        tipo_mineral: material,
        id_vehiculo: idVehiculo ? Number(idVehiculo) : null,
        id_empresa_transporte: idEmpresaTransporte
          ? Number(idEmpresaTransporte)
          : null,
        id_conductor: idConductor ? Number(idConductor) : null,
        motivo: motivo || undefined,
      };

      // El modal sólo se renderiza para filas LOTE_RECEPCION (id_lote garantizado).
      if (lote.id_lote == null) {
        notifyError("Esta fila no corresponde a un lote editable.");
        return;
      }
      await RecepcionMineralService.actualizar_lote(lote.id_lote, dto);

      // Sincronizar evidencias por etapa si hubo cambios
      if (nuevaEvidenciaInicial) {
        await RecepcionMineralService.guardar_evidencia_peso_lote(
          lote.id_lote,
          "peso_inicial",
          nuevaEvidenciaInicial,
        );
      } else if (eliminarInicial && evidenciaInicialExistente) {
        await RecepcionMineralService.eliminar_evidencia_peso_lote(
          lote.id_lote,
          "peso_inicial",
        );
      }

      if (nuevaEvidenciaFinal) {
        await RecepcionMineralService.guardar_evidencia_peso_lote(
          lote.id_lote,
          "peso_final",
          nuevaEvidenciaFinal,
        );
      } else if (eliminarFinal && evidenciaFinalExistente) {
        await RecepcionMineralService.eliminar_evidencia_peso_lote(
          lote.id_lote,
          "peso_final",
        );
      }

      notifySuccess("Lote actualizado correctamente");
      onSuccess();
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 transition-all",
    label: "text-zinc-400 font-semibold text-xs mb-1.5",
  };

  const selectComboboxProps = {
    transitionProps: { transition: "pop-top-left" as const, duration: 150 },
    dropdownPadding: 6,
    shadow: "md",
    withinPortal: true,
  };
  const selectClassNames = {
    ...fieldClasses,
    dropdown: "bg-zinc-950 border-zinc-800 text-white rounded-lg shadow-2xl",
    option:
      "hover:bg-zinc-900 rounded-lg text-sm text-zinc-300 hover:text-white transition-colors py-2 px-3 data-[selected]:bg-indigo-600 data-[selected]:text-white",
  };

  return (
    <ModalEstandar
      opened={opened}
      close={onClose}
      title={`Editar: ${lote.lote_correlativo}`}
      size="xl"
      validateClose
    >
      <Stack
        gap="md"
        className="max-h-[80vh] overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {/* Sección 1: Detalles del Lote y Mineral (3 columnas, todas md:4) */}
        <Grid gutter="sm">
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            {esOtrosServicios ? (
              <Group gap="xs" align="flex-end" wrap="nowrap">
                <Select
                  label="Cliente:"
                  placeholder={loadingCatalogos ? "Cargando..." : "Seleccione"}
                  searchable
                  clearable
                  disabled={loadingCatalogos}
                  rightSection={
                    loadingCatalogos ? <Loader size={16} /> : undefined
                  }
                  data={clientes.map((c) => ({
                    value: String(c.id_cliente),
                    label: c.ruc
                      ? `${c.razon_social} (${c.ruc})`
                      : c.razon_social,
                  }))}
                  value={idCliente}
                  onChange={handleClienteChange}
                  classNames={selectClassNames}
                  radius="lg"
                  comboboxProps={selectComboboxProps}
                  className="flex-1"
                />
                <Tooltip label="Registrar Cliente" withArrow>
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="indigo"
                    radius="lg"
                    size="lg"
                    onClick={() => setOpenClienteModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                  >
                    <IconPlus size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            ) : (
              <Group gap="xs" align="flex-end" wrap="nowrap">
                <Select
                  label="Proveedor Minero:"
                  placeholder={loadingCatalogos ? "Cargando..." : "Seleccione"}
                  searchable
                  clearable
                  disabled={loadingCatalogos}
                  rightSection={
                    loadingCatalogos ? <Loader size={16} /> : undefined
                  }
                  data={proveedores.map((p) => ({
                    value: String(p.id_proveedor),
                    label: `${p.razon_social} (${p.documento})`,
                  }))}
                  value={idProveedor}
                  onChange={handleProveedorChange}
                  classNames={selectClassNames}
                  radius="lg"
                  comboboxProps={selectComboboxProps}
                  className="flex-1"
                />
                <Tooltip label="Registrar Proveedor Minero" withArrow>
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="indigo"
                    radius="lg"
                    size="lg"
                    onClick={() => setOpenProveedorModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                  >
                    <IconPlus size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            )}
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Select
              label="Producto:"
              placeholder="Seleccione"
              data={[TipoProducto.Aurifero, TipoProducto.Polimetalico]}
              value={producto}
              onChange={(val) => setProducto(val || TipoProducto.Aurifero)}
              classNames={selectClassNames}
              radius="lg"
              comboboxProps={selectComboboxProps}
              required
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Select
              label="Tipo Material:"
              placeholder="Seleccione"
              data={["Mixto", "Óxido", "Sulfuro"]}
              value={material}
              onChange={(val) => setMaterial(val || "Mixto")}
              classNames={selectClassNames}
              radius="lg"
              comboboxProps={selectComboboxProps}
              required
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Group gap="xs" align="flex-end" wrap="nowrap">
              <Select
                label="Punto de Origen:"
                placeholder={loadingPuntos ? "Cargando..." : "Seleccione..."}
                searchable
                clearable
                disabled={
                  loadingPuntos ||
                  (esOtrosServicios ? !idCliente : !idProveedor)
                }
                rightSection={loadingPuntos ? <Loader size={16} /> : undefined}
                data={
                  idPuntoOrigen &&
                  !puntosOrigen.some((p) => p.value === idPuntoOrigen) &&
                  lote.punto_origen_direccion
                    ? [
                        {
                          value: idPuntoOrigen,
                          label: lote.punto_origen_direccion,
                        },
                        ...puntosOrigen,
                      ]
                    : puntosOrigen
                }
                value={idPuntoOrigen}
                onChange={setIdPuntoOrigen}
                classNames={selectClassNames}
                radius="lg"
                comboboxProps={selectComboboxProps}
                className="flex-1"
              />
              {((esOtrosServicios && idCliente) ||
                (!esOtrosServicios && idProveedor)) && (
                <Tooltip label="Agregar Punto de Origen" withArrow>
                  <ActionIcon
                    type="button"
                    variant="filled"
                    color="indigo"
                    radius="lg"
                    size="lg"
                    onClick={() => setOpenPuntoOrigenModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                  >
                    <IconPlus size={16} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <TextInput
              label="N° Contacto:"
              value={contacto}
              onChange={(e) => setContacto(e.currentTarget.value)}
              classNames={fieldClasses}
              radius="lg"
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <TextInput
              label="Peso Inicial (Kg):"
              value={pesoInicial}
              onChange={(e) =>
                setPesoInicial(e.currentTarget.value.replace(/\D/g, ""))
              }
              classNames={fieldClasses}
              radius="lg"
              required
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <TextInput
              label="Peso Final (Kg):"
              value={pesoFinal}
              onChange={(e) =>
                setPesoFinal(e.currentTarget.value.replace(/\D/g, ""))
              }
              classNames={fieldClasses}
              radius="lg"
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Input.Wrapper label="Peso Neto (Kg):" classNames={fieldClasses}>
              <Tooltip
                label="Calculado automáticamente (Peso Inicial − Tara)"
                withArrow
              >
                <div className="bg-gradient from-emerald-950/40 to-zinc-950/60 border border-emerald-500/30 rounded-xl flex flex-col items-center justify-center h-9.5 shadow-inner shadow-emerald-900/20">
                  <Text
                    size="sm"
                    fw={900}
                    c="emerald.3"
                    className="font-mono leading-none"
                  >
                    {pesoNeto >= 0 ? pesoNeto.toLocaleString() : "0"}
                  </Text>
                </div>
              </Tooltip>
            </Input.Wrapper>
          </Grid.Col>
        </Grid>

        {/* Sección 2: Datos de Transporte (3 columnas) */}
        <Grid gutter="sm">
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Group gap="xs" align="flex-end" wrap="nowrap">
              <Select
                label="Vehículo / Placa:"
                placeholder={
                  loadingCatalogos ? "Cargando..." : "Seleccione placa"
                }
                searchable
                disabled={loadingCatalogos}
                rightSection={
                  loadingCatalogos ? <Loader size={16} /> : undefined
                }
                data={vehiculos.map((v) => ({
                  value: String(v.id_vehiculo),
                  label: String(v.placa || `Vehículo #${v.id_vehiculo}`),
                }))}
                value={idVehiculo}
                onChange={setIdVehiculo}
                classNames={selectClassNames}
                radius="lg"
                comboboxProps={selectComboboxProps}
                className="flex-1"
              />
              <Tooltip label="Agregar Vehículo" withArrow>
                <ActionIcon
                  type="button"
                  variant="filled"
                  color="indigo"
                  radius="lg"
                  size="lg"
                  onClick={() => setOpenVehiculoModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                >
                  <IconPlus size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Group gap="xs" align="flex-end" wrap="nowrap">
              <Select
                label="Empresa de Transporte:"
                placeholder={
                  loadingCatalogos ? "Cargando..." : "Particular / Propio"
                }
                searchable
                clearable
                disabled={loadingCatalogos}
                rightSection={
                  loadingCatalogos ? <Loader size={16} /> : undefined
                }
                data={empresasTransporte.map((et) => ({
                  value: String(et.id_empresa_transporte),
                  label: et.razon_social,
                }))}
                value={idEmpresaTransporte}
                onChange={setIdEmpresaTransporte}
                classNames={selectClassNames}
                radius="lg"
                comboboxProps={selectComboboxProps}
                className="flex-1"
              />
              <Tooltip label="Agregar Empresa de Transporte" withArrow>
                <ActionIcon
                  type="button"
                  variant="filled"
                  color="indigo"
                  radius="lg"
                  size="lg"
                  onClick={() => setOpenEmpresaTransporteModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                >
                  <IconPlus size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
            <Group gap="xs" align="flex-end" wrap="nowrap">
              <Select
                label="Conductor:"
                placeholder={
                  loadingCatalogos ? "Cargando..." : "Seleccione conductor"
                }
                searchable
                disabled={loadingCatalogos}
                rightSection={
                  loadingCatalogos ? <Loader size={16} /> : undefined
                }
                data={conductores.map((c) => ({
                  value: String(c.id_conductor),
                  label: `${c.nombre_completo} (${c.numero_licencia || "Sin Licencia"})`,
                }))}
                value={idConductor}
                onChange={setIdConductor}
                classNames={selectClassNames}
                radius="lg"
                comboboxProps={selectComboboxProps}
                className="flex-1"
              />
              <Tooltip label="Agregar Conductor" withArrow>
                <ActionIcon
                  type="button"
                  variant="filled"
                  color="indigo"
                  radius="lg"
                  size="lg"
                  onClick={() => setOpenConductorModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white mb-0.5"
                >
                  <IconPlus size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Grid.Col>
        </Grid>

        {/* Sección 3: Evidencias separadas por etapa (peso_inicial / peso_final) */}
        <Stack gap="xs">
          <Text size="xs" fw={700} tt="uppercase" c="dimmed">
            Evidencias de Pesaje
          </Text>
          <Grid gutter="sm">
            {(
              [
                {
                  key: "peso_inicial",
                  titulo: labelEvidenciaInicial,
                  existente: evidenciaInicialExistente,
                  nuevo: nuevaEvidenciaInicial,
                  marcadoEliminar: eliminarInicial,
                  onSelect: (file: File | null) => {
                    if (!file) return;
                    setNuevaEvidenciaInicial(file);
                    setEliminarInicial(false);
                  },
                  onQuitarNuevo: () => setNuevaEvidenciaInicial(null),
                  onMarcarEliminar: () => setEliminarInicial(true),
                  onDeshacerEliminar: () => setEliminarInicial(false),
                },
                {
                  key: "peso_final",
                  titulo: labelEvidenciaFinal,
                  existente: evidenciaFinalExistente,
                  nuevo: nuevaEvidenciaFinal,
                  marcadoEliminar: eliminarFinal,
                  onSelect: (file: File | null) => {
                    if (!file) return;
                    setNuevaEvidenciaFinal(file);
                    setEliminarFinal(false);
                  },
                  onQuitarNuevo: () => setNuevaEvidenciaFinal(null),
                  onMarcarEliminar: () => setEliminarFinal(true),
                  onDeshacerEliminar: () => setEliminarFinal(false),
                },
              ] as const
            ).map((slot) => {
              const hayActivo =
                Boolean(slot.nuevo) ||
                (Boolean(slot.existente) && !slot.marcadoEliminar);

              return (
                <Grid.Col key={slot.key} span={{ base: 12, sm: 6 }}>
                  <Paper withBorder radius="md" p="sm" h="100%">
                    <Stack gap="xs">
                      <Group justify="space-between" align="center" wrap="wrap">
                        <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                          {slot.titulo}
                        </Text>
                        <Group gap="xs">
                          <FileButton
                            accept="image/*,application/pdf"
                            disabled={submitting}
                            onChange={slot.onSelect}
                          >
                            {(props) => (
                              <Button
                                {...props}
                                size="xs"
                                radius="lg"
                                variant="light"
                                color="indigo"
                                disabled={submitting}
                                leftSection={<IconUpload size={14} />}
                              >
                                {hayActivo ? "Reemplazar" : "Subir archivo"}
                              </Button>
                            )}
                          </FileButton>
                          {slot.nuevo ? (
                            <Button
                              size="xs"
                              radius="lg"
                              variant="light"
                              color="gray"
                              disabled={submitting}
                              leftSection={<IconX size={14} />}
                              onClick={slot.onQuitarNuevo}
                            >
                              Quitar
                            </Button>
                          ) : slot.existente && !slot.marcadoEliminar ? (
                            <Button
                              size="xs"
                              radius="lg"
                              variant="light"
                              color="red"
                              disabled={submitting}
                              leftSection={<IconTrash size={14} />}
                              onClick={slot.onMarcarEliminar}
                            >
                              Eliminar
                            </Button>
                          ) : null}
                        </Group>
                      </Group>

                      {slot.nuevo ? (
                        <Paper withBorder radius="sm" p="xs">
                          <Group justify="space-between" gap="xs" wrap="nowrap">
                            <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                              <Badge size="xs" color="teal" variant="light">
                                Nuevo
                              </Badge>
                              <Text size="xs" truncate>
                                {slot.nuevo.name}
                              </Text>
                            </Group>
                            <ActionIcon
                              size="sm"
                              variant="subtle"
                              color="gray"
                              disabled={submitting}
                              aria-label="Quitar archivo seleccionado"
                              onClick={slot.onQuitarNuevo}
                            >
                              <IconX size={14} />
                            </ActionIcon>
                          </Group>
                        </Paper>
                      ) : slot.existente && !slot.marcadoEliminar ? (
                        <ArchivoCard archivo={slot.existente} />
                      ) : slot.existente && slot.marcadoEliminar ? (
                        <Group justify="space-between" align="center">
                          <Text size="xs" c="red.4" fs="italic">
                            Se eliminará al guardar.
                          </Text>
                          <Button
                            size="xs"
                            radius="lg"
                            variant="subtle"
                            color="gray"
                            disabled={submitting}
                            onClick={slot.onDeshacerEliminar}
                          >
                            Deshacer
                          </Button>
                        </Group>
                      ) : (
                        <Text size="xs" c="dimmed" fs="italic">
                          Sin archivo adjunto.
                        </Text>
                      )}
                    </Stack>
                  </Paper>
                </Grid.Col>
              );
            })}
          </Grid>

          {evidenciasExtras.length > 0 && (
            <Paper withBorder radius="md" p="sm">
              <Stack gap="xs">
                <Text size="xs" fw={700} tt="uppercase" c="dimmed">
                  Otros archivos adjuntos
                </Text>
                {evidenciasExtras.map((archivo, idx) => (
                  <ArchivoCard
                    key={archivo.path_relativo || idx}
                    archivo={archivo}
                  />
                ))}
              </Stack>
            </Paper>
          )}
        </Stack>

        {/* Sección 4: Auditoría */}
        <TextInput
          label="Motivo del Cambio (Opcional):"
          placeholder="Indique el motivo por el cual realiza los cambios (auditoría)..."
          value={motivo}
          onChange={(e) => setMotivo(e.currentTarget.value)}
          classNames={fieldClasses}
          radius="lg"
        />

        {/* Botones de acción */}
        <div className="flex justify-end gap-3 mt-2 pt-4 border-t border-zinc-800">
          <Button
            variant="subtle"
            color="gray"
            radius="lg"
            onClick={onClose}
            disabled={submitting}
            classNames={{ root: "text-zinc-400 hover:bg-zinc-800" }}
          >
            Cerrar
          </Button>
          <Button
            radius="lg"
            loading={submitting}
            onClick={handleConfirmar}
            leftSection={<IconDeviceFloppy size={18} />}
            className="bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold shadow-lg shadow-amber-900/20 px-8"
          >
            Guardar Cambios
          </Button>
        </div>
      </Stack>

      {/* Sub-Modal: Registro de Nuevo Punto de Origen */}
      <ModalEstandar
        opened={openPuntoOrigenModal}
        close={() => setOpenPuntoOrigenModal(false)}
        title="Registrar Punto de Origen"
        size="md"
        zIndex={1200}
        validateClose
      >
        {!esOtrosServicios && idProveedor && (
          <RegistroPuntoOrigenForm
            idProveedor={Number(idProveedor)}
            onCancel={() => setOpenPuntoOrigenModal(false)}
            onSuccess={handlePuntoOrigenCreado}
          />
        )}
        {esOtrosServicios && idCliente && (
          <RegistroPuntoOrigenForm
            idCliente={Number(idCliente)}
            onCancel={() => setOpenPuntoOrigenModal(false)}
            onSuccess={handlePuntoOrigenCreado}
          />
        )}
      </ModalEstandar>

      {/* Sub-Modal: Registro Rápido de Nuevo Cliente */}
      <ModalEstandar
        opened={openClienteModal}
        close={() => setOpenClienteModal(false)}
        title="Registrar Nuevo Cliente"
        size="lg"
        zIndex={1200}
        validateClose
      >
        <RegistroPlanta
          onCancel={() => setOpenClienteModal(false)}
          onSuccess={handleCreatedCliente}
        />
      </ModalEstandar>

      {/* Sub-Modal: Registro Rápido de Nuevo Vehículo */}
      <ModalEstandar
        opened={openVehiculoModal}
        close={() => setOpenVehiculoModal(false)}
        title="Registrar Vehículo (Rápido)"
        size="sm"
        validateClose
      >
        <RegistroVehiculoSimple
          idEmpresaTransporte={
            idEmpresaTransporte ? Number(idEmpresaTransporte) : null
          }
          idTipoVehiculo={
            tiposVehiculo.find((t) => t.estado === EstadoBase.Activo)
              ?.id_tipo_vehiculo ?? null
          }
          onCancel={() => setOpenVehiculoModal(false)}
          onSuccess={(nuevo) => {
            setVehiculos((prev) => {
              if (prev.some((v) => v.id_vehiculo === nuevo.id_vehiculo)) {
                return prev;
              }
              return [...prev, nuevo];
            });
            setIdVehiculo(String(nuevo.id_vehiculo));
            setOpenVehiculoModal(false);
          }}
        />
      </ModalEstandar>

      {/* Sub-Modal: Registro Rápido de Nuevo Proveedor Minero */}
      <ModalEstandar
        opened={openProveedorModal}
        close={() => setOpenProveedorModal(false)}
        title="Registrar Proveedor Minero"
        size="lg"
        validateClose
      >
        <RegistroProveedorMineroSimple
          onCancel={() => setOpenProveedorModal(false)}
          onSuccess={handleCreatedProveedor}
        />
      </ModalEstandar>

      {/* Sub-Modal: Registro Rápido de Nueva Empresa de Transporte */}
      <ModalEstandar
        opened={openEmpresaTransporteModal}
        close={() => setOpenEmpresaTransporteModal(false)}
        title="Registrar Empresa de Transporte"
        size="lg"
        validateClose
      >
        <RegistroEmpresaTransporte
          onCancel={() => setOpenEmpresaTransporteModal(false)}
          onSuccess={handleCreatedEmpresaTransporte}
        />
      </ModalEstandar>

      {/* Sub-Modal: Registro Rápido de Nuevo Conductor */}
      <ModalEstandar
        opened={openConductorModal}
        close={() => setOpenConductorModal(false)}
        title="Registrar Conductor"
        size="sm"
        validateClose
      >
        <RegistroConductor
          onCancel={() => setOpenConductorModal(false)}
          onSuccess={handleCreatedConductor}
        />
      </ModalEstandar>
    </ModalEstandar>
  );
};
