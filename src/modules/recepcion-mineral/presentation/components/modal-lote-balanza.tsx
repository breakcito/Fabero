import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Checkbox,
  Divider,
  FileInput,
  Grid,
  Group,
  Loader,
  NumberInput,
  Paper,
  Select,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowNarrowRight,
  IconCheck,
  IconExternalLink,
  IconInfoCircle,
  IconPlus,
  IconPrinter,
  IconScale,
  IconUpload,
  IconUserPlus,
} from "@tabler/icons-react";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { RegistroProveedorMineroSimple } from "../../../../presentation/utils/registro-proveedor-minero-simple";
import { RegistroPlanta } from "../../../plantas-destino/presentation/registro-planta/registro-planta";
import { RegistroPuntoOrigenForm } from "../../../programar-recepcion/presentation/components/registro-punto-origen-form";
import { AuxService } from "../../../../service/auxiliar.service";
import { ProveedoresService } from "../../../proveedores-mineros/service/proveedores.service";
import { PlantasDestinoService } from "../../../plantas-destino/service/plantas-destino.service";
import { RecepcionUnidadesService } from "../../../recepcion-unidades/service/recepcion-unidades.service";
import type { RES_Cliente } from "../../../../service/responses/cliente";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import type { RES_PuntoPartidaProveedor } from "../../../proveedores-mineros/service/proveedores.responses";
import type {
  PlantaDestinoResponse,
  RES_PuntoLlegadaCliente,
} from "../../../plantas-destino/service/plantas-destino.responses";
import type { IArchivo } from "../../../../shared/interfaces/archivo";
import type { IGuiaRecepcion } from "../../../../shared/interfaces/guia-recepcion";
import {
  payloadCorrelativoLote,
  reconstruirCorrelativo as reconstruirCorrelativoBase,
} from "../../../../shared/functions/correlativo-lote";
import { usePesoBalanza } from "../../../../hooks/usePesoBalanza";
import { useNotify } from "../../../../hooks/useNotify";
import { RecepcionMineralService } from "../../service/recepcion-mineral.service";
import type {
  DTO_ActualizarInformacionLote,
  DTO_CrearLote,
  DTO_PesoFinal,
  DTO_PesoFinalParticion,
  DTO_PesoInicial,
  DTO_PesoInicialParticion,
  DTO_UpdateCamposNoPeso,
} from "../../service/recepcion-mineral.requests";
import type {
  RES_LoteMineral,
  RES_ParticionBalanza,
  RecepcionMineralResponse,
} from "../../service/recepcion-mineral.responses";
import {
  opcionesProveedor,
  resolverProveedorInicial,
} from "../utils/proveedores-sugeridos";
import { DisplayBalanzaDigital } from "./display-balanza-digital";

const ID_EMPRESA_DEFAULT = 1;

export type TabModalLoteBalanza = "informacion" | "balanza";

interface PuntoGuiaOption {
  value: string;
  label: string;
}

interface ModalLoteBalanzaProps {
  opened: boolean;
  onClose: () => void;
  recepcion: RecepcionMineralResponse | null;
  lote?: RES_LoteMineral | null;
  particion?: RES_ParticionBalanza | null;
  tabInicial?: TabModalLoteBalanza;
  onCrearLote: (
    idRecepcion: number,
    idEmpresa: number,
    dto: Omit<DTO_CrearLote, "id_empresa">,
  ) => Promise<RES_LoteMineral | null>;
  onGuardarInformacionLote: (
    idRecepcion: number,
    loteId: number,
    dto: DTO_ActualizarInformacionLote,
  ) => Promise<RES_LoteMineral | null>;
  onGuardarInformacionParticion: (
    idParticion: number,
    idLotePadre: number,
    dto: DTO_UpdateCamposNoPeso,
  ) => Promise<RES_ParticionBalanza | null>;
  onRegistrarPesoInicialLote: (
    idRecepcion: number,
    loteId: number,
    dto: DTO_PesoInicial,
  ) => Promise<RES_LoteMineral | null>;
  onRegistrarPesoFinalLote: (
    idRecepcion: number,
    loteId: number,
    dto: DTO_PesoFinal,
  ) => Promise<RES_LoteMineral | null>;
  onRegistrarPesoInicialParticion: (
    idParticion: number,
    idLotePadre: number,
    dto: DTO_PesoInicialParticion,
  ) => Promise<RES_ParticionBalanza | null>;
  onRegistrarPesoFinalParticion: (
    idParticion: number,
    idLotePadre: number,
    dto: DTO_PesoFinalParticion,
  ) => Promise<RES_ParticionBalanza | null>;
  onPrintTicketLote: (loteId: number) => void;
  onPrintTicketParticion: (idParticion: number) => void;
  onGenerarPdfTicketLote: (
    loteId: number,
    etapa: "peso_inicial" | "peso_final",
  ) => Promise<File | null>;
  onGenerarPdfTicketParticion: (
    idParticion: number,
    etapa: "peso_inicial" | "peso_final",
  ) => Promise<File | null>;
  onEvidenciaLoteGuardada: (
    idRecepcion: number,
    loteActualizado: RES_LoteMineral,
  ) => void;
  onEvidenciaParticionGuardada: (particion: RES_ParticionBalanza) => void;
}

const extraerEvidenciaSlot = (
  evidencias: RES_LoteMineral["evidencias"],
  etapa: "peso_inicial" | "peso_final",
): IArchivo | null => {
  if (!evidencias || Array.isArray(evidencias)) return null;
  return evidencias[etapa] ?? null;
};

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
        Number(g.id_proveedor_emisor) === idProveedor ||
        Number(g.id_proveedor) === idProveedor,
    );
    if (exacta) return exacta;
  }

  if (idCliente !== null) {
    const exactaCli = entradas.find(
      (g) => Number(g.id_cliente_emisor) === idCliente,
    );
    if (exactaCli) return exactaCli;
  }

  return null;
};

const formatKg = (n: number | null | undefined): string => {
  if (n === null || n === undefined || !Number.isFinite(n) || n <= 0) {
    return "---";
  }
  return `${n.toLocaleString("es-PE")} Kg`;
};

export const ModalLoteBalanza = ({
  opened,
  onClose,
  recepcion,
  lote = null,
  particion = null,
  tabInicial = "informacion",
  onCrearLote,
  onGuardarInformacionLote,
  onGuardarInformacionParticion,
  onRegistrarPesoInicialLote,
  onRegistrarPesoFinalLote,
  onRegistrarPesoInicialParticion,
  onRegistrarPesoFinalParticion,
  onPrintTicketLote,
  onPrintTicketParticion,
  onGenerarPdfTicketLote,
  onGenerarPdfTicketParticion,
  onEvidenciaLoteGuardada,
  onEvidenciaParticionGuardada,
}: ModalLoteBalanzaProps) => {
  const { notifyError } = useNotify();

  const [tabActiva, setTabActiva] = useState<TabModalLoteBalanza>(tabInicial);
  const [loteLocal, setLoteLocal] = useState<RES_LoteMineral | null>(lote);
  const [particionLocal, setParticionLocal] =
    useState<RES_ParticionBalanza | null>(particion);

  // Estado para creación (cuando loteLocal === null y particionLocal === null)
  const [particionar, setParticionar] = useState(false);
  const [correlativoManual, setCorrelativoManual] = useState(false);
  const [correlativoAuto, setCorrelativoAuto] = useState("");
  const [correlativo, setCorrelativo] = useState("");
  const [numeroCorrelativoAuto, setNumeroCorrelativoAuto] = useState("");
  const [numeroCorrelativo, setNumeroCorrelativo] = useState("");
  const [loadingCorrelativo, setLoadingCorrelativo] = useState(false);

  // Campos de información
  const [idProveedor, setIdProveedor] = useState<string | null>(null);
  const [idCliente, setIdCliente] = useState<string | null>(null);
  const [idPuntoOrigen, setIdPuntoOrigen] = useState<string | null>(null);
  const [puntoOrigenFallbackLabel, setPuntoOrigenFallbackLabel] = useState<
    string | null
  >(null);
  const [contacto, setContacto] = useState("");
  const [guiaRemitente, setGuiaRemitente] = useState("");
  const [guiaTransportista, setGuiaTransportista] = useState("");
  const [observaciones, setObservaciones] = useState("");

  // Catálogos
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [clientes, setClientes] = useState<RES_Cliente[]>([]);
  const [puntosOrigen, setPuntosOrigen] = useState<PuntoGuiaOption[]>([]);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const [loadingPuntos, setLoadingPuntos] = useState(false);
  const [openProveedorModal, setOpenProveedorModal] = useState(false);
  const [openClienteModal, setOpenClienteModal] = useState(false);
  const [openPuntoOrigenModal, setOpenPuntoOrigenModal] = useState(false);

  // Estado de balanza
  const [pesoAutomatico, setPesoAutomatico] = useState(true);
  const [pesoBalanzaTexto, setPesoBalanzaTexto] = useState("");
  const [guardarTicketInicial, setGuardarTicketInicial] = useState(true);
  const [guardarTicketFinal, setGuardarTicketFinal] = useState(true);
  const [evidenciaInicial, setEvidenciaInicial] = useState<File | null>(null);
  const [evidenciaFinal, setEvidenciaFinal] = useState<File | null>(null);

  // Estados de carga
  const [creando, setCreando] = useState(false);
  const [guardandoInfo, setGuardandoInfo] = useState(false);
  const [savingPesoInicial, setSavingPesoInicial] = useState(false);
  const [savingPesoFinal, setSavingPesoFinal] = useState(false);

  const esOtrosServicios = recepcion?.tipo_ingreso === "Otros Servicios";
  const esDespacho = recepcion?.tipo_ingreso === "Despacho de Mineral";
  const labelPesoInicial = esDespacho ? "Tara" : "Bruto";
  const labelPesoFinal = esDespacho ? "Bruto" : "Tara";
  const esParticion = particionLocal !== null;
  const esNuevo = loteLocal === null && particionLocal === null;
  const busy = creando || guardandoInfo || savingPesoInicial || savingPesoFinal;

  const [guiasUnidad, setGuiasUnidad] = useState<IGuiaRecepcion[]>(
    () => recepcion?.guias ?? [],
  );
  const guiaLookupSeqRef = useRef(0);
  const proveedoresSugeridos = useMemo(
    () => recepcion?.proveedores ?? [],
    [recepcion?.proveedores],
  );

  const lastInitKeyRef = useRef<string | null>(null);

  const recepcionId = recepcion?.id ?? null;
  const recepcionTipoIngreso = recepcion?.tipo_ingreso ?? null;

  // Reset de estado únicamente al abrir el modal o cambiar el registro objetivo
  // (no cuando cambia la referencia de `recepcion` tras guardar peso/información).
  useEffect(() => {
    if (!opened || !recepcion) {
      lastInitKeyRef.current = null;
      return;
    }

    const sessionKey = `${recepcion.id}-${lote?.id ?? "new"}-${particion?.id ?? "none"}-${tabInicial}`;
    if (lastInitKeyRef.current === sessionKey) {
      return;
    }
    lastInitKeyRef.current = sessionKey;

    setLoteLocal(lote);
    setParticionLocal(particion);
    setTabActiva(lote || particion ? tabInicial : "informacion");
    setParticionar(false);
    setCorrelativoManual(false);
    setCorrelativoAuto("");
    setCorrelativo("");
    setNumeroCorrelativoAuto("");
    setNumeroCorrelativo("");
    setPesoBalanzaTexto("");
    setPesoAutomatico(true);
    setGuardarTicketInicial(true);
    setGuardarTicketFinal(true);
    setEvidenciaInicial(null);
    setEvidenciaFinal(null);

    const esOtros = recepcion.tipo_ingreso === "Otros Servicios";
    const provInicial = resolverProveedorInicial(
      particion?.id_proveedor_minero ?? lote?.id_proveedor_minero ?? null,
      (recepcion.proveedores?.length == 1
        ? recepcion.proveedores[0].id_proveedor
        : null) ?? null,
      // recepcion.proveedores?.[0]?.id_proveedor ?? null,
      null,
    );
    const cliInicial =
      particion?.id_cliente ??
      lote?.id_cliente ??
      (recepcion.clientes?.length == 1
        ? recepcion.clientes[0].id_cliente
        : null) ??
      // recepcion.clientes?.[0]?.id_cliente ??
      // null;
      null;

    setIdProveedor(esOtros ? null : provInicial);
    setIdCliente(esOtros && cliInicial ? String(cliInicial) : null);

    const guia = buscarGuiaEntrada(
      recepcion.guias ?? [],
      !esOtros && provInicial ? Number(provInicial) : null,
      esOtros ? cliInicial : null,
    );

    const puntoInicial =
      particion?.id_punto_origen ??
      lote?.id_punto_origen ??
      guia?.id_punto_origen ??
      null;
    setGuiasUnidad(recepcion.guias ?? []);
    setIdPuntoOrigen(puntoInicial ? String(puntoInicial) : null);
    setPuntoOrigenFallbackLabel(
      guia?.id_punto_origen && guia.id_punto_origen === puntoInicial
        ? (guia.punto_origen_direccion ?? null)
        : null,
    );
    setContacto(
      particion?.numero_contacto ??
        lote?.numero_contacto ??
        guia?.numero_contacto ??
        "",
    );
    setGuiaRemitente(guia?.guia_remitente ?? "");
    setGuiaTransportista(guia?.guia_transportista ?? "");
    setObservaciones(particion?.observaciones ?? lote?.observaciones ?? "");
  }, [opened, recepcion, lote, particion, tabInicial]);

  // Preview correlativo cuando se abre en modo nuevo lote
  useEffect(() => {
    if (
      !opened ||
      recepcionId === null ||
      lote !== null ||
      particion !== null
    ) {
      return;
    }

    let cancelado = false;
    setLoadingCorrelativo(true);
    const tipo = recepcionTipoIngreso || "Recepción de Mineral";

    void RecepcionMineralService.preview_correlativo_lote({
      id_empresa: ID_EMPRESA_DEFAULT,
      tipo_ingreso: tipo,
    })
      .then((resp) => {
        if (cancelado) return;
        if (resp.success && resp.data) {
          setCorrelativoAuto(resp.data.correlativo);
          setCorrelativo(resp.data.correlativo);
          setNumeroCorrelativoAuto(String(resp.data.numero_correlativo));
          setNumeroCorrelativo(String(resp.data.numero_correlativo));
        }
      })
      .catch((e) => {
        console.error("Error al previsualizar correlativo", e);
      })
      .finally(() => {
        if (!cancelado) setLoadingCorrelativo(false);
      });

    return () => {
      cancelado = true;
      setLoadingCorrelativo(false);
    };
  }, [opened, recepcionId, recepcionTipoIngreso, lote, particion]);

  // Carga perezosa del catálogo según tipo_ingreso
  useEffect(() => {
    if (!opened || recepcionId === null) {
      setLoadingCatalogo(false);
      return;
    }
    let cancelado = false;
    setLoadingCatalogo(true);

    if (esOtrosServicios) {
      void AuxService.get_clientes()
        .then((res) => {
          if (!cancelado) setClientes(res.data ?? []);
        })
        .catch(() => {
          if (!cancelado) setClientes([]);
        })
        .finally(() => {
          if (!cancelado) setLoadingCatalogo(false);
        });
    } else {
      void AuxService.get_proveedores()
        .then((res) => {
          if (!cancelado) setProveedores(res.data ?? []);
        })
        .catch(() => {
          if (!cancelado) setProveedores([]);
        })
        .finally(() => {
          if (!cancelado) setLoadingCatalogo(false);
        });
    }

    return () => {
      cancelado = true;
      setLoadingCatalogo(false);
    };
  }, [opened, recepcionId, esOtrosServicios]);

  // Refrescar guías de entrada de la unidad al abrir el modal para no depender
  // de una lista `recepcion.guias` desactualizada en memoria.
  useEffect(() => {
    if (!opened || recepcionId === null) return;
    let cancelado = false;

    void RecepcionUnidadesService.getGuias(recepcionId, "Entrada")
      .then((res) => {
        if (cancelado) return;
        setGuiasUnidad(res as unknown as IGuiaRecepcion[]);
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, [opened, recepcionId]);

  // Cargar puntos de origen al elegir proveedor o cliente
  useEffect(() => {
    if (!opened) {
      setLoadingPuntos(false);
      return;
    }
    let cancelado = false;

    const cargar = async () => {
      if (!esOtrosServicios && idProveedor) {
        setLoadingPuntos(true);
        try {
          const pts = await ProveedoresService.getPuntosPartidaProveedor(
            Number(idProveedor),
          );
          if (cancelado) return;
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
          if (!cancelado) setPuntosOrigen([]);
        } finally {
          if (!cancelado) setLoadingPuntos(false);
        }
        return;
      }

      if (esOtrosServicios && idCliente) {
        setLoadingPuntos(true);
        try {
          const pts = await PlantasDestinoService.getPuntosLlegada(
            Number(idCliente),
          );
          if (cancelado) return;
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
          if (!cancelado) setPuntosOrigen([]);
        } finally {
          if (!cancelado) setLoadingPuntos(false);
        }
        return;
      }

      setPuntosOrigen([]);
      setLoadingPuntos(false);
    };

    void cargar();
    return () => {
      cancelado = true;
      setLoadingPuntos(false);
    };
  }, [opened, esOtrosServicios, idProveedor, idCliente]);

  // Polling de balanza solo mientras el tab Balanza esté visible y en automático
  const { hayLectura } = usePesoBalanza({
    activo:
      opened && !esNuevo && tabActiva === "balanza" && pesoAutomatico && !busy,
    onPeso: (peso) => setPesoBalanzaTexto(peso),
  });

  const opcionesProv = useMemo(
    () => opcionesProveedor(proveedores, proveedoresSugeridos),
    [proveedores, proveedoresSugeridos],
  );

  const opcionesClientesAgrupadas = useMemo(() => {
    const soloServicios = clientes
      .filter((c) => !c.para_venta_mineral)
      .map((c) => ({
        value: String(c.id_cliente),
        label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
      }));
    const ventaMineral = clientes
      .filter((c) => c.para_venta_mineral)
      .map((c) => ({
        value: String(c.id_cliente),
        label: c.ruc ? `${c.razon_social} (${c.ruc})` : c.razon_social,
      }));
    const groups: {
      group: string;
      items: { value: string; label: string }[];
    }[] = [];
    if (soloServicios.length > 0) {
      groups.push({ group: "Clientes de servicios", items: soloServicios });
    }
    if (ventaMineral.length > 0) {
      groups.push({
        group: "Clientes para venta de mineral)",
        items: ventaMineral,
      });
    }
    return groups;
  }, [clientes]);

  const handleCambiarModoCorrelativo = (manual: boolean) => {
    setCorrelativoManual(manual);
    if (manual) {
      setCorrelativo("");
      setNumeroCorrelativo("");
      return;
    }
    setCorrelativo(correlativoAuto);
    setNumeroCorrelativo(numeroCorrelativoAuto);
  };

  const handleNumeroChange = (val: string | number) => {
    const texto = String(val);
    setNumeroCorrelativo(texto);
    if (correlativoManual) return;
    const numero = Number(texto);
    if (texto !== "" && !Number.isNaN(numero) && numero > 0) {
      setCorrelativo(reconstruirCorrelativoBase(correlativoAuto, numero));
    }
  };

  const aplicarGuia = (guia: IGuiaRecepcion | null) => {
    setIdPuntoOrigen(
      guia?.id_punto_origen ? String(guia.id_punto_origen) : null,
    );
    setPuntoOrigenFallbackLabel(guia?.punto_origen_direccion ?? null);
    setGuiaRemitente(guia?.guia_remitente ?? "");
    setGuiaTransportista(guia?.guia_transportista ?? "");
    setContacto(guia?.numero_contacto ?? "");
  };

  const buscarYRefrescarGuia = (
    idProv: number | null,
    idCli: number | null,
  ) => {
    const localGuia = buscarGuiaEntrada(guiasUnidad, idProv, idCli);
    aplicarGuia(localGuia);

    if (recepcionId === null || (idProv === null && idCli === null)) return;
    const seq = ++guiaLookupSeqRef.current;

    void RecepcionUnidadesService.getGuias(recepcionId, "Entrada")
      .then((res) => {
        if (seq !== guiaLookupSeqRef.current) return;
        const frescas = res as unknown as IGuiaRecepcion[];
        setGuiasUnidad(frescas);
        const guiaFresca = buscarGuiaEntrada(frescas, idProv, idCli);
        if (guiaFresca) {
          aplicarGuia(guiaFresca);
        }
      })
      .catch(() => {});
  };

  const handleProveedorChange = (val: string | null) => {
    setIdProveedor(val);
    buscarYRefrescarGuia(val ? Number(val) : null, null);
  };

  const handleClienteChange = (val: string | null) => {
    setIdCliente(val);
    buscarYRefrescarGuia(null, val ? Number(val) : null);
  };

  const handlePuntoOrigenCreado = (
    nuevo: Pick<
      RES_PuntoPartidaProveedor | RES_PuntoLlegadaCliente,
      "id" | "direccion" | "distrito" | "provincia"
    >,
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
    setProveedores((prev) => [
      nuevo,
      ...prev.filter((p) => p.id_proveedor !== nuevo.id_proveedor),
    ]);
    handleProveedorChange(String(nuevo.id_proveedor));
    setOpenProveedorModal(false);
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

  const buildInfoPayload = () => ({
    id_proveedor_minero:
      !esOtrosServicios && idProveedor ? Number(idProveedor) : null,
    id_cliente: esOtrosServicios && idCliente ? Number(idCliente) : null,
    id_punto_origen: idPuntoOrigen ? Number(idPuntoOrigen) : null,
    numero_contacto: contacto.trim() || null,
    guia_remitente: guiaRemitente.trim().toUpperCase() || null,
    guia_transportista: guiaTransportista.trim().toUpperCase() || null,
    observaciones: observaciones.trim() || null,
  });

  const handleCrearYPasarABalanza = async () => {
    if (!recepcion) return;
    if (!esOtrosServicios && !idProveedor) {
      notifyError("Debe seleccionar un proveedor minero.");
      return;
    }
    if (correlativoManual && !correlativo.trim()) {
      notifyError("Ingrese el correlativo manual del lote.");
      return;
    }

    const dto: Omit<DTO_CrearLote, "id_empresa"> = {
      ...(particionar ? { particionar: true } : {}),
      ...payloadCorrelativoLote({
        manual: correlativoManual,
        correlativo,
        numeroCorrelativo,
        numeroCorrelativoAuto,
        correlativoAuto,
      }),
      ...buildInfoPayload(),
    };

    setCreando(true);
    try {
      const creado = await onCrearLote(recepcion.id, ID_EMPRESA_DEFAULT, dto);
      if (!creado) return;

      setLoteLocal(creado);
      if (creado.particionado_desde_balanza && creado.primera_particion) {
        setParticionLocal(creado.primera_particion);
      }
      setTabActiva("balanza");
    } finally {
      setCreando(false);
    }
  };

  const handleGuardarInfo = async () => {
    if (!recepcion) return;
    setGuardandoInfo(true);
    try {
      if (particionLocal) {
        const res = await onGuardarInformacionParticion(
          particionLocal.id,
          particionLocal.id_lote_mineral,
          buildInfoPayload(),
        );
        if (res) setParticionLocal(res);
      } else if (loteLocal) {
        const res = await onGuardarInformacionLote(
          recepcion.id,
          loteLocal.id,
          buildInfoPayload(),
        );
        if (res) setLoteLocal(res);
      }
    } finally {
      setGuardandoInfo(false);
    }
  };

  const pesoActualKg = Number(pesoBalanzaTexto) || 0;
  const pesoInicialActual = particionLocal
    ? particionLocal.peso_inicial
    : (loteLocal?.peso_inicial ?? null);
  const pesoFinalActual = particionLocal
    ? particionLocal.peso_final
    : (loteLocal?.peso_final ?? null);
  const pesoNetoActual = particionLocal
    ? particionLocal.peso_neto
    : (loteLocal?.peso_neto ?? null);

  const tienePesoInicial = pesoInicialActual !== null && pesoInicialActual > 0;
  const tienePesoFinal = pesoFinalActual !== null && pesoFinalActual > 0;

  const correlativoActual =
    particionLocal?.correlativo ?? loteLocal?.correlativo ?? "Nuevo Lote";

  const evidenciasActivas = particionLocal
    ? particionLocal.evidencias
    : (loteLocal?.evidencias ?? null);
  const evidenciaInicialGuardada = extraerEvidenciaSlot(
    evidenciasActivas,
    "peso_inicial",
  );
  const evidenciaFinalGuardada = extraerEvidenciaSlot(
    evidenciasActivas,
    "peso_final",
  );

  const guardarTicketEnSlot = async (
    idRecepcion: number,
    etapa: "peso_inicial" | "peso_final",
    esPart: boolean,
    idObjetivo: number,
  ) => {
    const pdfFile = esPart
      ? await onGenerarPdfTicketParticion(idObjetivo, etapa)
      : await onGenerarPdfTicketLote(idObjetivo, etapa);
    if (!pdfFile) return;

    try {
      if (esPart) {
        const actualizado =
          await RecepcionMineralService.guardar_evidencia_peso_particion(
            idObjetivo,
            etapa,
            pdfFile,
          );
        setParticionLocal(actualizado);
        onEvidenciaParticionGuardada(actualizado);
      } else {
        const actualizado =
          await RecepcionMineralService.guardar_evidencia_peso_lote(
            idObjetivo,
            etapa,
            pdfFile,
          );
        setLoteLocal(actualizado);
        onEvidenciaLoteGuardada(idRecepcion, actualizado);
      }
    } catch (e) {
      console.error("Error al guardar PDF del ticket como evidencia:", e);
      notifyError("No se pudo adjuntar el ticket automático como evidencia.");
    }
  };

  const handleConfirmarPesoInicial = async () => {
    if (!recepcion) return;
    if (!Number.isFinite(pesoActualKg) || pesoActualKg <= 0) {
      notifyError("Ingrese o espere un peso inicial mayor a 0 Kg.");
      return;
    }

    const info = buildInfoPayload();
    const archivoManual =
      !guardarTicketInicial && evidenciaInicial
        ? [evidenciaInicial]
        : undefined;
    setSavingPesoInicial(true);
    try {
      if (particionLocal) {
        const res = await onRegistrarPesoInicialParticion(
          particionLocal.id,
          particionLocal.id_lote_mineral,
          {
            peso_inicial: pesoActualKg,
            ...info,
            numero_contacto: info.numero_contacto ?? "",
            evidencias: archivoManual,
          },
        );
        if (res) {
          setParticionLocal(res);
          setEvidenciaInicial(null);
          setPesoBalanzaTexto("");
          onPrintTicketParticion(res.id);
          if (guardarTicketInicial) {
            void guardarTicketEnSlot(
              recepcion.id,
              "peso_inicial",
              true,
              res.id,
            );
          }
        }
      } else if (loteLocal) {
        const res = await onRegistrarPesoInicialLote(
          recepcion.id,
          loteLocal.id,
          {
            peso_inicial: pesoActualKg,
            id_proveedor_minero: info.id_proveedor_minero,
            id_cliente: info.id_cliente,
            id_punto_origen: info.id_punto_origen,
            numero_contacto: info.numero_contacto ?? "",
            guia_remitente: info.guia_remitente,
            guia_transportista: info.guia_transportista,
            observaciones: info.observaciones,
            evidencias: archivoManual,
          },
        );
        if (res) {
          setLoteLocal(res);
          setEvidenciaInicial(null);
          setPesoBalanzaTexto("");
          onPrintTicketLote(res.id);
          if (guardarTicketInicial) {
            void guardarTicketEnSlot(
              recepcion.id,
              "peso_inicial",
              false,
              res.id,
            );
          }
        }
      }
    } finally {
      setSavingPesoInicial(false);
    }
  };

  const handleConfirmarPesoFinal = async () => {
    if (!recepcion) return;
    if (!tienePesoInicial) {
      notifyError(
        `Primero debe confirmar el Peso Inicial (${labelPesoInicial}).`,
      );
      return;
    }
    if (!Number.isFinite(pesoActualKg) || pesoActualKg <= 0) {
      notifyError("Ingrese o espere un peso final mayor a 0 Kg.");
      return;
    }
    if (esDespacho) {
      if (pesoActualKg <= (pesoInicialActual ?? 0)) {
        notifyError(
          "El peso final (bruto) debe ser mayor al peso inicial (tara).",
        );
        return;
      }
    } else if (pesoActualKg >= (pesoInicialActual ?? 0)) {
      notifyError(
        "El peso final (tara) debe ser menor al peso inicial (bruto).",
      );
      return;
    }

    const info = buildInfoPayload();
    const archivoManual =
      !guardarTicketFinal && evidenciaFinal ? [evidenciaFinal] : undefined;
    setSavingPesoFinal(true);
    try {
      if (particionLocal) {
        const res = await onRegistrarPesoFinalParticion(
          particionLocal.id,
          particionLocal.id_lote_mineral,
          {
            peso_final: pesoActualKg,
            ...info,
            numero_contacto: info.numero_contacto ?? "",
            evidencias: archivoManual,
          },
        );
        if (res) {
          setParticionLocal(res);
          setEvidenciaFinal(null);
          setPesoBalanzaTexto("");
          onPrintTicketParticion(res.id);
          if (guardarTicketFinal) {
            void guardarTicketEnSlot(recepcion.id, "peso_final", true, res.id);
          }
        }
      } else if (loteLocal) {
        const res = await onRegistrarPesoFinalLote(recepcion.id, loteLocal.id, {
          peso_final: pesoActualKg,
          id_proveedor_minero: info.id_proveedor_minero,
          id_cliente: info.id_cliente,
          id_punto_origen: info.id_punto_origen,
          numero_contacto: info.numero_contacto ?? "",
          guia_remitente: info.guia_remitente,
          guia_transportista: info.guia_transportista,
          observaciones: info.observaciones,
          evidencias: archivoManual,
        });
        if (res) {
          setLoteLocal(res);
          setEvidenciaFinal(null);
          setPesoBalanzaTexto("");
          onPrintTicketLote(res.id);
          if (guardarTicketFinal) {
            void guardarTicketEnSlot(recepcion.id, "peso_final", false, res.id);
          }
        }
      }
    } finally {
      setSavingPesoFinal(false);
    }
  };

  const handleImprimirTicket = () => {
    if (particionLocal) {
      onPrintTicketParticion(particionLocal.id);
    } else if (loteLocal) {
      onPrintTicketLote(loteLocal.id);
    }
  };

  return (
    <>
      <ModalEstandar
        opened={opened}
        close={() => {
          if (!busy) onClose();
        }}
        closeOnClickOutside={!busy}
        closeOnEscape={!busy}
        withCloseButton={!busy}
        validateClose
        title={
          <Group gap="xs" align="center">
            <Stack gap={0}>
              <Text size="10px" fw={500} c={"teal"} className="tracking-wider">
                PLACA
              </Text>
              <Text fw={800}>{recepcion?.vehiculo_placa}</Text>
            </Stack>
            <Divider orientation="vertical" />
            <Text fw={700} size="md">
              {esNuevo ? "Nuevo Lote" : correlativoActual}
            </Text>
            {esParticion && (
              <Badge size="sm" color="cyan" variant="light">
                PARTICIÓN
              </Badge>
            )}
            {esOtrosServicios && (
              <Badge size="sm" color="violet" variant="light">
                OTROS SERVICIOS
              </Badge>
            )}
          </Group>
        }
        rightSection={
          esNuevo ? (
            <Checkbox
              label="Particionar"
              checked={particionar}
              disabled={busy}
              onChange={(e) => setParticionar(e.currentTarget.checked)}
              color="indigo"
              size="xs"
            />
          ) : undefined
        }
        size="lg"
      >
        <Tabs
          value={tabActiva}
          onChange={(val) => {
            if (val === "informacion" || val === "balanza") {
              setTabActiva(val);
            }
          }}
        >
          <Tabs.List mb="sm">
            <Tabs.Tab
              value="informacion"
              leftSection={<IconInfoCircle size={15} />}
            >
              Información
            </Tabs.Tab>
            <Tabs.Tab
              value="balanza"
              leftSection={<IconScale size={15} />}
              disabled={esNuevo}
            >
              Balanza
            </Tabs.Tab>
          </Tabs.List>

          {/* ── TAB 1: INFORMACIÓN ── */}
          <Tabs.Panel value="informacion">
            <Stack gap="sm">
              {esNuevo && (
                <Paper withBorder p="xs" radius="md">
                  <Stack gap="xs" justify="center">
                    <Grid gutter="xs">
                      <Grid.Col span={{ base: 12, sm: 4.5 }}>
                        <TextInput
                          label="Correlativo"
                          placeholder={
                            loadingCorrelativo
                              ? "Generando..."
                              : "Ej: 26-FB-005"
                          }
                          value={correlativo}
                          onChange={(e) =>
                            setCorrelativo(e.target.value.toUpperCase())
                          }
                          disabled={
                            loadingCorrelativo || busy || !correlativoManual
                          }
                          size="xs"
                          radius="lg"
                        />
                      </Grid.Col>
                      <Grid.Col span={{ base: 12, sm: 4 }}>
                        <NumberInput
                          label="N° Correlativo"
                          value={numeroCorrelativo}
                          onChange={handleNumeroChange}
                          disabled
                          size="xs"
                          radius="lg"
                        />
                      </Grid.Col>
                      <Grid.Col
                        span={{ base: 12, sm: 3.5 }}
                        my={"auto"}
                        className="relative top-2.5"
                      >
                        <Checkbox
                          label="Correlativo manual"
                          checked={correlativoManual}
                          onChange={(e) =>
                            handleCambiarModoCorrelativo(
                              e.currentTarget.checked,
                            )
                          }
                          color="indigo"
                          size="xs"
                          disabled={loadingCorrelativo || busy}
                        />
                      </Grid.Col>
                    </Grid>
                  </Stack>
                </Paper>
              )}

              {/* Dueño del lote: Proveedor o Cliente */}
              {esOtrosServicios ? (
                <Group align="flex-end" gap="xs" wrap="nowrap">
                  <Select
                    style={{ flex: 1 }}
                    label="Cliente"
                    placeholder={
                      loadingCatalogo
                        ? "Cargando clientes..."
                        : "Seleccione cliente"
                    }
                    data={opcionesClientesAgrupadas}
                    value={idCliente}
                    onChange={handleClienteChange}
                    searchable
                    clearable
                    size="xs"
                    radius="lg"
                    disabled={loadingCatalogo || busy}
                    rightSection={
                      loadingCatalogo ? <Loader size={14} /> : undefined
                    }
                    comboboxProps={{ withinPortal: true }}
                  />
                  <Tooltip label="Nuevo cliente" withArrow>
                    <ActionIcon
                      color="indigo"
                      size="input-xs"
                      radius="lg"
                      onClick={() => setOpenClienteModal(true)}
                      disabled={busy}
                    >
                      <IconUserPlus size={14} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              ) : (
                <Group align="flex-end" gap="xs" wrap="nowrap">
                  <Select
                    style={{ flex: 1 }}
                    label="Proveedor Minero"
                    placeholder={
                      loadingCatalogo
                        ? "Cargando proveedores..."
                        : "Seleccione proveedor"
                    }
                    data={opcionesProv}
                    value={idProveedor}
                    onChange={handleProveedorChange}
                    required
                    withAsterisk
                    searchable
                    clearable
                    size="xs"
                    radius="lg"
                    disabled={loadingCatalogo || busy}
                    rightSection={
                      loadingCatalogo ? <Loader size={14} /> : undefined
                    }
                    comboboxProps={{ withinPortal: true }}
                  />
                  <Tooltip label="Nuevo proveedor" withArrow>
                    <ActionIcon
                      color="indigo"
                      size="input-xs"
                      radius="lg"
                      onClick={() => setOpenProveedorModal(true)}
                      disabled={busy}
                    >
                      <IconUserPlus size={14} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              )}

              <Grid gutter="xs">
                <Grid.Col span={{ base: 12, sm: 5 }}>
                  <TextInput
                    label="N° Contacto (opc.)"
                    placeholder="Teléfono de referencia"
                    value={contacto}
                    onChange={(e) => setContacto(e.currentTarget.value)}
                    disabled={busy}
                    size="xs"
                    radius="lg"
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 7 }}>
                  <Group align="flex-end" gap="xs" wrap="nowrap">
                    <Select
                      style={{ flex: 1 }}
                      label="Punto de Origen (opc.)"
                      placeholder={
                        loadingPuntos
                          ? "Cargando..."
                          : "Seleccione punto de origen"
                      }
                      data={
                        idPuntoOrigen &&
                        !puntosOrigen.some((p) => p.value === idPuntoOrigen) &&
                        puntoOrigenFallbackLabel
                          ? [
                              {
                                value: idPuntoOrigen,
                                label: puntoOrigenFallbackLabel,
                              },
                              ...puntosOrigen,
                            ]
                          : puntosOrigen
                      }
                      value={idPuntoOrigen}
                      onChange={setIdPuntoOrigen}
                      searchable
                      clearable
                      size="xs"
                      radius="lg"
                      disabled={loadingPuntos || busy}
                      rightSection={
                        loadingPuntos ? <Loader size={14} /> : undefined
                      }
                      comboboxProps={{ withinPortal: true }}
                    />
                    {((!esOtrosServicios && idProveedor) ||
                      (esOtrosServicios && idCliente)) && (
                      <Tooltip label="Nuevo punto de origen" withArrow>
                        <ActionIcon
                          color="indigo"
                          variant="light"
                          size="input-xs"
                          radius="lg"
                          onClick={() => setOpenPuntoOrigenModal(true)}
                          disabled={busy}
                        >
                          <IconPlus size={14} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </Group>
                </Grid.Col>
              </Grid>

              <Grid gutter="xs">
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <TextInput
                    label="Guía Remitente (opc.)"
                    placeholder="Ej: T001-000123"
                    value={guiaRemitente}
                    onChange={(e) =>
                      setGuiaRemitente(e.currentTarget.value.toUpperCase())
                    }
                    disabled={busy}
                    size="xs"
                    radius="lg"
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <TextInput
                    label="Guía Transportista  (opc.)"
                    placeholder="Ej: V001-000123"
                    value={guiaTransportista}
                    onChange={(e) =>
                      setGuiaTransportista(e.currentTarget.value.toUpperCase())
                    }
                    disabled={busy}
                    size="xs"
                    radius="lg"
                  />
                </Grid.Col>
              </Grid>

              <Textarea
                label="Observaciones"
                placeholder="Observaciones del lote / carga (opcional)"
                value={observaciones}
                onChange={(e) => setObservaciones(e.currentTarget.value)}
                disabled={busy}
                size="xs"
                radius="lg"
                autosize
                minRows={2}
              />

              <Group justify="flex-end" gap="xs" mt="xs">
                <Button
                  variant="subtle"
                  color="gray"
                  size="xs"
                  radius="lg"
                  disabled={busy}
                  onClick={onClose}
                >
                  Cerrar
                </Button>
                {esNuevo ? (
                  <Button
                    color="indigo"
                    size="xs"
                    radius="lg"
                    loading={creando}
                    disabled={
                      busy ||
                      loadingCorrelativo ||
                      (!esOtrosServicios && !idProveedor) ||
                      (correlativoManual && !correlativo.trim())
                    }
                    onClick={() => void handleCrearYPasarABalanza()}
                    leftSection={<IconArrowNarrowRight size={16} />}
                  >
                    Registrar y pasar a balanza
                  </Button>
                ) : (
                  <Button
                    color="indigo"
                    size="xs"
                    radius="lg"
                    loading={guardandoInfo}
                    disabled={busy}
                    onClick={() => void handleGuardarInfo()}
                    leftSection={<IconCheck size={14} />}
                  >
                    Guardar información
                  </Button>
                )}
              </Group>
            </Stack>
          </Tabs.Panel>

          {/* ── TAB 2: BALANZA ── */}
          <Tabs.Panel value="balanza">
            <Stack gap="sm">
              <DisplayBalanzaDigital
                valorKg={pesoActualKg}
                valorTexto={pesoBalanzaTexto}
                automatico={pesoAutomatico}
                onAutomaticoChange={setPesoAutomatico}
                hayLectura={hayLectura}
                onValorManualChange={setPesoBalanzaTexto}
                disabled={busy}
                etiquetaActiva={
                  !tienePesoInicial
                    ? `Peso Inicial (${labelPesoInicial})`
                    : `Peso Final (${labelPesoFinal})`
                }
              />

              <Grid gutter="xs">
                <Grid.Col span={4}>
                  <Paper withBorder p="xs" radius="md">
                    <Text size="10px" c="dimmed" fw={700} tt="uppercase">
                      {labelPesoInicial}
                    </Text>
                    <Text
                      size="sm"
                      fw={700}
                      c={tienePesoInicial ? "teal.3" : "dimmed"}
                    >
                      {formatKg(pesoInicialActual)}
                    </Text>
                  </Paper>
                </Grid.Col>
                <Grid.Col span={4}>
                  <Paper withBorder p="xs" radius="md">
                    <Text size="10px" c="dimmed" fw={700} tt="uppercase">
                      {labelPesoFinal}
                    </Text>
                    <Text
                      size="sm"
                      fw={700}
                      c={tienePesoFinal ? "teal.3" : "dimmed"}
                    >
                      {formatKg(pesoFinalActual)}
                    </Text>
                  </Paper>
                </Grid.Col>
                <Grid.Col span={4}>
                  <Paper withBorder p="xs" radius="md">
                    <Text size="10px" c="dimmed" fw={700} tt="uppercase">
                      Neto
                    </Text>
                    <Text
                      size="sm"
                      fw={800}
                      c={
                        pesoNetoActual && pesoNetoActual > 0
                          ? "green.4"
                          : "dimmed"
                      }
                    >
                      {formatKg(pesoNetoActual)}
                    </Text>
                  </Paper>
                </Grid.Col>
              </Grid>

              <Grid gutter="xs">
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <Paper withBorder p="xs" radius="md" h="100%">
                    <Stack gap="xs">
                      <Group justify="space-between">
                        <Text size="xs" fw={700}>
                          {`1. Peso Inicial (${labelPesoInicial})`}
                        </Text>
                        {tienePesoInicial && (
                          <Badge size="xs" color="teal" variant="light">
                            Registrado
                          </Badge>
                        )}
                      </Group>
                      <Checkbox
                        label="Guardar ticket"
                        checked={guardarTicketInicial}
                        onChange={(e) => {
                          const checked = e.currentTarget.checked;
                          setGuardarTicketInicial(checked);
                          if (checked) setEvidenciaInicial(null);
                        }}
                        color="teal"
                        size="xs"
                        disabled={busy}
                      />
                      <FileInput
                        size="xs"
                        radius="lg"
                        clearable
                        leftSection={<IconUpload size={14} />}
                        placeholder={
                          guardarTicketInicial
                            ? "Se guardará el ticket automáticamente"
                            : "Seleccionar archivo..."
                        }
                        accept="image/*,application/pdf"
                        value={evidenciaInicial}
                        onChange={setEvidenciaInicial}
                        disabled={busy || guardarTicketInicial}
                      />
                      {evidenciaInicialGuardada?.url && (
                        <Anchor
                          href={evidenciaInicialGuardada.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                          c="teal.4"
                        >
                          <Group gap={4} wrap="nowrap">
                            <IconExternalLink size={12} />
                            <span>
                              Ver evidencia:{" "}
                              {evidenciaInicialGuardada.nombre_original ||
                                "Ticket inicial"}
                            </span>
                          </Group>
                        </Anchor>
                      )}
                      <Button
                        size="xs"
                        radius="lg"
                        color={tienePesoInicial ? "orange" : "teal"}
                        loading={savingPesoInicial}
                        disabled={busy || pesoActualKg <= 0}
                        onClick={() => void handleConfirmarPesoInicial()}
                        leftSection={<IconScale size={14} />}
                      >
                        {tienePesoInicial
                          ? `Actualizar ${labelPesoInicial}`
                          : `Confirmar ${labelPesoInicial}`}
                      </Button>
                    </Stack>
                  </Paper>
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <Paper withBorder p="xs" radius="md" h="100%">
                    <Stack gap="xs">
                      <Group justify="space-between">
                        <Text size="xs" fw={700}>
                          {`2. Peso Final (${labelPesoFinal})`}
                        </Text>
                        {tienePesoFinal && (
                          <Badge size="xs" color="green" variant="light">
                            Registrado
                          </Badge>
                        )}
                      </Group>
                      <Checkbox
                        label="Guardar ticket"
                        checked={guardarTicketFinal}
                        onChange={(e) => {
                          const checked = e.currentTarget.checked;
                          setGuardarTicketFinal(checked);
                          if (checked) setEvidenciaFinal(null);
                        }}
                        color="green"
                        size="xs"
                        disabled={busy || !tienePesoInicial}
                      />
                      <FileInput
                        size="xs"
                        radius="lg"
                        clearable
                        leftSection={<IconUpload size={14} />}
                        placeholder={
                          guardarTicketFinal
                            ? "Se guardará el ticket automáticamente"
                            : "Seleccionar archivo..."
                        }
                        accept="image/*,application/pdf"
                        value={evidenciaFinal}
                        onChange={setEvidenciaFinal}
                        disabled={
                          busy || !tienePesoInicial || guardarTicketFinal
                        }
                      />
                      {evidenciaFinalGuardada?.url && (
                        <Anchor
                          href={evidenciaFinalGuardada.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                          c="green.4"
                        >
                          <Group gap={4} wrap="nowrap">
                            <IconExternalLink size={12} />
                            <span>
                              Ver evidencia:{" "}
                              {evidenciaFinalGuardada.nombre_original ||
                                "Ticket final"}
                            </span>
                          </Group>
                        </Anchor>
                      )}
                      <Button
                        size="xs"
                        radius="lg"
                        color={tienePesoFinal ? "yellow" : "green"}
                        loading={savingPesoFinal}
                        disabled={
                          busy || !tienePesoInicial || pesoActualKg <= 0
                        }
                        onClick={() => void handleConfirmarPesoFinal()}
                        leftSection={<IconCheck size={14} />}
                      >
                        {tienePesoFinal
                          ? `Actualizar ${labelPesoFinal}`
                          : `Confirmar ${labelPesoFinal}`}
                      </Button>
                    </Stack>
                  </Paper>
                </Grid.Col>
              </Grid>

              <Group justify="space-between" mt="xs">
                <Button
                  variant="light"
                  color="indigo"
                  size="xs"
                  radius="lg"
                  leftSection={<IconPrinter size={14} />}
                  disabled={!tienePesoInicial || busy}
                  onClick={handleImprimirTicket}
                >
                  Imprimir ticket
                </Button>
                <Button
                  variant="subtle"
                  color="gray"
                  size="xs"
                  radius="lg"
                  disabled={busy}
                  onClick={onClose}
                >
                  Cerrar
                </Button>
              </Group>
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </ModalEstandar>

      <ModalEstandar
        opened={openProveedorModal}
        close={() => setOpenProveedorModal(false)}
        title="Registrar proveedor minero"
        size="lg"
        zIndex={1200}
      >
        <RegistroProveedorMineroSimple
          onCancel={() => setOpenProveedorModal(false)}
          onSuccess={handleCreatedProveedor}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openClienteModal}
        close={() => setOpenClienteModal(false)}
        title="Registrar nuevo cliente"
        size="lg"
        zIndex={1200}
      >
        <RegistroPlanta
          onCancel={() => setOpenClienteModal(false)}
          onSuccess={handleCreatedCliente}
        />
      </ModalEstandar>

      <ModalEstandar
        opened={openPuntoOrigenModal}
        close={() => setOpenPuntoOrigenModal(false)}
        title="Registrar punto de origen"
        size="md"
        zIndex={1200}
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
    </>
  );
};
