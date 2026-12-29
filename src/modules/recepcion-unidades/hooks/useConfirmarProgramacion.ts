import { useState, useCallback, useEffect } from "react";
import { RecepcionUnidadesService } from "../service/recepcion-unidades.service";
import {
  ProgramarRecepcionService,
} from "../../programar-recepcion/service/programar-recepcion.service";
import { AuxService } from "../../../service/auxiliar.service";
import type { ConfirmarVisitaPayload, EmisorGuia, IGuiaUnificada } from "../service/recepcion-unidades.requests";
import type {
  ProgramacionVisitaPayload,
  RecepcionUnidadResponse,
  VisitaDetalleResponse,
  VisitaVehiculoResponse,
} from "../service/recepcion-unidades.responses";
import type { ProgramacionDetail } from "../../programar-recepcion/service/programar-recepcion.responses";
import type { RES_MotivoIngreso } from "../../../service/responses/auxiliar-visitas";
import type { IDocumentoProgramacion } from "../../../shared/interfaces/documentos-programacion";
import { useNotify } from "../../../hooks/useNotify";

import type { RES_EmpresaTransporte } from "../../../service/responses/empresa-transporte";
import type { RES_Vehiculo } from "../../../service/responses/vehiculo";
import type { RES_Conductor } from "../../../service/responses/conductor";
import type { RES_Proveedor } from "../../../service/responses/proveedor";
import type { RES_Cliente } from "../../../service/responses/cliente";
import type { RES_TipoVehiculo } from "../../../service/responses/tipo-vehiculo";
import type { EmpresaTransporteResponse } from "../../empresas-transporte/service/empresas-transporte.responses";
import { EstadoSalida } from "../../../shared/enums/_generic/estado-salida";
import { TipoIngreso } from "../../../shared/enums/_generic/tipo-ingreso";
import { useUIStore } from "../../../stores/ui.store";

const ahoraLocalInput = (): string => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const aBackendDateTime = (valor: string): string | undefined => {
  if (!valor) return undefined;
  const normalizado = valor.replace("T", " ");
  return normalizado.length === 16 ? `${normalizado}:00` : normalizado;
};

export interface VisitanteFormItem {
  id_visitante?: number;
  id_visita_vehiculo: number | null;
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string;
  es_conductor: boolean;
  foto_documento: File[];
  foto_documento_existente: string[] | null;
}

export interface VehiculoAcompananteItem extends VisitaVehiculoResponse {
  archivos?: File[];
}

import type { CrearRecepcionRequest } from "../service/recepcion-unidades.requests";

interface Props {
  programacion?: RecepcionUnidadResponse | null;
  opened?: boolean;
}

export const claveGuiaEntidad = (
  g: Pick<
    IGuiaUnificada,
    | "emisor"
    | "id_proveedor"
    | "id_proveedor_emisor"
    | "id_cliente_emisor"
    | "id_empresa_emisora"
  >,
): string => {
  if (g.emisor === "Cliente" || (g.id_cliente_emisor ?? 0) > 0) {
    return `cli-${g.id_cliente_emisor ?? 0}`;
  }
  if (g.emisor === "Empresa") {
    return `emp-${g.id_empresa_emisora ?? 1}`;
  }
  return `prov-${g.id_proveedor_emisor ?? g.id_proveedor ?? 0}`;
};

export const tipoIngresoPorEmisor = (
  emisor: EmisorGuia | null,
): string | null => {
  if (emisor === "Proveedor") return TipoIngreso.RecepcionMineral;
  if (emisor === "Cliente") return TipoIngreso.OtrosServicios;
  if (emisor === "Empresa") return TipoIngreso.DespachoMineral;
  return null;
};

const derivarEmisorInicial = (
  programacion?: RecepcionUnidadResponse | null,
): EmisorGuia | null => {
  if (!programacion) return null;
  if (
    programacion.tipo_ingreso === TipoIngreso.DespachoMineral ||
    programacion.id_despacho != null
  ) {
    return "Empresa";
  }
  if (programacion.tipo_ingreso === TipoIngreso.OtrosServicios) {
    return "Cliente";
  }
  if (programacion.tipo_ingreso === TipoIngreso.RecepcionMineral) {
    return "Proveedor";
  }
  if ((programacion.guias ?? []).some((g) => g.emisor === "Empresa")) {
    return "Empresa";
  }
  if (programacion.clientes && programacion.clientes.length > 0) {
    return "Cliente";
  }
  if (programacion.proveedores && programacion.proveedores.length > 0) {
    return "Proveedor";
  }
  return null;
};

/**
 * Guías de la carga: una entrada por proveedor seleccionado.
 *
 * Si la programación ya tenía guías se respetan tal cual (el proveedor
 * conserva su número y su archivo); los proveedores nuevos arrancan vacíos.
 */
const guiasDe = (
  proveedores: number[],
  guiasPrevias: IGuiaUnificada[],
): IGuiaUnificada[] =>
  proveedores.map((idProveedor) => {
    const previa = guiasPrevias.find(
      (g) =>
        g.emisor !== "Cliente" &&
        g.emisor !== "Empresa" &&
        (g.id_proveedor_emisor ?? g.id_proveedor) === idProveedor,
    );

    return (
      previa ?? {
        emisor: "Proveedor",
        id_proveedor: idProveedor,
        id_proveedor_emisor: idProveedor,
        id_cliente_emisor: null,
        id_empresa_emisora: null,
        guia_remitente: "",
        guia_transportista: "",
        guia_remitente_archivo: null,
        guia_transportista_archivo: null,
      }
    );
  });

const guiasDeClientes = (
  clientes: number[],
  guiasPrevias: IGuiaUnificada[],
): IGuiaUnificada[] =>
  clientes.map((idCliente) => {
    const previa = guiasPrevias.find(
      (g) =>
        (g.emisor === "Cliente" || (g.id_cliente_emisor ?? 0) > 0) &&
        g.id_cliente_emisor === idCliente,
    );

    return (
      previa ?? {
        emisor: "Cliente",
        id_proveedor: 0,
        id_proveedor_emisor: null,
        id_cliente_emisor: idCliente,
        id_empresa_emisora: null,
        guia_remitente: "",
        guia_transportista: "",
        guia_remitente_archivo: null,
        guia_transportista_archivo: null,
      }
    );
  });

const guiasInicialesDe = (
  programacion?: RecepcionUnidadResponse | null,
): IGuiaUnificada[] => {
  if (!programacion) return [];
  const emisor = derivarEmisorInicial(programacion);
  const guiasPrevias = programacion.guias ?? [];
  if (emisor === "Cliente") {
    const idsClientes = programacion.clientes?.map((c) => c.id_cliente) ?? [];
    return idsClientes.length > 0
      ? guiasDeClientes(idsClientes, guiasPrevias)
      : guiasPrevias;
  }
  if (emisor === "Empresa") {
    return guiasPrevias;
  }
  const idsProveedores =
    programacion.proveedores?.map((p) => p.id_proveedor) ?? [];
  return guiasDe(idsProveedores, guiasPrevias);
};

export const useConfirmarProgramacion = ({ programacion, opened = true }: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  const [motivos, setMotivos] = useState<RES_MotivoIngreso[]>([]);
  const [loadingMotivos, setLoadingMotivos] = useState(false);
  const [evidencias, setEvidencias] = useState<File[]>([]);

  const [empresasCatalog, setEmpresasCatalog] = useState<RES_EmpresaTransporte[]>([]);
  const [vehiculosCatalog, setVehiculosCatalog] = useState<RES_Vehiculo[]>([]);
  const [conductoresCatalog, setConductoresCatalog] = useState<RES_Conductor[]>([]);
  const [proveedoresCatalog, setProveedoresCatalog] = useState<RES_Proveedor[]>([]);
  const [clientesCatalog, setClientesCatalog] = useState<RES_Cliente[]>([]);
  const [tiposVehiculoCatalog, setTiposVehiculoCatalog] = useState<RES_TipoVehiculo[]>([]);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);

  const [idSucursal, setIdSucursal] = useState<number | null>(
    programacion?.id_sucursal ?? useUIStore.getState().sucursal_elegida?.id_sucursal ?? useUIStore.getState().sucursales[0]?.id_sucursal ?? null,
  );
  const [idConductor, setIdConductor] = useState<number | null>(
    programacion?.id_conductor ?? null,
  );
  const [idEmpresaTransporteEditado, setIdEmpresaTransporteEditado] = useState<number | null>(null);
  const [idVehiculoEditado, setIdVehiculoEditado] = useState<number | null>(null);
  const [idVehiculoCarreta, setIdVehiculoCarreta] = useState<number | null>(
    programacion?.id_vehiculo_carreta ?? null,
  );
  const [idTipoVehiculoEditado, setIdTipoVehiculoEditado] = useState<number | null>(null);

  const [idMotivoIngreso, setIdMotivoIngreso] = useState<number | null>(
    programacion?.visita?.id_motivo_ingreso ?? null,
  );
  const [observacion, setObservacion] = useState<string>(
    programacion?.visita?.observacion ?? programacion?.observacion ?? "",
  );

  /**
   * Estado de la unidad al ingresar a planta: "Con Carga" o "Vacío".
   *
   * No lo decide el tipo de ingreso (recepción o despacho): lo declara el
   * operador según cómo llega el vehículo.
   */
  const [estadoIngreso, setEstadoIngreso] = useState<EstadoSalida | null>(
    (programacion?.estado_ingreso as EstadoSalida | null) ?? null,
  );
  const [fechaHoraIngreso, setFechaHoraIngreso] = useState<string>(() => ahoraLocalInput());
  const [yaSalio, setYaSalio] = useState<boolean>(false);
  const [fechaHoraSalida, setFechaHoraSalida] = useState<string>(() => ahoraLocalInput());
  const [estadoSalida, setEstadoSalida] = useState<EstadoSalida | null>(null);
  const [observacionSalida, setObservacionSalida] = useState<string>("");
  const [guiaDirectaRemitente, setGuiaDirectaRemitente] = useState<string>("");
  const [guiaDirectaTransportista, setGuiaDirectaTransportista] = useState<string>("");
  const [guiaDirectaRemitenteArchivo, setGuiaDirectaRemitenteArchivo] = useState<File | null>(null);
  const [guiaDirectaTransportistaArchivo, setGuiaDirectaTransportistaArchivo] = useState<File | null>(null);

  /**
   * Archivos nuevos adjuntos a las guías, indexados por `claveGuiaEntidad(g)`.
   * Al enviarse se reindexan por la posición que ocupa en el array de guías
   * (`guias_archivos[<índice>]`).
   */
  const [guiasArchivos, setGuiasArchivos] = useState<
    Record<string, { guia_remitente?: File; guia_transportista?: File }>
  >({});

  /**
   * Entidad emisora de la carga/guías:
   * - Proveedor → Recepción de Mineral
   * - Cliente   → Otros Servicios
   * - Empresa   → Despacho de Mineral
   * - null      → Sin definir (se asigna en balanza)
   */
  const [emisorCarga, setEmisorCargaState] = useState<EmisorGuia | null>(() =>
    derivarEmisorInicial(programacion),
  );

  const proveedoresIniciales =
    programacion?.proveedores?.map((p) => p.id_proveedor) ?? [];
  const clientesIniciales =
    programacion?.clientes?.map((c) => c.id_cliente) ?? [];

  const [proveedoresSeleccionados, setProveedoresSeleccionadosState] =
    useState<number[]>(proveedoresIniciales);
  const [clientesSeleccionados, setClientesSeleccionadosState] =
    useState<number[]>(clientesIniciales);

  /**
   * Guías de la carga, editables SOLO las que llegaron vacías.
   *
   * Si la programación ya registró la guía, queda bloqueada; si la dejó
   * vacía, el operador puede completarla al confirmar la llegada.
   */
  const [guiasConfirmacion, setGuiasConfirmacion] = useState<IGuiaUnificada[]>(
    () => guiasInicialesDe(programacion),
  );

  const setGuiaConfirmacion = useCallback(
    (clave: string, campo: "guia_remitente" | "guia_transportista", valor: string) => {
      setGuiasConfirmacion((prev) =>
        prev.map((g) =>
          claveGuiaEntidad(g) === clave
            ? { ...g, [campo]: valor.toUpperCase() }
            : g,
        ),
      );
    },
    [],
  );

  /**
   * Cambiar el tipo de emisor en registro directo limpia la selección previa
   * para no mezclar proveedores, clientes y guías de la empresa.
   */
  const setEmisorCarga = useCallback((nuevo: EmisorGuia | null) => {
    setEmisorCargaState(nuevo);
    setProveedoresSeleccionadosState([]);
    setClientesSeleccionadosState([]);
    setGuiasConfirmacion([]);
    setGuiasArchivos({});
    setGuiaDirectaRemitente("");
    setGuiaDirectaTransportista("");
    setGuiaDirectaRemitenteArchivo(null);
    setGuiaDirectaTransportistaArchivo(null);
  }, []);

  /**
   * Cambiar los proveedores de la carga rehace el listado de guías: los
   * que se quedan conservan lo capturado y los nuevos arrancan vacíos.
   */
  const setProveedoresSeleccionados = useCallback((ids: number[]) => {
    setProveedoresSeleccionadosState(ids);
    setGuiasConfirmacion((prev) => guiasDe(ids, prev));
    setGuiasArchivos((prev) => {
      const archivos: Record<
        string,
        { guia_remitente?: File; guia_transportista?: File }
      > = {};
      ids.forEach((id) => {
        const clave = `prov-${id}`;
        if (prev[clave]) archivos[clave] = prev[clave];
      });
      return archivos;
    });
  }, []);

  /**
   * Cambiar los clientes de la carga rehace el listado de guías: los
   * que se quedan conservan lo capturado y los nuevos arrancan vacíos.
   */
  const setClientesSeleccionados = useCallback((ids: number[]) => {
    setClientesSeleccionadosState(ids);
    setGuiasConfirmacion((prev) => guiasDeClientes(ids, prev));
    setGuiasArchivos((prev) => {
      const archivos: Record<
        string,
        { guia_remitente?: File; guia_transportista?: File }
      > = {};
      ids.forEach((id) => {
        const clave = `cli-${id}`;
        if (prev[clave]) archivos[clave] = prev[clave];
      });
      return archivos;
    });
  }, []);

  const setGuiaArchivo = useCallback(
    (
      clave: string,
      campo: "guia_remitente" | "guia_transportista",
      archivo: File | null,
    ) => {
      setGuiasArchivos((prev) => {
        const siguiente = { ...prev };
        const deEntidad = { ...(prev[clave] ?? {}) };

        if (archivo) {
          deEntidad[campo] = archivo;
        } else {
          delete deEntidad[campo];
        }

        siguiente[clave] = deEntidad;
        return siguiente;
      });
    },
    [],
  );

  /**
   * Quita el archivo ya guardado de una guía.
   *
   * El backend recibe `null` en el archivo y lo retira del contrato.
   */
  const [guiaArchivoQuitado, setGuiaArchivoQuitado] = useState(false);

  const quitarArchivoGuia = useCallback(
    (
      clave: string,
      campo: "guia_remitente_archivo" | "guia_transportista_archivo",
    ) => {
      setGuiasConfirmacion((prev) =>
        prev.map((g) =>
          claveGuiaEntidad(g) === clave ? { ...g, [campo]: null } : g,
        ),
      );
      setGuiaArchivoQuitado(true);
    },
    [],
  );

  /** Guía de una entidad por su clave (para el modal). */
  const guiaConfirmacionDe = useCallback(
    (clave: string): IGuiaUnificada | undefined =>
      guiasConfirmacion.find((g) => claveGuiaEntidad(g) === clave),
    [guiasConfirmacion],
  );

  /**
   * La guía llegó con número desde la programación: no se puede cambiar.
   *
   * Las guías que la agenda dejó vacías sí las completa el operador al
   * confirmar la llegada. El bloqueo es por campo (remitente / transportista)
   * para que una entidad con guía cargada no impida completar la otra.
   */
  const guiaBloqueadaDe = useCallback(
    (
      clave: string,
      campo: "guia_remitente" | "guia_transportista",
    ): boolean => {
      const previa = (programacion?.guias ?? []).find(
        (p) => claveGuiaEntidad(p) === clave,
      );
      if (!previa) {
        return false;
      }
      return (
        Boolean(previa.campos_bloqueados?.includes(campo)) ||
        previa[campo].trim() !== ""
      );
    },
    [programacion],
  );

  const guiaArchivoBloqueadoDe = useCallback(
    (
      clave: string,
      campo: "guia_remitente_archivo" | "guia_transportista_archivo",
    ): boolean => {
      const previa = (programacion?.guias ?? []).find(
        (p) => claveGuiaEntidad(p) === clave,
      );
      if (!previa) {
        return false;
      }
      return (
        Boolean(previa.campos_bloqueados?.includes(campo)) ||
        Boolean(previa[campo])
      );
    },
    [programacion],
  );

  /** ¿El operador capturó alguna guía que la programación dejó vacía? */
  const guiasCapturadasEnConfirmacion = useCallback((): boolean => {
    const base = programacion?.guias ?? [];
    return guiasConfirmacion.some((g) => {
      const clave = claveGuiaEntidad(g);
      const previa = base.find((p) => claveGuiaEntidad(p) === clave);
      const remitentePrevio = (previa?.guia_remitente ?? "").trim();
      const transportistaPrevio = (previa?.guia_transportista ?? "").trim();
      const remitenteActual = g.guia_remitente.trim();
      const transportistaActual = g.guia_transportista.trim();
      return (
        (remitentePrevio === "" && remitenteActual !== "") ||
        (transportistaPrevio === "" && transportistaActual !== "")
      );
    });
  }, [guiasConfirmacion, programacion]);

  const lockedConductor = Boolean(programacion?.id_conductor);
  const lockedProveedores = Boolean(
    programacion && (programacion.proveedores?.length ?? 0) > 0,
  );
  const lockedClientes = Boolean(
    programacion && (programacion.clientes?.length ?? 0) > 0,
  );
  const lockedEmisorCarga = Boolean(
    programacion &&
      (Boolean(programacion.tipo_ingreso) ||
        (programacion.proveedores?.length ?? 0) > 0 ||
        (programacion.clientes?.length ?? 0) > 0 ||
        (programacion.guias ?? []).some((g) => g.emisor === "Empresa")),
  );

  useEffect(() => {
    if (opened) {
      setEvidencias([]);
      setIdEmpresaTransporteEditado(null);
      setIdVehiculoEditado(null);
      setIdVehiculoCarreta(programacion?.id_vehiculo_carreta ?? null);
      setIdTipoVehiculoEditado(null);
      setIdConductor(programacion?.id_conductor ?? null);
      setIdMotivoIngreso(programacion?.visita?.id_motivo_ingreso ?? null);
      setObservacion(programacion?.visita?.observacion ?? programacion?.observacion ?? "");
      setEstadoIngreso((programacion?.estado_ingreso as EstadoSalida | null) ?? null);
      setFechaHoraIngreso(ahoraLocalInput());
      setYaSalio(false);
      setFechaHoraSalida(ahoraLocalInput());
      setEstadoSalida(null);
      setObservacionSalida("");
      setGuiaDirectaRemitente("");
      setGuiaDirectaTransportista("");
      setGuiaDirectaRemitenteArchivo(null);
      setGuiaDirectaTransportistaArchivo(null);
      // Las guías y la entidad emisora se derivan de la programación si existe;
      // en registro directo arrancan sin definir para que vigilancia elija.
      setEmisorCargaState(derivarEmisorInicial(programacion));
      setProveedoresSeleccionadosState(proveedoresIniciales);
      setClientesSeleccionadosState(clientesIniciales);
      setGuiasConfirmacion(guiasInicialesDe(programacion));
      setGuiasArchivos({});
      setGuiaArchivoQuitado(false);
      setVehiculos(programacion?.visita?.vehiculos ?? []);
      setVisitantes(
        programacion?.visita?.detalles?.map((d: VisitaDetalleResponse) => ({
          id_visitante: d.id_visitante,
          id_visita_vehiculo: d.id_visita_vehiculo,
          nombre: d.visitante_nombre,
          apellido: d.visitante_apellido ?? "",
          dni: d.visitante_dni ?? "",
          telefono: d.visitante_telefono ?? "",
          es_conductor: d.es_conductor,
          foto_documento: [],
          foto_documento_existente: d.url_foto_documento,
        })) ?? [],
      );
    }
  }, [programacion?.id, opened]);

  const [vehiculos, setVehiculos] = useState<VehiculoAcompananteItem[]>(
    programacion?.visita?.vehiculos ?? [],
  );
  const [visitantes, setVisitantes] = useState<VisitanteFormItem[]>(
    programacion?.visita?.detalles?.map((d: VisitaDetalleResponse) => ({
      id_visitante: d.id_visitante,
      id_visita_vehiculo: d.id_visita_vehiculo,
      nombre: d.visitante_nombre,
      apellido: d.visitante_apellido ?? "",
      dni: d.visitante_dni ?? "",
      telefono: d.visitante_telefono ?? "",
      es_conductor: d.es_conductor,
      foto_documento: [],
      foto_documento_existente: d.url_foto_documento,
    })) ?? [],
  );

  const [loadingVehiculo, setLoadingVehiculo] = useState(false);
  const [loadingConfirmar, setLoadingConfirmar] = useState(false);

  useEffect(() => {
    if (!opened) return;
    const cargarTodo = async () => {
      setLoadingMotivos(true);
      setLoadingCatalogos(true);
      try {
        const [respMotivos, emps, vehs, conds, provs, clis, tps] = await Promise.all([
          AuxService.get_motivos_ingreso(true),
          AuxService.get_empresas_transporte(),
          AuxService.get_vehiculos(),
          AuxService.get_conductores(),
          AuxService.get_proveedores(),
          AuxService.get_clientes(),
          AuxService.get_tipos_vehiculo(),
        ]);

        let motivosLista: RES_MotivoIngreso[] = [];
        if (respMotivos && respMotivos.data && Array.isArray(respMotivos.data)) {
          motivosLista = respMotivos.data;
        } else if (Array.isArray(respMotivos)) {
          motivosLista = respMotivos;
        }
        setMotivos(motivosLista);

        // Autollenar motivo de ingreso para recepción de unidad
        const motivoAuto =
          motivosLista.find((m: RES_MotivoIngreso) => Boolean(m.es_recepcion_unidad)) ??
          motivosLista[0];
        if (motivoAuto && motivoAuto.id_motivo_ingreso) {
          setIdMotivoIngreso(Number(motivoAuto.id_motivo_ingreso));
        }

        setEmpresasCatalog(Array.isArray(emps) ? emps : []);
        setVehiculosCatalog(Array.isArray(vehs) ? vehs : []);
        setConductoresCatalog(Array.isArray(conds) ? conds : []);
        setTiposVehiculoCatalog(Array.isArray(tps) ? tps : []);
        if (provs && provs.success && Array.isArray(provs.data)) {
          setProveedoresCatalog(provs.data);
        }
        if (clis && clis.success && Array.isArray(clis.data)) {
          setClientesCatalog(clis.data);
        }
      } catch (e) {
        console.error(e);
        notifyError("Error al cargar los catálogos auxiliares");
      } finally {
        setLoadingMotivos(false);
        setLoadingCatalogos(false);
      }
    };
    cargarTodo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  useEffect(() => {
    if (programacion?.id_tipo_vehiculo) return;
    if (idVehiculoEditado == null) {
      setIdTipoVehiculoEditado(null);
      return;
    }
    const vFound = vehiculosCatalog.find((v) => v.id_vehiculo === idVehiculoEditado);
    setIdTipoVehiculoEditado(vFound?.id_tipo_vehiculo ?? null);
  }, [idVehiculoEditado, vehiculosCatalog, programacion?.id_tipo_vehiculo]);

  const handleConductorCreado = useCallback((c: RES_Conductor) => {
    setConductoresCatalog((prev) => [c, ...prev]);
    if (!programacion?.id_conductor) {
      setIdConductor(c.id_conductor);
    }
    notifySuccess(`Conductor ${c.nombre_completo} registrado`);
  }, [notifySuccess, programacion?.id_conductor]);

  const handleVehiculoCreado = useCallback((v: RES_Vehiculo) => {
    setVehiculosCatalog((prev) => [v, ...prev]);
    if (!programacion?.id_vehiculo) {
      setIdVehiculoEditado(v.id_vehiculo);
    }
    notifySuccess(`Vehículo registrado`);
  }, [notifySuccess, programacion?.id_vehiculo]);

  const handleCarretaCreada = useCallback((v: RES_Vehiculo) => {
    setVehiculosCatalog((prev) => [v, ...prev]);
    if (!programacion?.id_vehiculo_carreta) {
      setIdVehiculoCarreta(v.id_vehiculo);
    }
    notifySuccess(`Vehículo carreta registrado`);
  }, [notifySuccess, programacion?.id_vehiculo_carreta]);

  const handleTipoVehiculoCreado = useCallback(
    async (idTipo?: number) => {
      try {
        const tps = await AuxService.get_tipos_vehiculo();
        if (Array.isArray(tps)) {
          setTiposVehiculoCatalog(tps);
        }
        if (idTipo && !programacion?.id_tipo_vehiculo) {
          setIdTipoVehiculoEditado(idTipo);
        }
        notifySuccess(`Tipo de vehículo registrado`);
      } catch (e) {
        console.error(e);
      }
    },
    [notifySuccess, programacion?.id_tipo_vehiculo],
  );

  const handleEmpresaCreada = useCallback((nueva: EmpresaTransporteResponse) => {
    const resEmp: RES_EmpresaTransporte = {
      id_empresa_transporte: nueva.id,
      ruc: nueva.ruc,
      razon_social: nueva.razon_social,
      estado: nueva.estado,
    };
    setEmpresasCatalog((prev) => [resEmp, ...prev.filter((e) => e.id_empresa_transporte !== nueva.id)]);
    if (!programacion?.id_empresa_transporte) {
      setIdEmpresaTransporteEditado(nueva.id);
    }
    notifySuccess(`Empresa ${nueva.razon_social} registrada`);
  }, [notifySuccess, programacion?.id_empresa_transporte]);

  const handleProveedorCreado = useCallback((nuevo: RES_Proveedor) => {
    setProveedoresCatalog((prev) => [nuevo, ...prev.filter((p) => p.id_proveedor !== nuevo.id_proveedor)]);
    notifySuccess(`Proveedor ${nuevo.razon_social} registrado`);
  }, [notifySuccess]);

  const handleClienteCreado = useCallback((nuevo: RES_Cliente) => {
    setClientesCatalog((prev) => [
      nuevo,
      ...prev.filter((c) => c.id_cliente !== nuevo.id_cliente),
    ]);
    if (!lockedClientes) {
      setClientesSeleccionadosState((prev) => {
        const next = prev.includes(nuevo.id_cliente)
          ? prev
          : [...prev, nuevo.id_cliente];
        setGuiasConfirmacion((prevGuias) => guiasDeClientes(next, prevGuias));
        return next;
      });
    }
    notifySuccess(`Cliente ${nuevo.razon_social} registrado`);
  }, [lockedClientes, notifySuccess]);

  const eliminarVehiculo = useCallback(
    async (idVehiculoParam: number) => {
      setLoadingVehiculo(true);
      try {
        await RecepcionUnidadesService.eliminarVehiculoVisitado(idVehiculoParam);
        setVehiculos((prev) => prev.filter((v) => v.id !== idVehiculoParam));
        notifySuccess("Vehículo acompañante eliminado");
      } catch (e) {
        console.error(e);
        notifyError("Error al eliminar el vehículo acompañante");
      } finally {
        setLoadingVehiculo(false);
      }
    },
    [notifyError, notifySuccess],
  );

  const actualizarCantidadPersonas = useCallback(
    (idVehiculoParam: number, cantidad: number) => {
      setVehiculos((prev) =>
        prev.map((v) => (v.id === idVehiculoParam ? { ...v, cantidad_personas: cantidad } : v)),
      );
    },
    [],
  );

  const setVisitante = (index: number, parcial: Partial<VisitanteFormItem>) => {
    setVisitantes((prev) => {
      const copia = [...prev];
      copia[index] = { ...copia[index], ...parcial };
      return copia;
    });
  };

  const eliminarVisitante = (index: number) => {
    setVisitantes((prev) => prev.filter((_, i) => i !== index));
  };

  const agregarAcompananteUnidad = useCallback(
    (datos: {
      nombre: string;
      apellido?: string;
      dni?: string;
      telefono?: string;
      es_conductor?: boolean;
      foto_documento?: File[];
      id_visitante?: number;
    }) => {
      setVisitantes((prev) => [
        ...prev,
        {
          id_visita_vehiculo: null,
          nombre: datos.nombre,
          apellido: datos.apellido ?? "",
          dni: datos.dni ?? "",
          telefono: datos.telefono ?? "",
          es_conductor: Boolean(datos.es_conductor),
          foto_documento: datos.foto_documento ?? [],
          foto_documento_existente: null,
          id_visitante: datos.id_visitante,
        },
      ]);
      notifySuccess("Acompañante de unidad agregado");
    },
    [notifySuccess],
  );

  const agregarVehiculoConSlots = useCallback(
    async (placa: string, archivosVehiculo: File[], cantidadPersonas: number) => {
      setLoadingVehiculo(true);
      try {
        let vehiculoObj: VehiculoAcompananteItem = {
          id: Date.now(),
          id_recepcion_visita: programacion?.visita?.id_recepcion_visita ?? 0,
          placa,
          cantidad_personas: Math.max(1, cantidadPersonas),
          url_foto: [],
          archivos: archivosVehiculo,
        };

        if (programacion?.visita?.id_recepcion_visita) {
          const res = await RecepcionUnidadesService.agregarVehiculoVisitado({
            id_recepcion_visita: programacion.visita.id_recepcion_visita,
            placa,
            cantidad_personas: Math.max(1, cantidadPersonas),
            archivos: archivosVehiculo,
          });
          vehiculoObj = { ...res, archivos: archivosVehiculo };
        }

        setVehiculos((prev) => [...prev, vehiculoObj]);

        const nuevosVisitantes: VisitanteFormItem[] = Array.from(
          { length: Math.max(1, cantidadPersonas) },
          (_, i) => ({
            id_visita_vehiculo: vehiculoObj.id,
            nombre: "",
            apellido: "",
            dni: "",
            telefono: "",
            es_conductor: i === 0,
            foto_documento: [],
            foto_documento_existente: null,
          }),
        );

        setVisitantes((prev) => [...prev, ...nuevosVisitantes]);
        notifySuccess(`Vehículo acompañante ${placa} registrado (${cantidadPersonas} ocupante(s))`);
        return true;
      } catch (e) {
        console.error(e);
        notifyError("Error al agregar el vehículo acompañante");
        return false;
      } finally {
        setLoadingVehiculo(false);
      }
    },
    [programacion?.visita, notifyError, notifySuccess],
  );

  const editarVehiculoConSlots = useCallback(
    (idVehiculoParam: number, placa: string, archivosVehiculo: File[], nuevaCantidadPersonas: number) => {
      const cantidad = Math.max(1, nuevaCantidadPersonas);
      setVehiculos((prev) =>
        prev.map((v) =>
          v.id === idVehiculoParam
            ? {
                ...v,
                placa,
                cantidad_personas: cantidad,
                archivos: archivosVehiculo.length > 0 ? archivosVehiculo : v.archivos,
              }
            : v,
        ),
      );

      setVisitantes((prev) => {
        const ocupantesDeVeh = prev.filter((vis) => vis.id_visita_vehiculo === idVehiculoParam);
        const countActual = ocupantesDeVeh.length;

        if (countActual === cantidad) {
          return prev;
        }

        if (countActual < cantidad) {
          const nuevosSlots: VisitanteFormItem[] = Array.from(
            { length: cantidad - countActual },
            () => ({
              id_visita_vehiculo: idVehiculoParam,
              nombre: "",
              apellido: "",
              dni: "",
              telefono: "",
              es_conductor: false,
              foto_documento: [],
              foto_documento_existente: null,
            }),
          );
          return [...prev, ...nuevosSlots];
        }

        let countEliminados = 0;
        const limiteEliminar = countActual - cantidad;
        return prev.filter((vis) => {
          if (vis.id_visita_vehiculo === idVehiculoParam) {
            if (countEliminados < limiteEliminar) {
              countEliminados++;
              return false;
            }
          }
          return true;
        });
      });

      notifySuccess(`Vehículo ${placa} actualizado`);
    },
    [notifySuccess],
  );

  const confirmar = async (): Promise<{
    visita?: ProgramacionVisitaPayload;
    updatedRecepcion: RecepcionUnidadResponse;
  } | null> => {
    const idEmp = programacion?.id_empresa_transporte ?? idEmpresaTransporteEditado ?? null;
    const idVeh = programacion?.id_vehiculo ?? idVehiculoEditado ?? null;
    const idTip = programacion?.id_tipo_vehiculo ?? idTipoVehiculoEditado ?? null;

    if (idVeh && idTip != null) {
      const vFound = vehiculosCatalog.find((v) => v.id_vehiculo === idVeh);
      if (vFound && vFound.id_tipo_vehiculo !== idTip) {
        try {
          await AuxService.editar_vehiculo(idVeh, {
            id_empresa_transporte: vFound.id_empresa_transporte,
            id_tipo_vehiculo: idTip,
          });
        } catch (e) {
          console.error("No se pudo actualizar el tipo de vehículo:", e);
        }
      }
    }

    if (!idEmp) {
      notifyError("Debe seleccionar la Empresa de Transporte");
      return null;
    }
    if (!idVeh) {
      notifyError("Debe seleccionar el Vehículo");
      return null;
    }
    if (!idConductor) {
      notifyError("Debe seleccionar el Conductor");
      return null;
    }
    if (!estadoIngreso) {
      notifyError("Debe seleccionar el Estado de Ingreso (Con carga o Vacío)");
      return null;
    }
    if (!programacion && yaSalio && !estadoSalida) {
      notifyError("Debe seleccionar el Estado de Salida (Con carga o Vacío)");
      return null;
    }

    setLoadingConfirmar(true);
    try {
      const motivoAuto = motivos.find((m) => Boolean(m.es_recepcion_unidad)) ?? motivos[0];
      const motivoFinal = idMotivoIngreso || (motivoAuto ? Number(motivoAuto.id_motivo_ingreso) : 1);
      const sucursalTarget =
        idSucursal ||
        useUIStore.getState().sucursal_elegida?.id_sucursal ||
        useUIStore.getState().sucursales[0]?.id_sucursal ||
        1;

      if (programacion) {
        // MODO 1: Confirmar Programación existente en una sola petición.
        // Si la programación no trajo tipo_ingreso / proveedores / clientes / guías,
        // el operador puede completarlos al confirmar la llegada.
        const proveedoresNuevos =
          !lockedProveedores &&
          emisorCarga === "Proveedor" &&
          proveedoresSeleccionados.length > 0;
        const clientesNuevos =
          !lockedClientes &&
          emisorCarga === "Cliente" &&
          clientesSeleccionados.length > 0;

        const hayGuiaDirecta =
          emisorCarga !== null &&
          guiasConfirmacion.length === 0 &&
          (guiaDirectaRemitente.trim() !== "" ||
            guiaDirectaTransportista.trim() !== "" ||
            guiaDirectaRemitenteArchivo !== null ||
            guiaDirectaTransportistaArchivo !== null);

        const guiasAEnviar: IGuiaUnificada[] = hayGuiaDirecta
          ? [
              {
                emisor: emisorCarga ?? "Proveedor",
                id_proveedor: 0,
                id_proveedor_emisor: null,
                id_cliente_emisor: null,
                id_empresa_emisora: emisorCarga === "Empresa" ? 1 : null,
                guia_remitente: guiaDirectaRemitente.trim().toUpperCase(),
                guia_transportista: guiaDirectaTransportista.trim().toUpperCase(),
                guia_remitente_archivo: null,
                guia_transportista_archivo: null,
              },
            ]
          : guiasConfirmacion;

        const debeEnviarGuias =
          guiasCapturadasEnConfirmacion() ||
          Object.keys(guiasArchivos).length > 0 ||
          guiaArchivoQuitado ||
          proveedoresNuevos ||
          clientesNuevos ||
          hayGuiaDirecta;

        const archivosPorPosicion: Record<
          number,
          { guia_remitente?: File; guia_transportista?: File }
        > = {};
        if (debeEnviarGuias) {
          if (hayGuiaDirecta) {
            if (guiaDirectaRemitenteArchivo || guiaDirectaTransportistaArchivo) {
              archivosPorPosicion[0] = {
                guia_remitente: guiaDirectaRemitenteArchivo ?? undefined,
                guia_transportista: guiaDirectaTransportistaArchivo ?? undefined,
              };
            }
          } else {
            guiasConfirmacion.forEach((guia, posicion) => {
              const archivos = guiasArchivos[claveGuiaEntidad(guia)];
              if (archivos?.guia_remitente || archivos?.guia_transportista) {
                archivosPorPosicion[posicion] = archivos;
              }
            });
          }
        }

        const updated: ProgramacionDetail = await ProgramarRecepcionService.confirmarProgramacion(programacion.id, {
          id_empresa_transporte: idEmp ?? undefined,
          id_vehiculo: idVeh ?? undefined,
          id_tipo_vehiculo: idTip ?? undefined,
          id_sucursal: idSucursal ?? undefined,
          id_conductor: idConductor ?? undefined,
          id_vehiculo_carreta: idVehiculoCarreta ?? undefined,
          observacion: observacion || undefined,
          estado_ingreso: estadoIngreso ?? undefined,
          tipo_ingreso:
            !lockedEmisorCarga && emisorCarga
              ? tipoIngresoPorEmisor(emisorCarga)
              : undefined,
          proveedores: proveedoresNuevos ? proveedoresSeleccionados : undefined,
          clientes: clientesNuevos ? clientesSeleccionados : undefined,
          motivo: 'Confirmación inicial',
          evidencias: evidencias.length > 0 ? evidencias : undefined,
          guias: debeEnviarGuias ? guiasAEnviar : undefined,
          guias_archivos: debeEnviarGuias ? archivosPorPosicion : undefined,
        });

        const updatedRecepcion: RecepcionUnidadResponse = {
          ...programacion,
          id_vehiculo: updated.id_vehiculo,
          vehiculo_placa: updated.vehiculo_placa,
          id_tipo_vehiculo: updated.id_tipo_vehiculo,
          tipo_vehiculo_nombre: updated.tipo_vehiculo_nombre,
          id_conductor: updated.id_conductor,
          conductor_nombre_completo: updated.conductor_nombre_completo,
          conductor_dni: updated.conductor_dni,
          conductor_numero_licencia: updated.conductor_numero_licencia,
          id_sucursal: updated.id_sucursal,
          fecha_hora_inicio_pesaje: updated.fecha_hora_inicio_pesaje,
          fecha_hora_final_pesaje: updated.fecha_hora_final_pesaje,
          estado: updated.estado,
          fecha_hora_ingreso: updated.fecha_hora_ingreso,
          id_empleado_registro: updated.id_empleado_registro,
          empleado_registro_nombre: updated.empleado_registro_nombre ?? "",
          empresa_transporte_razon_social: updated.empresa_transporte_razon_social,
          id_proveedor_minero: updated.id_proveedor_minero ?? null,
          proveedor_razon_social: updated.proveedor_razon_social ?? null,
          id_empleado_autoriza: updated.id_empleado_autoriza,
          empleado_autoriza_nombre: updated.empleado_autoriza_nombre,
          id_empleado_recepcion: updated.id_empleado_recepcion,
          empleado_recepcion_nombre: updated.empleado_recepcion_nombre,
          tipo_ingreso: updated.tipo_ingreso ?? programacion.tipo_ingreso,
          id_vehiculo_carreta: updated.id_vehiculo_carreta,
          vehiculo_carreta_placa: updated.vehiculo_carreta_placa,
          evidencias:
            (updated as unknown as RecepcionUnidadResponse).evidencias ?? [],
          observacion: updated.observacion,
          estado_salida: updated.estado_salida,
          estado_ingreso: updated.estado_ingreso ?? programacion.estado_ingreso,
          guias_salida: updated.guias_salida ?? programacion.guias_salida ?? [],
          fecha_hora_salida: updated.fecha_hora_salida,
          observacion_salida: updated.observacion_salida,
          estado_pesaje: updated.estado_pesaje,
          es_programacion: updated.es_programacion,
          fecha_estimada_llegada: updated.fecha_estimada_llegada,
          guias: (updated.guias && updated.guias.length > 0
            ? updated.guias
            : guiasConfirmacion.length > 0
              ? guiasConfirmacion
              : (programacion.guias ?? [])
          ).map((g) => ({
            ...g,
            id_proveedor: g.id_proveedor ?? g.id_proveedor_emisor ?? 0,
            momento:
              g.momento === "Entrada" || g.momento === "Salida"
                ? g.momento
                : undefined,
            emisor:
              g.emisor === "Empresa" ||
              g.emisor === "Proveedor" ||
              g.emisor === "Cliente"
                ? g.emisor
                : undefined,
          })),
          proveedores: updated.proveedores ?? programacion.proveedores ?? [],
          clientes: updated.clientes ?? programacion.clientes ?? [],
          guia_remitente: updated.guia_remitente ?? null,
          guia_transportista: updated.guia_transportista ?? null,
          documentos_programacion: (updated.documentos_programacion as IDocumentoProgramacion | null) ?? programacion.documentos_programacion ?? null,
          es_recepcion_ficticia: updated.es_recepcion_ficticia,
          // El ticket de ingreso se genera al confirmar la llegada: se copia
          // para que la columna "Ticket" de la tabla lo muestre de inmediato.
          id_ticket_recepcion_unidades: updated.id_ticket_recepcion_unidades,
          ticket_correlativo: updated.ticket_correlativo,
          ticket_numero_correlativo: updated.ticket_numero_correlativo,
          campos_bloqueados:
            updated.campos_bloqueados ?? programacion.campos_bloqueados ?? [],
          visita: updated.visita as RecepcionUnidadResponse["visita"],
        };

        const visitantesValidos = visitantes
          .filter((v) => Boolean((v.nombre && v.nombre.trim()) || (v.dni && v.dni.trim()) || v.id_visitante))
          .map((v) => ({
            id_visitante: v.id_visitante || undefined,
            nombre: v.nombre?.trim() || "VISITANTE",
            apellido: v.apellido?.trim() || undefined,
            dni: v.dni?.trim() || undefined,
            telefono: v.telefono?.trim() || undefined,
            es_conductor: v.es_conductor,
            id_visita_vehiculo: v.id_visita_vehiculo ?? undefined,
            foto_documento: v.foto_documento,
          }));

        let visita: ProgramacionVisitaPayload | undefined = undefined;
        if (visitantesValidos.length > 0 || vehiculos.length > 0) {
          const payload: ConfirmarVisitaPayload = {
            id_recepcion_unidad: programacion.id,
            id_motivo_ingreso: motivoFinal,
            observacion: observacion || undefined,
            vehiculos: vehiculos.map((v) => ({
              id: v.id,
              placa: v.placa,
              cantidad_personas: v.cantidad_personas,
              archivos: v.archivos,
            })),
            visitantes: visitantesValidos,
          };
          visita = await RecepcionUnidadesService.crearVisitaParaProgramacion(payload);
        }

        notifySuccess(
          "Ingreso confirmado correctamente.",
        );
        setEvidencias([]);
        return { visita, updatedRecepcion };
      } else {
        // MODO 2: Registro Directo de Recepción (No Programada)
        const vehiculoSel = vehiculosCatalog.find((v) => v.id_vehiculo === idVeh);
        const placa = vehiculoSel?.placa || "";

        const visitantesValidos = visitantes
          .filter((v) => Boolean((v.nombre && v.nombre.trim()) || (v.dni && v.dni.trim()) || v.id_visitante))
          .map((v) => ({
            id_visitante: v.id_visitante || undefined,
            nombre: v.nombre?.trim() || "VISITANTE",
            apellido: v.apellido?.trim() || undefined,
            dni: v.dni?.trim() || undefined,
            telefono: v.telefono?.trim() || undefined,
            es_conductor: v.es_conductor,
            id_visita_vehiculo: v.id_visita_vehiculo ?? undefined,
            foto_documento: v.foto_documento,
          }));

        const hasVisitaInfo = visitantesValidos.length > 0 || vehiculos.length > 0;

        // Cada entidad seleccionada aporta su propia guía (remitente,
        // transportista) y sus archivos. Los archivos viajan indexados por
        // la posición que ocupa la guía en el array.
        const guias = guiasConfirmacion.map((g) => ({
          id: g.id ?? undefined,
          emisor: g.emisor ?? emisorCarga ?? "Proveedor",
          id_proveedor: g.id_proveedor,
          id_proveedor_emisor: g.id_proveedor_emisor ?? (g.id_proveedor > 0 ? g.id_proveedor : null),
          id_cliente_emisor: g.id_cliente_emisor ?? null,
          id_empresa_emisora: g.id_empresa_emisora ?? (g.emisor === "Empresa" ? 1 : null),
          guia_remitente: g.guia_remitente.trim().toUpperCase(),
          guia_transportista: g.guia_transportista.trim().toUpperCase(),
          guia_remitente_archivo: null,
          guia_transportista_archivo: null,
        }));

        const guiasArchivosPorPosicion: Record<
          number,
          { guia_remitente?: File; guia_transportista?: File }
        > = {};
        guiasConfirmacion.forEach((g, posicion) => {
          const archivos = guiasArchivos[claveGuiaEntidad(g)];
          if (archivos?.guia_remitente || archivos?.guia_transportista) {
            guiasArchivosPorPosicion[posicion] = archivos;
          }
        });

        const hayGuiaDirecta =
          emisorCarga !== null &&
          (guiaDirectaRemitente.trim() !== "" ||
            guiaDirectaTransportista.trim() !== "" ||
            guiaDirectaRemitenteArchivo !== null ||
            guiaDirectaTransportistaArchivo !== null);

        if (guias.length === 0 && hayGuiaDirecta) {
          guias.push({
            id: undefined,
            emisor: emisorCarga ?? "Proveedor",
            id_proveedor: 0,
            id_proveedor_emisor: null,
            id_cliente_emisor: null,
            id_empresa_emisora: emisorCarga === "Empresa" ? 1 : null,
            guia_remitente: guiaDirectaRemitente.trim().toUpperCase(),
            guia_transportista: guiaDirectaTransportista.trim().toUpperCase(),
            guia_remitente_archivo: null,
            guia_transportista_archivo: null,
          });
          if (guiaDirectaRemitenteArchivo || guiaDirectaTransportistaArchivo) {
            guiasArchivosPorPosicion[0] = {
              guia_remitente: guiaDirectaRemitenteArchivo ?? undefined,
              guia_transportista: guiaDirectaTransportistaArchivo ?? undefined,
            };
          }
        }

        const payload: CrearRecepcionRequest = {
          id_vehiculo: idVeh,
          placa: placa || undefined,
          id_empresa_transporte: idEmp,
          id_tipo_vehiculo: idTip || undefined,
          id_conductor: idConductor,
          id_vehiculo_carreta: idVehiculoCarreta ?? null,
          id_sucursal: sucursalTarget,
          tipo_ingreso: tipoIngresoPorEmisor(emisorCarga),
          estado_ingreso: estadoIngreso ?? undefined,
          fecha_hora_ingreso: aBackendDateTime(fechaHoraIngreso),
          ya_salio: yaSalio,
          fecha_hora_salida: yaSalio ? aBackendDateTime(fechaHoraSalida) : undefined,
          estado_salida: yaSalio ? (estadoSalida ?? undefined) : undefined,
          observacion_salida: yaSalio ? (observacionSalida.trim() || undefined) : undefined,
          proveedores: emisorCarga === "Proveedor" ? proveedoresSeleccionados : [],
          clientes: emisorCarga === "Cliente" ? clientesSeleccionados : [],
          guias: emisorCarga === null ? [] : guias,
          guias_archivos: emisorCarga === null ? {} : guiasArchivosPorPosicion,
          id_motivo_ingreso: hasVisitaInfo ? motivoFinal : undefined,
          observacion: observacion || undefined,
          evidencias,
          vehiculos: vehiculos.map((v) => ({
            id: v.id,
            placa: v.placa,
            cantidad_personas: v.cantidad_personas,
            archivos: v.archivos,
          })),
          visitantes: visitantesValidos,
        };

        const created = await RecepcionUnidadesService.crearRecepcion(payload);
        notifySuccess(
          "Ingreso registrado correctamente.",
        );
        setEvidencias([]);
        return { updatedRecepcion: created };
      }
    } catch (e) {
      console.error(e);
      const axiosLike = e as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const backendMsg = axiosLike?.response?.data?.message;
      const fallback =
        e instanceof Error && e.message
          ? e.message
          : "Error al procesar la recepción de unidad";
      notifyError(backendMsg || fallback);
      return null;
    } finally {
      setLoadingConfirmar(false);
    }
  };

  return {
    programacion,
    motivos,
    loadingMotivos,
    empresasCatalog,
    vehiculosCatalog,
    conductoresCatalog,
    proveedoresCatalog,
    clientesCatalog,
    loadingCatalogos,
    tiposVehiculoCatalog,
    idSucursal,
    setIdSucursal,
    idConductor,
    setIdConductor,
    lockedConductor,
    lockedEmisorCarga,
    lockedProveedores,
    lockedClientes,
    idEmpresaTransporteEditado,
    setIdEmpresaTransporteEditado,
    idVehiculoEditado,
    setIdVehiculoEditado,
    idVehiculoCarreta,
    setIdVehiculoCarreta,
    idTipoVehiculoEditado,
    setIdTipoVehiculoEditado,
    idMotivoIngreso,
    setIdMotivoIngreso,
    observacion,
    setObservacion,
    estadoIngreso,
    setEstadoIngreso,
    fechaHoraIngreso,
    setFechaHoraIngreso,
    yaSalio,
    setYaSalio,
    fechaHoraSalida,
    setFechaHoraSalida,
    estadoSalida,
    setEstadoSalida,
    observacionSalida,
    setObservacionSalida,
    guiaDirectaRemitente,
    setGuiaDirectaRemitente,
    guiaDirectaTransportista,
    setGuiaDirectaTransportista,
    guiaDirectaRemitenteArchivo,
    setGuiaDirectaRemitenteArchivo,
    guiaDirectaTransportistaArchivo,
    setGuiaDirectaTransportistaArchivo,
    guiasConfirmacion,
    setGuiaConfirmacion,
    emisorCarga,
    setEmisorCarga,
    proveedoresSeleccionados,
    setProveedoresSeleccionados,
    clientesSeleccionados,
    setClientesSeleccionados,
    guiasArchivos,
    setGuiaArchivo,
    quitarArchivoGuia,
    guiaConfirmacionDe,
    guiaBloqueadaDe,
    guiaArchivoBloqueadoDe,
    evidencias,
    setEvidencias,
    handleConductorCreado,
    handleVehiculoCreado,
    handleCarretaCreada,
    handleTipoVehiculoCreado,
    handleEmpresaCreada,
    handleProveedorCreado,
    handleClienteCreado,
    vehiculos,
    visitantes,
    setVisitante,
    eliminarVisitante,
    agregarAcompananteUnidad,
    agregarVehiculoConSlots,
    editarVehiculoConSlots,
    eliminarVehiculo,
    actualizarCantidadPersonas,
    confirmar,
    loadingVehiculo,
    loadingConfirmar,
  };
};
