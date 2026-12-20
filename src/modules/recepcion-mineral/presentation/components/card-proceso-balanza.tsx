import { useMemo, useState } from "react";
import {
  Grid,
  Paper,
  Text,
  Button,
  Group,
  ActionIcon,
  Select,
  Badge,
  Tooltip,
  Loader,
} from "@mantine/core";
import {
  IconTrash,
  IconPlus,
  IconBarcode,
  IconCalendarTime,
  IconUserPlus,
  IconTruck,
  IconBuildingFactory,
  IconCar,
  IconFileText,
  IconTicket,
} from "@tabler/icons-react";
import { useNotify } from "../../../../hooks/useNotify";
import { useTicketIngresoVehiculo } from "../../../../hooks/useTicketIngresoVehiculo";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { ModalSeleccionTicketIngreso } from "../../../../presentation/utils/modal-seleccion-ticket-ingreso";
import type { RES_TicketIngresoDisponible } from "../../../../service/responses/ticket-ingreso-vehiculo";
import { ArchivoCard } from "../../../../presentation/utils/archivo/archivo-card";
import { RegistroConductor } from "../../../../presentation/utils/registro-conductor";
import { RegistroVehiculoSimple } from "../../../../presentation/utils/registro-vehiculo-simple";
import { RegistroTipoVehiculoSimple } from "../../../../presentation/utils/registro-tipo-vehiculo-simple";
import { RegistroEmpresaTransporte } from "../../../../presentation/utils/registro-empresa-transporte";
import { ParticionCardInline } from "./particion-card-inline";
import { buildLotePadreVirtual as construirLotePadreVirtual } from "../utils/lote-padre-virtual";
import type { RES_EmpresaTransporte } from "../../../../service/responses/empresa-transporte";
import type { RES_TipoVehiculo } from "../../../../service/responses/tipo-vehiculo";
import type { RES_Vehiculo } from "../../../../service/responses/vehiculo";
import type { RES_Conductor } from "../../../../service/responses/conductor";
import { RecepcionMineralService } from "../../service/recepcion-mineral.service";
import type {
  RES_LoteMineral,
  RES_ParticionBalanza,
  RecepcionMineralResponse,
  LoteOParticionEnUnidad,
  RES_DespachoDisponible,
} from "../../service/recepcion-mineral.responses";
import type { DTO_ActualizarTipoIngreso } from "../../service/recepcion-mineral.requests";

interface CardProcesoBalanzaProps {
  ru: RecepcionMineralResponse;
  empresas: RES_EmpresaTransporte[];
  tiposVehiculo: RES_TipoVehiculo[];
  vehiculos: RES_Vehiculo[];
  conductores: RES_Conductor[];
  setSelectedRecepcionIdForLote: (id: number) => void;
  setCondicionModalOpen: (val: boolean) => void;
  deletingLoteId: number | null;
  closingProcesoId: number | null;
  validarCampo: (id: number, field: string, value: unknown) => Promise<void>;
  actualizarTipoIngreso: (
    id: number,
    tipoIngreso: DTO_ActualizarTipoIngreso["tipo_ingreso"],
    idDespacho?: number | null,
  ) => Promise<boolean>;
  eliminarLote: (recepcionId: number, loteId: number) => void | Promise<void>;
  printTicketBalanza: (loteId: number) => void;
  printTicketBalanzaParticion: (idParticion: number) => void;
  setActiveLotePesoInicial: (lote: RES_LoteMineral) => void;
  setActiveLotePesoFinal: (lote: RES_LoteMineral) => void;
  setActiveParticionPesoInicial: (
    p: RES_ParticionBalanza,
    lote: RES_LoteMineral,
  ) => void;
  setActiveParticionPesoFinal: (
    p: RES_ParticionBalanza,
    lote: RES_LoteMineral,
  ) => void;
  cerrarProceso: (recepcionId: number) => Promise<void>;
  deletingParticionId: number | null;
  eliminarParticion: (idParticion: number, idLotePadre: number) => void;
  isDragOver: boolean;
  onDragOverRecepcion: (idRecepcion: number) => void;
  onDragLeaveRecepcion: (idRecepcion: number) => void;
  /**
   * Helper que combina lotes regulares + particiones de esta unidad en una lista
   * unificada para el grid de "Lotes".
   */
  getLotesYParticionesDeUnidad: (
    ru: RecepcionMineralResponse,
  ) => LoteOParticionEnUnidad[];
  /**
   * Helper que decide si la unidad está lista para cerrar proceso (considera
   * particiones pendientes de pesar).
   */
  canCloseProcesoRecepcion: (ru: RecepcionMineralResponse) => boolean;
}

const formatNumber = (n: number) => n.toLocaleString();

export const CardProcesoBalanza = ({
  ru,
  empresas,
  tiposVehiculo,
  vehiculos,
  conductores,
  setSelectedRecepcionIdForLote,
  setCondicionModalOpen,
  deletingLoteId,
  closingProcesoId,
  validarCampo,
  actualizarTipoIngreso,
  eliminarLote,
  printTicketBalanza,
  printTicketBalanzaParticion,
  setActiveLotePesoInicial,
  setActiveLotePesoFinal,
  setActiveParticionPesoInicial,
  setActiveParticionPesoFinal,
  cerrarProceso,
  deletingParticionId,
  eliminarParticion,

  onDragOverRecepcion,
  onDragLeaveRecepcion,
  getLotesYParticionesDeUnidad,
  canCloseProcesoRecepcion,
}: CardProcesoBalanzaProps) => {
  const { notifyError } = useNotify();
  const { printTicketIngreso, imprimirTicketPorProveedor } =
    useTicketIngresoVehiculo();
  const [imprimiendoTicket, setImprimiendoTicket] = useState(false);
  const [modalSeleccionTicketOpen, setModalSeleccionTicketOpen] =
    useState(false);
  const [ticketsDisponibles, setTicketsDisponibles] = useState<
    RES_TicketIngresoDisponible[]
  >([]);
  const [idProveedorImprimiendo, setIdProveedorImprimiendo] = useState<
    number | null
  >(null);

  const itemsAMostrar = useMemo(
    () => getLotesYParticionesDeUnidad(ru),
    [getLotesYParticionesDeUnidad, ru],
  );
  const totalAMostrar = itemsAMostrar.length;

  // Re-exponer el helper del hook con un nombre local para los `disabled` del botón.
  const canCloseProceso = canCloseProcesoRecepcion;

  const formatPlacaInput = (val: string): string => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length <= 3) return clean;
    return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
  };

  // Los inputs siempre son editables; el guardado es automático al cambiar select (onChange) o al perder foco (onBlur).
  // El tipo_ingreso puede llegar null desde vigilancia y ser asignado o cambiado desde balanza.
  const [condIng, setCondIng] = useState(ru.tipo_ingreso || "");
  const [savingTipoIngreso, setSavingTipoIngreso] = useState(false);
  const [despachosDisponibles, setDespachosDisponibles] = useState<
    RES_DespachoDisponible[]
  >([]);
  const [loadingDespachos, setLoadingDespachos] = useState(false);
  const [idDespachoSel, setIdDespachoSel] = useState<string | null>(
    ru.id_despacho ? String(ru.id_despacho) : null,
  );

  const cargarDespachosDisponibles = async () => {
    setLoadingDespachos(true);
    try {
      const data = await RecepcionMineralService.get_despachos_disponibles();
      setDespachosDisponibles(data);
    } catch (e) {
      console.error("Error al cargar despachos disponibles", e);
      notifyError("No se pudieron cargar los despachos disponibles.");
    } finally {
      setLoadingDespachos(false);
    }
  };

  const handleCambioTipoIngreso = async (val: string | null) => {
    const nuevo = (val || "") as "" | DTO_ActualizarTipoIngreso["tipo_ingreso"];
    setCondIng(nuevo);
    if (!nuevo) return;

    if (nuevo === "Despacho de Mineral") {
      setIdDespachoSel(ru.id_despacho ? String(ru.id_despacho) : null);
      void cargarDespachosDisponibles();
      return;
    }

    setSavingTipoIngreso(true);
    try {
      const ok = await actualizarTipoIngreso(ru.id, nuevo, null);
      if (!ok) {
        setCondIng(ru.tipo_ingreso || "");
      }
    } finally {
      setSavingTipoIngreso(false);
    }
  };

  const handleConfirmarDespacho = async () => {
    if (!idDespachoSel) {
      notifyError("Debe seleccionar un despacho disponible.");
      return;
    }
    setSavingTipoIngreso(true);
    try {
      const ok = await actualizarTipoIngreso(
        ru.id,
        "Despacho de Mineral",
        Number(idDespachoSel),
      );
      if (!ok) {
        setCondIng(ru.tipo_ingreso || "");
      }
    } finally {
      setSavingTipoIngreso(false);
    }
  };
  const [selectedPlaca, setSelectedPlaca] = useState<string>(
    formatPlacaInput(ru.vehiculo_placa || ""),
  );
  const [idVehiculoCarreta, setIdVehiculoCarreta] = useState<string | null>(
    ru.id_vehiculo_carreta ? String(ru.id_vehiculo_carreta) : null,
  );
  const [idEmp, setIdEmp] = useState<string>(
    ru.id_empresa_transporte ? String(ru.id_empresa_transporte) : "",
  );
  const [idTip, setIdTip] = useState<string>(
    ru.id_tipo_vehiculo ? String(ru.id_tipo_vehiculo) : "",
  );
  const [idCond, setIdCond] = useState<string>(
    ru.id_conductor ? String(ru.id_conductor) : "",
  );

  const [openNewConductorModal, setOpenNewConductorModal] = useState(false);
  const [openNewVehiculoModal, setOpenNewVehiculoModal] = useState(false);
  const [openNewTipoVehiculoModal, setOpenNewTipoVehiculoModal] =
    useState(false);
  const [openNewEmpresaTransporteModal, setOpenNewEmpresaTransporteModal] =
    useState(false);
  const [openNewCarretaModal, setOpenNewCarretaModal] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);

  // Listas de "recién agregados" para que aparezcan en el Select sin esperar un re-fetch del padre.
  const [conductoresAdded, setConductoresAdded] = useState<RES_Conductor[]>([]);
  const [vehiculosAdded, setVehiculosAdded] = useState<RES_Vehiculo[]>([]);
  const [empresasAdded, setEmpresasAdded] = useState<RES_EmpresaTransporte[]>(
    [],
  );
  const [tiposVehiculoAdded, setTiposVehiculoAdded] = useState<
    RES_TipoVehiculo[]
  >([]);

  // Fusionar prop (catálogo del padre) + recién agregados en este card, deduplicando por id.
  const empresasData = useMemo(() => {
    const map = new Map<number, RES_EmpresaTransporte>();
    for (const e of empresas) {
      if (typeof e.id_empresa_transporte === "number")
        map.set(e.id_empresa_transporte, e);
    }
    for (const e of empresasAdded) {
      map.set(e.id_empresa_transporte, e);
    }
    return Array.from(map.values());
  }, [empresas, empresasAdded]);

  const tiposVehiculoData = useMemo(() => {
    const map = new Map<number, RES_TipoVehiculo>();
    for (const t of tiposVehiculo) {
      if (typeof t.id_tipo_vehiculo === "number")
        map.set(t.id_tipo_vehiculo, t);
    }
    for (const t of tiposVehiculoAdded) {
      map.set(t.id_tipo_vehiculo, t);
    }
    return Array.from(map.values());
  }, [tiposVehiculo, tiposVehiculoAdded]);

  const vehiculosData = useMemo(() => {
    const map = new Map<number, RES_Vehiculo>();
    for (const v of vehiculos) {
      if (typeof v.id_vehiculo === "number") map.set(v.id_vehiculo, v);
    }
    for (const v of vehiculosAdded) {
      map.set(v.id_vehiculo, v);
    }
    return Array.from(map.values());
  }, [vehiculos, vehiculosAdded]);

  const conductoresData = useMemo(() => {
    const map = new Map<number, RES_Conductor>();
    for (const c of conductores) {
      if (typeof c.id_conductor === "number") map.set(c.id_conductor, c);
    }
    for (const c of conductoresAdded) {
      map.set(c.id_conductor, c);
    }
    return Array.from(map.values());
  }, [conductores, conductoresAdded]);

  // Vehículos de tipo NO carreta (es_carreta = 0/NULL) para el dropdown "Vehículo" (tractor).
  // El backend serializa TINYINT(1) como número 0/1 (no boolean), mismo patrón que
  // `guias-primer-tramo`. Falsy/null cuentan como no carreta.
  const vehiculosTractor = useMemo(
    () =>
      vehiculosData.filter((v) => !v.es_carreta || Number(v.es_carreta) === 0),
    [vehiculosData],
  );

  // Vehículos de tipo carreta (es_carreta === 1) para el dropdown "Vehículo Carreta".
  const vehiculosCarreta = useMemo(
    () => vehiculosData.filter((v) => Number(v.es_carreta) === 1),
    [vehiculosData],
  );

  // id_tipo_vehiculo del TipoVehiculo con es_carreta=1 (resuelto eagerly).
  const idTipoVehiculoCarreta = useMemo(
    () =>
      tiposVehiculoData.find((t) => Number(t.es_carreta) === 1)
        ?.id_tipo_vehiculo ?? null,
    [tiposVehiculoData],
  );

  const handleSaveField = async (field: string, value: unknown) => {
    try {
      await validarCampo(ru.id, field, value);
    } catch (e) {
      console.error(e);
      notifyError("No se pudo guardar el cambio.");
    }
  };

  const handleCreatedConductor = (c: RES_Conductor) => {
    setConductoresAdded((prev) => {
      const sinDuplicado = prev.filter(
        (x) => x.id_conductor !== c.id_conductor,
      );
      return [c, ...sinDuplicado];
    });
    setIdCond(String(c.id_conductor));
    handleSaveField("conductor", c.id_conductor);
    setOpenNewConductorModal(false);
  };

  const handleCreatedVehiculo = (v: RES_Vehiculo) => {
    setVehiculosAdded((prev) => {
      const sinDuplicado = prev.filter((x) => x.id_vehiculo !== v.id_vehiculo);
      return [v, ...sinDuplicado];
    });
    const placa = v.placa || "";
    setSelectedPlaca(placa);
    handleSaveField("placa", placa);
    setOpenNewVehiculoModal(false);
  };

  const handleCreatedCarreta = (v: RES_Vehiculo) => {
    setVehiculosAdded((prev) => {
      const sinDuplicado = prev.filter((x) => x.id_vehiculo !== v.id_vehiculo);
      return [v, ...sinDuplicado];
    });
    setIdVehiculoCarreta(String(v.id_vehiculo));
    handleSaveField("id_vehiculo_carreta", v.id_vehiculo);
    setOpenNewCarretaModal(false);
  };

  const handleCreatedTipoVehiculo = (t: RES_TipoVehiculo) => {
    setTiposVehiculoAdded((prev) => {
      const sinDuplicado = prev.filter(
        (x) => x.id_tipo_vehiculo !== t.id_tipo_vehiculo,
      );
      return [t, ...sinDuplicado];
    });
    setIdTip(String(t.id_tipo_vehiculo));
    handleSaveField("tipo_vehiculo", t.id_tipo_vehiculo);
    setOpenNewTipoVehiculoModal(false);
  };

  const handleCreatedEmpresaTransporte = (e: RES_EmpresaTransporte) => {
    setEmpresasAdded((prev) => {
      const sinDuplicado = prev.filter(
        (x) => x.id_empresa_transporte !== e.id_empresa_transporte,
      );
      return [e, ...sinDuplicado];
    });
    setIdEmp(String(e.id_empresa_transporte));
    handleSaveField("empresa_transporte", e.id_empresa_transporte);
    setOpenNewEmpresaTransporteModal(false);
  };

  const handleVehiculoChange = (val: string | null) => {
    setSelectedPlaca(val || "");
    if (val) {
      handleSaveField("placa", val);
    }
  };

  const idEmpresaTransporteActual = idEmp ? Number(idEmp) : null;
  const idTipoVehiculoActual = idTip ? Number(idTip) : null;

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all h-[30px] text-xs",
    label: "text-zinc-300 mb-1 font-semibold text-xs ml-0.5",
  };

  const selectInputClasses = {
    ...fieldClasses,
    input: `${fieldClasses.input} [&_input]:text-xs`,
    dropdown: "bg-zinc-950 border-zinc-800 text-white",
    option:
      "hover:bg-zinc-900 text-zinc-300 text-xs data-[selected]:bg-indigo-600 data-[selected]:text-white",
  };

  const unitClosed = ru.estado_pesaje === "Pesado";
  const esProgramacion = ru.es_programacion === 1;

  const tieneDocumentos =
    Boolean(ru.documentos_programacion?.guia_remitente) ||
    Boolean(ru.documentos_programacion?.guia_transportista) ||
    (ru.guias ?? []).some(
      (g) =>
        Boolean(g.guia_remitente_archivo) ||
        Boolean(g.guia_transportista_archivo),
    );
  // El ticket vehicular se genera al confirmar la llegada de la unidad a
  // planta; sin ticket no hay nada que ver (y el backend no debe crearlo).
  const tieneTicket = Boolean(
    ru.id_ticket_recepcion_unidades && ru.ticket_correlativo,
  );
  const placaHeader = formatPlacaInput(ru.vehiculo_placa || "");

  /**
   * Construye un lote padre virtual con los campos heredados que el backend
   * hidrata en cada partición. Se usa para pasar a ModalPesoParticion, que
   * requiere un RES_LoteMineral completo.
   */
  const buildLotePadreVirtual = (
    idLotePadre: number,
    p: RES_ParticionBalanza,
    idProveedorUnidad: number | null,
  ): RES_LoteMineral =>
    construirLotePadreVirtual(idLotePadre, p, idProveedorUnidad, ru);

  /**
   * Renderiza un card de LOTE regular dentro del grid unificado.
   * Equivalente al antiguo bloque inline de `lotesAMostrar.map`.
   */
  const renderLoteCard = (lote: RES_LoteMineral) => (
    <Paper
      key={`lote-${lote.id}`}
      radius="md"
      p="xs"
      className="bg-zinc-950/30 border border-zinc-800/80"
    >
      <div className="flex items-center justify-between gap-1.5">
        <Group gap={2}>
          <Badge
            variant="light"
            color="indigo"
            size="sm"
            radius="sm"
            className="font-mono font-bold text-[10px]"
          >
            {lote.correlativo}
          </Badge>
          <Tooltip label="Imprimir ticket" withArrow>
            <ActionIcon
              variant="subtle"
              color="indigo"
              radius="sm"
              size="sm"
              onClick={() => printTicketBalanza(lote.id)}
              className="text-indigo-300 hover:bg-indigo-500/10"
            >
              <IconBarcode size={12} />
            </ActionIcon>
          </Tooltip>
        </Group>
        <Tooltip label="Eliminar lote" withArrow>
          <ActionIcon
            color="red"
            variant="subtle"
            radius="sm"
            size="sm"
            loading={deletingLoteId === lote.id}
            onClick={() => eliminarLote(ru.id, lote.id)}
          >
            <IconTrash size={12} />
          </ActionIcon>
        </Tooltip>
      </div>

      <div className="grid grid-cols-2 gap-1.5 mt-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <Text size="9px" c="white" className="uppercase font-bold shrink-0">
            Inicial
          </Text>
          {lote.peso_inicial !== null ? (
            <Badge
              variant="gradient"
              gradient={{ from: "teal", to: "green", deg: 45 }}
              size="sm"
              radius="sm"
              className="font-bold text-zinc-950 px-1.5 py-1 shadow-sm shadow-emerald-500/10"
            >
              {formatNumber(lote.peso_inicial)} Kg
            </Badge>
          ) : (
            <Button
              size="compact-xs"
              radius="sm"
              onClick={() => setActiveLotePesoInicial(lote)}
              className="bg-linear-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-zinc-950 font-extrabold shadow-sm shadow-amber-500/10 h-4 text-[9px] px-1.5"
            >
              Pesar
            </Button>
          )}
        </div>
        <div className="flex items-center justify-between gap-1.5">
          <Text size="9px" c="white" className="uppercase font-bold shrink-0">
            Final
          </Text>
          {lote.peso_final !== null ? (
            <Badge
              variant="gradient"
              gradient={{ from: "teal", to: "green", deg: 45 }}
              size="sm"
              radius="sm"
              className="font-bold text-zinc-950 px-1.5 py-1 shadow-sm shadow-emerald-500/10"
            >
              {formatNumber(lote.peso_final)} Kg
            </Badge>
          ) : lote.peso_inicial !== null ? (
            <Button
              size="compact-xs"
              radius="sm"
              onClick={() => setActiveLotePesoFinal(lote)}
              className="bg-linear-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-zinc-950 font-extrabold shadow-sm shadow-amber-500/10 h-4 text-[9px] px-1.5"
            >
              Pesar
            </Button>
          ) : (
            <Text size="10px" c="white">
              ---
            </Text>
          )}
        </div>
      </div>
    </Paper>
  );

  /**
   * Renderiza un card de PARTICIÓN dentro del grid unificado (mismo grid que los
   * lotes regulares). Diferenciado visualmente con la pill "A/B/C..." y el correlativo
   * completo con sufijo.
   */
  const renderParticionCard = (particion: RES_ParticionBalanza) => {
    const idLotePadre = particion.id_lote_mineral;
    const lotePadreReal = ru.lotes?.find((l) => l.id === idLotePadre);
    // Prioridad: padre (vía JOIN del backend) > lote padre en ru.lotes > unidad destino.
    // El padre es la fuente de verdad porque al pesar la primera partición los datos
    // se persisten en lote_mineral y el backend los hidrata en cada listado.
    const proveedorUnidad =
      particion.id_proveedor_minero ??
      lotePadreReal?.id_proveedor_minero ??
      lotePadreReal?.id_proveedor_minero_recepcion ??
      ru.id_proveedor_minero ??
      null;

    const lotePadreVirtual = buildLotePadreVirtual(
      idLotePadre,
      {
        ...particion,
        observaciones:
          particion.observaciones ?? lotePadreReal?.observaciones ?? null,
      },
      proveedorUnidad,
    );
    return (
      <ParticionCardInline
        key={`part-${particion.id}`}
        particion={particion}
        lotePadreVirtual={lotePadreVirtual}
        onPesarInicial={(part) =>
          setActiveParticionPesoInicial(part, lotePadreVirtual)
        }
        onPesarFinal={(part) =>
          setActiveParticionPesoFinal(part, lotePadreVirtual)
        }
        onImprimirTicket={(part) => printTicketBalanzaParticion(part.id)}
        onEliminar={(part) => eliminarParticion(part.id, idLotePadre)}
        deletingParticionId={deletingParticionId}
      />
    );
  };

  return (
    <Paper
      key={ru.id}
      data-unidad-id={ru.id}
      onDragOver={(e) => {
        const hasLoteType = e.dataTransfer.types.includes(
          "application/lote-particionar",
        );
        console.log("[DRAG-DIAG] Paper onDragOver", {
          unidadId: ru.id,
          hasLoteType,
          targetTag: (e.target as HTMLElement | null)?.tagName,
        });
        if (hasLoteType) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          onDragOverRecepcion(ru.id);
        }
      }}
      onDragLeave={() => {
        console.log("[DRAG-DIAG] Paper onDragLeave", { unidadId: ru.id });
        onDragLeaveRecepcion(ru.id);
      }}
      onDrop={(e) => {
        const idLoteStr = e.dataTransfer.getData(
          "application/lote-particionar",
        );
        const hasLoteType = e.dataTransfer.types.includes(
          "application/lote-particionar",
        );
        console.log("[DRAG-DIAG] Paper onDrop", {
          unidadId: ru.id,
          hasLoteType,
          idLoteStr,
          targetTag: (e.target as HTMLElement | null)?.tagName,
        });
        if (idLoteStr) {
          e.preventDefault();
          onDragLeaveRecepcion(ru.id);
          // Lógica de drop: delega al consumidor (page.tsx).
          // Acá solo leemos; el page.tsx ya configuró el listener.
        }
      }}
      className={`bg-zinc-950/40 shadow-lg flex flex-col gap-2 transition-all `}
    >
      {/* Layout 2 columnas */}
      <Grid columns={24} gutter="xs">
        {/* === Columna Izquierda: Datos de la unidad (Condición siempre bloqueada; resto bloqueado si es programación) === */}
        <Grid.Col span={{ base: 24, md: 7 }}>
          <Paper
            radius="md"
            p="xs"
            className="bg-zinc-900/30 border border-zinc-800/80 h-full"
          >
            <Group
              justify="space-between"
              align="center"
              className="px-1 mb-1.5"
            >
              <Group gap={6} align="center">
                <div className="w-2 h-2 rounded-full animate-pulse bg-amber-400 shadow-[0_0_6px_#fbbf24]" />
                <Text size="12px" fw={700} className="text-white font-mono">
                  {placaHeader}
                </Text>
                <Tooltip
                  label={
                    tieneDocumentos
                      ? "Ver documentos de programación"
                      : "Esta recepción no tiene documentos de programación"
                  }
                  withArrow
                >
                  <ActionIcon
                    variant="subtle"
                    color="indigo"
                    radius="sm"
                    size="sm"
                    onClick={() => setDocsModalOpen(true)}
                    disabled={!tieneDocumentos}
                    className={
                      tieneDocumentos
                        ? "text-indigo-300 hover:bg-indigo-500/10"
                        : "text-zinc-700 opacity-30 cursor-not-allowed"
                    }
                    aria-label="Documentos de programación"
                  >
                    <IconFileText size={16} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip
                  label={
                    tieneTicket
                      ? `Ver ticket de ingreso vehicular${
                          ru.ticket_correlativo
                            ? ` · ${ru.ticket_correlativo}`
                            : ""
                        }`
                      : "Esta unidad todavía no tiene ticket de ingreso vehicular"
                  }
                  withArrow
                >
                  <ActionIcon
                    variant="subtle"
                    color="indigo"
                    radius="sm"
                    size="sm"
                    onClick={() => {
                      setImprimiendoTicket(true);
                      void imprimirTicketPorProveedor(ru.id, (tickets) => {
                        setTicketsDisponibles(tickets);
                        setModalSeleccionTicketOpen(true);
                      }).finally(() => setImprimiendoTicket(false));
                    }}
                    disabled={!tieneTicket || imprimiendoTicket}
                    loading={imprimiendoTicket}
                    className={
                      tieneTicket
                        ? "text-indigo-300 hover:bg-indigo-500/10"
                        : "text-zinc-700 opacity-30 cursor-not-allowed"
                    }
                    aria-label="Ticket de ingreso vehicular"
                  >
                    <IconTicket size={16} />
                  </ActionIcon>
                </Tooltip>
              </Group>
              <Text size="11px" className="text-white font-mono">
                {ru.fecha_hora_ingreso}
              </Text>
            </Group>
            <Grid gutter="xs">
              {/* Tipo de Ingreso (editable en balanza; vigilancia puede dejarlo null) */}
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select
                  label="Tipo de Ingreso"
                  placeholder="Sin asignar"
                  data={[
                    "Recepción de Mineral",
                    "Despacho de Mineral",
                    "Otros Servicios",
                  ]}
                  value={condIng || null}
                  onChange={(val) => {
                    void handleCambioTipoIngreso(val);
                  }}
                  size="xs"
                  radius="lg"
                  classNames={selectInputClasses}
                  comboboxProps={{ withinPortal: true }}
                  disabled={savingTipoIngreso}
                  rightSection={
                    savingTipoIngreso ? <Loader size={14} /> : undefined
                  }
                />
                {!condIng && (
                  <Text size="9px" c="yellow.4" mt={2}>
                    Asigne el tipo de ingreso.
                  </Text>
                )}
              </Grid.Col>

              {condIng === "Despacho de Mineral" && (
                <Grid.Col span={12}>
                  <div className="bg-yellow-500/5 border border-yellow-500/30 rounded-lg p-2 space-y-1.5">
                    <Select
                      label="Despacho disponible"
                      placeholder={
                        loadingDespachos
                          ? "Cargando..."
                          : despachosDisponibles.length === 0
                            ? "Sin despachos disponibles"
                            : "Seleccione despacho"
                      }
                      searchable
                      size="xs"
                      radius="lg"
                      disabled={loadingDespachos || savingTipoIngreso}
                      rightSection={
                        loadingDespachos ? <Loader size={14} /> : undefined
                      }
                      data={despachosDisponibles.map((d) => ({
                        value: String(d.id),
                        label: `${d.correlativo} · ${d.cliente_razon_social ?? "Sin cliente"}`,
                      }))}
                      value={idDespachoSel}
                      onChange={setIdDespachoSel}
                      comboboxProps={{ withinPortal: true }}
                      classNames={selectInputClasses}
                    />
                    <Group justify="flex-end" gap={4}>
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color="gray"
                        radius="lg"
                        disabled={savingTipoIngreso}
                        onClick={() => {
                          setCondIng(ru.tipo_ingreso || "");
                          setIdDespachoSel(
                            ru.id_despacho ? String(ru.id_despacho) : null,
                          );
                        }}
                      >
                        Cancelar
                      </Button>
                      <Button
                        size="compact-xs"
                        color="yellow"
                        radius="lg"
                        loading={savingTipoIngreso}
                        disabled={!idDespachoSel || loadingDespachos}
                        onClick={() => void handleConfirmarDespacho()}
                        className="text-zinc-950 font-bold"
                      >
                        Asignar Despacho
                      </Button>
                    </Group>
                  </div>
                </Grid.Col>
              )}

              {/* Vehículo (Placa 1) */}
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <div className="flex items-end gap-1">
                  <Select
                    label="Vehículo"
                    placeholder={
                      vehiculosTractor.length === 0
                        ? "Cargando..."
                        : "Seleccione placa"
                    }
                    searchable
                    data={vehiculosTractor
                      .filter(
                        (v): v is typeof v & { placa: string } =>
                          typeof v.placa === "string" && v.placa.length > 0,
                      )
                      .map((v) => ({
                        value: v.placa,
                        label: v.placa,
                      }))}
                    value={selectedPlaca || null}
                    onChange={handleVehiculoChange}
                    nothingFoundMessage="Sin vehículos registrados"
                    size="xs"
                    classNames={selectInputClasses}
                    comboboxProps={{ withinPortal: true }}
                    className="flex-1"
                    disabled={esProgramacion}
                  />
                  {!esProgramacion && (
                    <Tooltip label="Registrar Vehículo" withArrow>
                      <ActionIcon
                        variant="filled"
                        color="indigo"
                        radius="md"
                        size="sm"
                        className="mb-0.5 bg-indigo-600 hover:bg-indigo-700"
                        onClick={() => setOpenNewVehiculoModal(true)}
                      >
                        <IconTruck size={12} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </div>
              </Grid.Col>

              {/* Empresa Transporte */}
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <div className="flex items-end gap-1">
                  <Select
                    label="Empresa Transp."
                    placeholder={
                      empresasData.length === 0 ? "Cargando..." : "Seleccione"
                    }
                    searchable
                    data={empresasData
                      .filter(
                        (e) =>
                          typeof e.id_empresa_transporte === "number" &&
                          e.razon_social,
                      )
                      .map((e) => ({
                        value: String(e.id_empresa_transporte),
                        label: e.razon_social,
                      }))}
                    value={idEmp || null}
                    onChange={(val) => {
                      setIdEmp(val || "");
                      if (val)
                        handleSaveField("empresa_transporte", Number(val));
                    }}
                    size="xs"
                    classNames={selectInputClasses}
                    comboboxProps={{ withinPortal: true }}
                    className="flex-1"
                    disabled={esProgramacion}
                  />
                  {!esProgramacion && (
                    <Tooltip label="Registrar Empresa de Transporte" withArrow>
                      <ActionIcon
                        variant="filled"
                        color="indigo"
                        radius="md"
                        size="sm"
                        className="mb-0.5 bg-indigo-600 hover:bg-indigo-700"
                        onClick={() => setOpenNewEmpresaTransporteModal(true)}
                      >
                        <IconBuildingFactory size={12} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </div>
              </Grid.Col>

              {/* Tipo Vehículo */}
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <div className="flex items-end gap-1">
                  <Select
                    label="Tipo Vehículo"
                    placeholder={
                      tiposVehiculoData.length === 0
                        ? "Cargando..."
                        : "Seleccione"
                    }
                    searchable
                    data={tiposVehiculoData
                      .filter(
                        (
                          t,
                        ): t is RES_TipoVehiculo & {
                          id_tipo_vehiculo: number;
                        } => typeof t.id_tipo_vehiculo === "number",
                      )
                      .map((t) => ({
                        value: String(t.id_tipo_vehiculo),
                        label: t.nombre,
                      }))}
                    value={idTip || null}
                    onChange={(val) => {
                      setIdTip(val || "");
                      if (val) handleSaveField("tipo_vehiculo", Number(val));
                    }}
                    size="xs"
                    classNames={selectInputClasses}
                    comboboxProps={{ withinPortal: true }}
                    className="flex-1"
                    disabled={esProgramacion}
                  />
                  {!esProgramacion && (
                    <Tooltip label="Registrar Tipo de Vehículo" withArrow>
                      <ActionIcon
                        variant="filled"
                        color="indigo"
                        radius="md"
                        size="sm"
                        className="mb-0.5 bg-indigo-600 hover:bg-indigo-700"
                        onClick={() => setOpenNewTipoVehiculoModal(true)}
                      >
                        <IconCar size={12} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </div>
              </Grid.Col>

              {/* Vehículo Carreta */}
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <div className="flex items-end gap-1">
                  <Select
                    label="Vehículo Carreta"
                    placeholder={
                      vehiculosCarreta.length === 0 ? "Cargando..." : "Opcional"
                    }
                    searchable
                    data={vehiculosCarreta
                      .filter(
                        (
                          v,
                        ): v is typeof v & {
                          id_vehiculo: number;
                          placa: string;
                        } =>
                          typeof v.id_vehiculo === "number" &&
                          typeof v.placa === "string" &&
                          v.placa.length > 0,
                      )
                      .map((v) => ({
                        value: String(v.id_vehiculo),
                        label: v.placa,
                      }))}
                    value={idVehiculoCarreta}
                    onChange={(val) => {
                      setIdVehiculoCarreta(val);
                      if (val) {
                        handleSaveField("id_vehiculo_carreta", Number(val));
                      } else {
                        handleSaveField("id_vehiculo_carreta", null);
                      }
                    }}
                    nothingFoundMessage="Sin vehículos carreta registrados"
                    size="xs"
                    classNames={selectInputClasses}
                    comboboxProps={{ withinPortal: true }}
                    className="flex-1"
                    disabled={esProgramacion}
                  />
                  {!esProgramacion && (
                    <Tooltip label="Registrar Vehículo Carreta" withArrow>
                      <ActionIcon
                        variant="filled"
                        color="indigo"
                        radius="md"
                        size="sm"
                        className="mb-0.5 bg-indigo-600 hover:bg-indigo-700"
                        onClick={() => setOpenNewCarretaModal(true)}
                      >
                        <IconTruck size={12} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </div>
              </Grid.Col>

              {/* Conductor */}
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <div className="flex items-end gap-1">
                  <Select
                    label="Conductor"
                    placeholder={
                      conductoresData.length === 0
                        ? "Cargando..."
                        : "Seleccione"
                    }
                    searchable
                    data={conductoresData
                      .filter(
                        (c): c is RES_Conductor & { id_conductor: number } =>
                          typeof c.id_conductor === "number",
                      )
                      .map((c) => ({
                        value: String(c.id_conductor),
                        label: `${c.nombre_completo} (${c.dni})`,
                      }))}
                    value={idCond || null}
                    onChange={(val) => {
                      setIdCond(val || "");
                      if (val) handleSaveField("conductor", Number(val));
                    }}
                    size="xs"
                    classNames={selectInputClasses}
                    comboboxProps={{ withinPortal: true }}
                    className="flex-1"
                    disabled={esProgramacion}
                  />
                  {!esProgramacion && (
                    <Tooltip label="Agregar Conductor" withArrow>
                      <ActionIcon
                        variant="filled"
                        color="indigo"
                        radius="md"
                        size="sm"
                        className="mb-0.5 bg-indigo-600 hover:bg-indigo-700"
                        onClick={() => setOpenNewConductorModal(true)}
                      >
                        <IconUserPlus size={12} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </div>
              </Grid.Col>
            </Grid>
          </Paper>
        </Grid.Col>

        {/* === Columna Derecha: Lotes === */}
        <Grid.Col span={{ base: 24, md: 17 }}>
          <Paper
            radius="md"
            p="xs"
            className="bg-zinc-900/30 border border-zinc-800/80 h-full flex flex-col"
          >
            {/* Header interno: contador de lotes/particiones + botones de acción.
                El subtítulo "Proceso de Pesaje y Lotes" vive en el header GLOBAL
                del panel (en recepcion-mineral.page.tsx), no aquí. */}
            <Group justify="space-between" mb="xs" className="px-1">
              <Group gap={4}>
                <Text
                  size="10px"
                  fw={700}
                  className="text-indigo-400 uppercase tracking-wider"
                >
                  Lotes ({totalAMostrar})
                </Text>
              </Group>
              <Group gap={4}>
                <Button
                  size="compact-xs"
                  radius="lg"
                  leftSection={<IconPlus size={12} />}
                  disabled={
                    unitClosed ||
                    !ru.tipo_ingreso ||
                    condIng === "Despacho de Mineral"
                  }
                  onClick={() => {
                    setSelectedRecepcionIdForLote(ru.id);
                    setCondicionModalOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-6 px-2 text-[11px]"
                >
                  Lote
                </Button>
                <Button
                  radius="md"
                  disabled={!canCloseProceso(ru)}
                  loading={closingProcesoId === ru.id}
                  onClick={() => cerrarProceso(ru.id)}
                  size="compact-xs"
                  className={`font-semibold h-6 px-2.5 text-[11px] ${
                    canCloseProceso(ru)
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                      : "bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-800"
                  }`}
                >
                  Cerrar Proceso
                </Button>
              </Group>
            </Group>

            {itemsAMostrar.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 min-h-45 my-1 text-center gap-2 border border-dashed border-blue-500/40 rounded-md bg-blue-500/5">
                <IconCalendarTime size={26} className="text-blue-400" />
                <Text size="sm" c="blue.3" fw={700}>
                  No hay lotes.
                </Text>
                <Text size="10px" c="dimmed" fw={500}>
                  Haz clic en &quot;+ Lote&quot; para registrar el primer lote
                  de esta unidad.
                </Text>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                {itemsAMostrar.map((item) =>
                  item.tipo === "LOTE"
                    ? renderLoteCard(item.lote)
                    : renderParticionCard(item.particion),
                )}
              </div>
            )}
          </Paper>
        </Grid.Col>
      </Grid>

      {/* Modal inline para crear nuevo conductor */}
      <ModalEstandar
        opened={openNewConductorModal}
        close={() => setOpenNewConductorModal(false)}
        title="Registrar Nuevo Conductor"
        size="md"
        validateClose
      >
        <RegistroConductor
          onCancel={() => setOpenNewConductorModal(false)}
          onSuccess={(c) => {
            handleCreatedConductor(c);
          }}
        />
      </ModalEstandar>

      {/* Modal inline para crear nuevo vehículo */}
      <ModalEstandar
        opened={openNewVehiculoModal}
        close={() => setOpenNewVehiculoModal(false)}
        title="Nuevo Vehículo"
        size="sm"
        validateClose
      >
        <RegistroVehiculoSimple
          idEmpresaTransporte={idEmpresaTransporteActual}
          idTipoVehiculo={idTipoVehiculoActual}
          onCancel={() => setOpenNewVehiculoModal(false)}
          onSuccess={(v) => {
            handleCreatedVehiculo(v);
          }}
        />
      </ModalEstandar>

      {/* Modal inline para crear nuevo vehículo CARRETA (resuelve tipo automaticamente) */}
      <ModalEstandar
        opened={openNewCarretaModal}
        close={() => setOpenNewCarretaModal(false)}
        title="Registrar Vehículo Carreta"
        size="sm"
        validateClose
      >
        <RegistroVehiculoSimple
          idEmpresaTransporte={null}
          idTipoVehiculo={idTipoVehiculoCarreta}
          onCancel={() => setOpenNewCarretaModal(false)}
          onSuccess={(v) => {
            handleCreatedCarreta(v);
          }}
        />
      </ModalEstandar>

      {/* Modal inline para crear nuevo tipo de vehículo */}
      <ModalEstandar
        opened={openNewTipoVehiculoModal}
        close={() => setOpenNewTipoVehiculoModal(false)}
        title="Registrar Nuevo Tipo de Vehículo"
        size="sm"
        validateClose
      >
        <RegistroTipoVehiculoSimple
          onCancel={() => setOpenNewTipoVehiculoModal(false)}
          onSuccess={handleCreatedTipoVehiculo}
        />
      </ModalEstandar>

      {/* Modal inline para crear nueva empresa de transporte */}
      <ModalEstandar
        opened={openNewEmpresaTransporteModal}
        close={() => setOpenNewEmpresaTransporteModal(false)}
        title="Registrar Nueva Empresa de Transporte"
        size="lg"
        validateClose
      >
        <RegistroEmpresaTransporte
          onCancel={() => setOpenNewEmpresaTransporteModal(false)}
          onSuccess={(nueva) => {
            const resEmp: RES_EmpresaTransporte = {
              id_empresa_transporte: nueva.id,
              ruc: nueva.ruc,
              razon_social: nueva.razon_social,
              estado: nueva.estado,
            };
            handleCreatedEmpresaTransporte(resEmp);
          }}
        />
      </ModalEstandar>

      {/* Modal: Documentos de programación (guías de la recepción) */}
      <ModalEstandar
        opened={docsModalOpen}
        close={() => setDocsModalOpen(false)}
        title={`Documentos de programación — ${placaHeader}`}
        size="lg"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-2">
            <Text
              size="10px"
              fw={700}
              className="text-zinc-500 uppercase tracking-widest"
            >
              Guía Remitente
            </Text>
            {ru.documentos_programacion?.guia_remitente ? (
              <ArchivoCard
                archivo={ru.documentos_programacion.guia_remitente}
              />
            ) : (
              <Text size="xs" c="zinc.6" fs="italic">
                Sin archivo adjunto.
              </Text>
            )}
          </div>
          <div className="space-y-2">
            <Text
              size="10px"
              fw={700}
              className="text-zinc-500 uppercase tracking-widest"
            >
              Guía Transportista
            </Text>
            {ru.documentos_programacion?.guia_transportista ? (
              <ArchivoCard
                archivo={ru.documentos_programacion.guia_transportista}
              />
            ) : (
              <Text size="xs" c="zinc.6" fs="italic">
                Sin archivo adjunto.
              </Text>
            )}
          </div>
        </div>
      </ModalEstandar>

      {/* Modal: selección del proveedor para el ticket de ingreso vehicular */}
      <ModalSeleccionTicketIngreso
        opened={modalSeleccionTicketOpen}
        tickets={ticketsDisponibles}
        idImprimiendo={idProveedorImprimiendo}
        onClose={() => setModalSeleccionTicketOpen(false)}
        onSelect={(ticket) => {
          setIdProveedorImprimiendo(ticket.id_proveedor);
          void printTicketIngreso(
            ru.id,
            ticket.id_guia_primer_tramo,
            ticket.id_proveedor,
          ).finally(() => setIdProveedorImprimiendo(null));
          setModalSeleccionTicketOpen(false);
        }}
      />
    </Paper>
  );
};
