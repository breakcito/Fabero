import { useState, useCallback, useRef } from "react";
import { ProgramarRecepcionService } from "../service/programar-recepcion.service";
import { AuxService } from "../../../service/auxiliar.service";
import type {
  CrearProgramacionRequest,
  GuiaProgramacionArchivos,
  GuiaProgramacionInput,
  GuiaProgramacionPayload,
  TipoIngresoProgramacion,
} from "../service/programar-recepcion.requests";
import type {
  ClienteCatalogItem,
  ConcesionProveedorItem,
  DespachoActivoItem,
  ProgramacionDetail,
  PuntoGuiaItem,
} from "../service/programar-recepcion.responses";
import type { RES_EmpresaTransporte } from "../../../service/responses/empresa-transporte";
import type { RES_Vehiculo } from "../../../service/responses/vehiculo";
import type { RES_Proveedor } from "../../../service/responses/proveedor";
import type { RES_TipoVehiculo } from "../../../service/responses/tipo-vehiculo";
import type { RES_Conductor } from "../../../service/responses/conductor";
import type { EmpresaTransporteResponse } from "../../empresas-transporte/service/empresas-transporte.responses";
import type { PlantaDestinoResponse } from "../../plantas-destino/service/plantas-destino.responses";
import type { ProveedorResponse } from "../../proveedores-mineros/service/proveedores.responses";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import { useNotify } from "../../../hooks/useNotify";
import { useUIStore } from "../../../stores/ui.store";

export interface ProgramacionFormState {
  id_empresa_transporte: number;
  tipo_ingreso: TipoIngresoProgramacion | "";
  id_despacho: number | null;
  id_vehiculo?: number;
  id_tipo_vehiculo?: number;
  id_conductor?: number;
  id_sucursal?: number;
  fecha_estimada_llegada: string;
  id_vehiculo_carreta?: number | null;
  observacion: string;
  proveedores: number[];
  clientes: number[];
  guias: GuiaProgramacionInput[];
  guias_clientes: GuiaProgramacionInput[];
  guia_entrada_despacho: GuiaProgramacionInput;
  guia_despacho: GuiaProgramacionInput;
  incluir_guia_salida: boolean;
}

const guiaClienteVacia = (idCliente: number): GuiaProgramacionInput => ({
  id: null,
  id_proveedor: null,
  id_proveedor_emisor: null,
  id_cliente: idCliente,
  id_cliente_emisor: idCliente,
  id_punto_origen: null,
  id_punto_destino: null,
  id_concesion: null,
  peso_guia_remision: "",
  fecha_emision: "",
  fecha_inicio_traslado: "",
  guia_remitente: "",
  guia_transportista: "",
  guia_remitente_archivo: null,
  guia_transportista_archivo: null,
  guia_remitente_file: null,
  guia_transportista_file: null,
});

const guiaProveedorVacia = (idProveedor: number): GuiaProgramacionInput => ({
  id: null,
  id_proveedor: idProveedor,
  id_proveedor_emisor: idProveedor,
  id_punto_origen: null,
  id_punto_destino: null,
  id_concesion: null,
  peso_guia_remision: "",
  fecha_emision: "",
  fecha_inicio_traslado: "",
  guia_remitente: "",
  guia_transportista: "",
  guia_remitente_archivo: null,
  guia_transportista_archivo: null,
  guia_remitente_file: null,
  guia_transportista_file: null,
});

const guiaDespachoVacia = (
  idPuntoDestino: number | null = null,
): GuiaProgramacionInput => ({
  id: null,
  id_proveedor: null,
  id_proveedor_emisor: null,
  id_punto_origen: null,
  id_punto_destino: idPuntoDestino,
  id_concesion: null,
  peso_guia_remision: "",
  fecha_emision: "",
  fecha_inicio_traslado: "",
  guia_remitente: "",
  guia_transportista: "",
  guia_remitente_archivo: null,
  guia_transportista_archivo: null,
  guia_remitente_file: null,
  guia_transportista_file: null,
});

const guiaTieneDatos = (g: GuiaProgramacionInput): boolean =>
  g.guia_remitente.trim() !== "" ||
  g.guia_transportista.trim() !== "" ||
  Boolean(g.id_punto_destino) ||
  Boolean(g.fecha_emision) ||
  Boolean(g.fecha_inicio_traslado) ||
  (g.peso_guia_remision !== "" &&
    g.peso_guia_remision !== null &&
    Number(g.peso_guia_remision) > 0) ||
  Boolean(g.guia_remitente_file) ||
  Boolean(g.guia_transportista_file) ||
  Boolean(g.guia_remitente_archivo) ||
  Boolean(g.guia_transportista_archivo);

const INITIAL_FORM: ProgramacionFormState = {
  id_empresa_transporte: 0,
  tipo_ingreso: "",
  id_despacho: null,
  id_vehiculo: undefined,
  id_tipo_vehiculo: undefined,
  id_conductor: undefined,
  id_sucursal: undefined,
  fecha_estimada_llegada: "",
  id_vehiculo_carreta: undefined,
  observacion: "",
  proveedores: [],
  clientes: [],
  guias: [],
  guias_clientes: [],
  guia_entrada_despacho: guiaDespachoVacia(),
  guia_despacho: guiaDespachoVacia(),
  incluir_guia_salida: false,
};

const extractErrorMessage = (e: unknown, fallback: string): string => {
  const axiosLike = e as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return (
    axiosLike?.response?.data?.message ||
    (e instanceof Error && e.message ? e.message : fallback)
  );
};

export const useProgramarForm = (
  onSuccess: (nueva: ProgramacionDetail) => void,
  programacion?: ProgramacionDetail | null,
) => {
  const { notifySuccess, notifyError } = useNotify();
  const [form, setForm] = useState<ProgramacionFormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);

  const esEdicion = Boolean(programacion?.id);

  const [empresas, setEmpresas] = useState<RES_EmpresaTransporte[]>([]);
  const [vehiculos, setVehiculos] = useState<RES_Vehiculo[]>([]);
  const [proveedores, setProveedores] = useState<RES_Proveedor[]>([]);
  const [clientesCatalog, setClientesCatalog] = useState<ClienteCatalogItem[]>(
    [],
  );
  const [despachosActivos, setDespachosActivos] = useState<
    DespachoActivoItem[]
  >([]);
  const [tiposVehiculo, setTiposVehiculo] = useState<RES_TipoVehiculo[]>([]);
  const [conductores, setConductores] = useState<RES_Conductor[]>([]);

  const [puntosOrigenPorProveedor, setPuntosOrigenPorProveedor] = useState<
    Record<number, PuntoGuiaItem[]>
  >({});
  const [concesionesPorProveedor, setConcesionesPorProveedor] = useState<
    Record<number, ConcesionProveedorItem[]>
  >({});
  const [loadingProveedorAux, setLoadingProveedorAux] = useState<
    Record<number, boolean>
  >({});
  const fetchedProveedoresRef = useRef<Set<number>>(new Set());

  const [puntosPorCliente, setPuntosPorCliente] = useState<
    Record<number, PuntoGuiaItem[]>
  >({});
  const [loadingClienteAux, setLoadingClienteAux] = useState<
    Record<number, boolean>
  >({});
  const fetchedClientesRef = useRef<Set<number>>(new Set());

  const [puntosDestinoDespacho, setPuntosDestinoDespacho] = useState<
    PuntoGuiaItem[]
  >([]);
  const [loadingPuntosDestino, setLoadingPuntosDestino] = useState(false);

  const [loadingEmpresas, setLoadingEmpresas] = useState(false);
  const [loadingVehiculos, setLoadingVehiculos] = useState(false);
  const [loadingProveedores, setLoadingProveedores] = useState(false);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [loadingDespachos, setLoadingDespachos] = useState(false);
  const [loadingTiposVehiculo, setLoadingTiposVehiculo] = useState(false);
  const [loadingConductores, setLoadingConductores] = useState(false);

  const cargarAuxProveedor = useCallback(async (idProveedor: number) => {
    if (!idProveedor || fetchedProveedoresRef.current.has(idProveedor)) return;
    fetchedProveedoresRef.current.add(idProveedor);

    setLoadingProveedorAux((prev) => ({ ...prev, [idProveedor]: true }));
    try {
      const [puntos, concesiones] = await Promise.all([
        ProgramarRecepcionService.getPuntosOrigenProveedor(idProveedor),
        ProgramarRecepcionService.getConcesionesProveedor(idProveedor),
      ]);
      setPuntosOrigenPorProveedor((prev) => ({
        ...prev,
        [idProveedor]: puntos,
      }));
      setConcesionesPorProveedor((prev) => ({
        ...prev,
        [idProveedor]: concesiones,
      }));
    } catch (e) {
      console.error(e);
      fetchedProveedoresRef.current.delete(idProveedor);
    } finally {
      setLoadingProveedorAux((prev) => ({ ...prev, [idProveedor]: false }));
    }
  }, []);

  const cargarPuntosCliente = useCallback(async (idCliente: number) => {
    if (!idCliente || fetchedClientesRef.current.has(idCliente)) return;
    fetchedClientesRef.current.add(idCliente);

    setLoadingClienteAux((prev) => ({ ...prev, [idCliente]: true }));
    try {
      const puntos =
        await ProgramarRecepcionService.getPuntosDestinoCliente(idCliente);
      setPuntosPorCliente((prev) => ({ ...prev, [idCliente]: puntos }));
    } catch (e) {
      console.error(e);
      fetchedClientesRef.current.delete(idCliente);
    } finally {
      setLoadingClienteAux((prev) => ({ ...prev, [idCliente]: false }));
    }
  }, []);

  const cargarPuntosDestinoCliente = useCallback(async (idCliente: number) => {
    if (!idCliente) {
      setPuntosDestinoDespacho([]);
      return;
    }
    setLoadingPuntosDestino(true);
    try {
      const puntos =
        await ProgramarRecepcionService.getPuntosDestinoCliente(idCliente);
      setPuntosDestinoDespacho(puntos);
    } catch (e) {
      console.error(e);
      setPuntosDestinoDespacho([]);
    } finally {
      setLoadingPuntosDestino(false);
    }
  }, []);

  const cargarCatalogos = useCallback(async () => {
    setLoadingEmpresas(true);
    setLoadingVehiculos(true);
    setLoadingProveedores(true);
    setLoadingClientes(true);
    setLoadingDespachos(true);
    setLoadingTiposVehiculo(true);
    setLoadingConductores(true);

    try {
      const [emp, veh, prov, cliRes, desp, tipos, cond] = await Promise.all([
        AuxService.get_empresas_transporte(),
        AuxService.get_vehiculos(),
        AuxService.get_proveedores(),
        AuxService.get_clientes({ estado: EstadoBase.Activo }),
        ProgramarRecepcionService.getDespachosActivos(),
        AuxService.get_tipos_vehiculo(),
        AuxService.get_conductores(),
      ]);
      setEmpresas(Array.isArray(emp) ? emp : []);
      setVehiculos(Array.isArray(veh) ? veh : []);
      if (prov && prov.success && Array.isArray(prov.data)) {
        setProveedores(prov.data);
      } else if (Array.isArray(prov)) {
        setProveedores(prov as unknown as RES_Proveedor[]);
      }
      if (cliRes && cliRes.success && Array.isArray(cliRes.data)) {
        setClientesCatalog(cliRes.data);
      } else {
        setClientesCatalog([]);
      }
      setDespachosActivos(Array.isArray(desp) ? desp : []);
      setTiposVehiculo(Array.isArray(tipos) ? tipos : []);
      setConductores(Array.isArray(cond) ? cond : []);
    } catch (e) {
      console.error(e);
      notifyError("Error al cargar los catálogos de programación");
    } finally {
      setLoadingEmpresas(false);
      setLoadingVehiculos(false);
      setLoadingProveedores(false);
      setLoadingClientes(false);
      setLoadingDespachos(false);
      setLoadingTiposVehiculo(false);
      setLoadingConductores(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = useCallback(
    <K extends keyof ProgramacionFormState>(
      key: K,
      value: ProgramacionFormState[K],
    ) => {
      setForm((prev) => {
        const next = { ...prev, [key]: value };
        if (key === "id_vehiculo" && value) {
          const vFound = vehiculos.find((v) => v.id_vehiculo === Number(value));
          if (vFound?.id_tipo_vehiculo) {
            next.id_tipo_vehiculo = vFound.id_tipo_vehiculo;
          }
        }
        return next;
      });
    },
    [vehiculos],
  );

  const setTipoIngreso = useCallback((valor: string | null) => {
    const tipo = (valor ?? "") as TipoIngresoProgramacion | "";
    setForm((prev) => {
      if (prev.tipo_ingreso === tipo) return prev;
      return {
        ...prev,
        tipo_ingreso: tipo,
        id_despacho: tipo === "Despacho de Mineral" ? prev.id_despacho : null,
        proveedores: tipo === "Recepción de Mineral" ? prev.proveedores : [],
        guias: tipo === "Recepción de Mineral" ? prev.guias : [],
        clientes: tipo === "Otros Servicios" ? prev.clientes : [],
        guias_clientes: tipo === "Otros Servicios" ? prev.guias_clientes : [],
        guia_entrada_despacho:
          tipo === "Despacho de Mineral"
            ? prev.guia_entrada_despacho
            : guiaDespachoVacia(),
        guia_despacho:
          tipo === "Despacho de Mineral"
            ? prev.guia_despacho
            : guiaDespachoVacia(),
        incluir_guia_salida: false,
      };
    });
    if (tipo !== "Despacho de Mineral") {
      setPuntosDestinoDespacho([]);
    }
  }, []);

  const setDespachoSeleccionado = useCallback(
    (idDespacho: number | null) => {
      const despacho = idDespacho
        ? despachosActivos.find((d) => d.id === idDespacho) ?? null
        : null;

      setForm((prev) => ({
        ...prev,
        id_despacho: idDespacho,
        guia_despacho: {
          ...prev.guia_despacho,
          id_punto_destino: despacho?.id_punto_destino ?? null,
        },
      }));

      if (despacho?.puntos_destino && despacho.puntos_destino.length > 0) {
        setPuntosDestinoDespacho(despacho.puntos_destino);
      } else if (despacho?.id_cliente) {
        void cargarPuntosDestinoCliente(despacho.id_cliente);
      } else {
        setPuntosDestinoDespacho([]);
      }
    },
    [despachosActivos, cargarPuntosDestinoCliente],
  );

  const reset = useCallback(() => {
    setForm(INITIAL_FORM);
    setPuntosDestinoDespacho([]);
    setPuntosOrigenPorProveedor({});
    setConcesionesPorProveedor({});
    setLoadingProveedorAux({});
    fetchedProveedoresRef.current.clear();
    setPuntosPorCliente({});
    setLoadingClienteAux({});
    fetchedClientesRef.current.clear();
  }, []);

  const setProveedoresSeleccionados = useCallback(
    (ids: string[]) => {
      const nuevos = ids
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0);

      nuevos.forEach((id) => {
        void cargarAuxProveedor(id);
      });

      setForm((prev) => {
        const actuales = prev.guias.map((g) => Number(g.id_proveedor ?? 0));
        const conservadas = prev.guias.filter((g) =>
          nuevos.includes(Number(g.id_proveedor ?? 0)),
        );
        const agregadas = nuevos
          .filter((id) => !actuales.includes(id))
          .map((id) => guiaProveedorVacia(id));

        return {
          ...prev,
          proveedores: nuevos,
          guias: [...conservadas, ...agregadas],
        };
      });
    },
    [cargarAuxProveedor],
  );

  const setClientesSeleccionados = useCallback(
    (ids: string[]) => {
      const nuevos = ids
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0);

      nuevos.forEach((id) => {
        void cargarPuntosCliente(id);
      });

      setForm((prev) => {
        const actuales = prev.guias_clientes.map((g) =>
          Number(g.id_cliente_emisor ?? g.id_cliente ?? 0),
        );
        const conservadas = prev.guias_clientes.filter((g) =>
          nuevos.includes(Number(g.id_cliente_emisor ?? g.id_cliente ?? 0)),
        );
        const agregadas = nuevos
          .filter((id) => !actuales.includes(id))
          .map((id) => guiaClienteVacia(id));

        return {
          ...prev,
          clientes: nuevos,
          guias_clientes: [...conservadas, ...agregadas],
        };
      });
    },
    [cargarPuntosCliente],
  );

  const updateGuiaCliente = useCallback(
    (idCliente: number, patch: Partial<GuiaProgramacionInput>) => {
      setForm((prev) => ({
        ...prev,
        guias_clientes: prev.guias_clientes.map((g) =>
          Number(g.id_cliente_emisor ?? g.id_cliente ?? 0) === idCliente
            ? { ...g, ...patch }
            : g,
        ),
      }));
    },
    [],
  );

  const removeArchivoGuiaCliente = useCallback(
    (
      idCliente: number,
      tipo: "guia_remitente" | "guia_transportista",
    ) => {
      setForm((prev) => ({
        ...prev,
        guias_clientes: prev.guias_clientes.map((g) =>
          Number(g.id_cliente_emisor ?? g.id_cliente ?? 0) === idCliente
            ? {
                ...g,
                [`${tipo}_archivo`]: null,
                [`${tipo}_file`]: null,
              }
            : g,
        ),
      }));
    },
    [],
  );

  const updateGuiaProveedor = useCallback(
    (idProveedor: number, patch: Partial<GuiaProgramacionInput>) => {
      setForm((prev) => ({
        ...prev,
        guias: prev.guias.map((g) =>
          Number(g.id_proveedor ?? 0) === idProveedor ? { ...g, ...patch } : g,
        ),
      }));
    },
    [],
  );

  const removeArchivoGuiaProveedor = useCallback(
    (
      idProveedor: number,
      tipo: "guia_remitente" | "guia_transportista",
    ) => {
      setForm((prev) => ({
        ...prev,
        guias: prev.guias.map((g) =>
          Number(g.id_proveedor ?? 0) === idProveedor
            ? {
                ...g,
                [`${tipo}_archivo`]: null,
                [`${tipo}_file`]: null,
              }
            : g,
        ),
      }));
    },
    [],
  );

  const updateGuiaEntradaDespacho = useCallback(
    (patch: Partial<GuiaProgramacionInput>) => {
      setForm((prev) => ({
        ...prev,
        guia_entrada_despacho: { ...prev.guia_entrada_despacho, ...patch },
      }));
    },
    [],
  );

  const removeArchivoGuiaEntradaDespacho = useCallback(
    (tipo: "guia_remitente" | "guia_transportista") => {
      setForm((prev) => ({
        ...prev,
        guia_entrada_despacho: {
          ...prev.guia_entrada_despacho,
          [`${tipo}_archivo`]: null,
          [`${tipo}_file`]: null,
        },
      }));
    },
    [],
  );

  const updateGuiaDespacho = useCallback(
    (patch: Partial<GuiaProgramacionInput>) => {
      setForm((prev) => ({
        ...prev,
        guia_despacho: { ...prev.guia_despacho, ...patch },
      }));
    },
    [],
  );

  const removeArchivoGuiaDespacho = useCallback(
    (tipo: "guia_remitente" | "guia_transportista") => {
      setForm((prev) => ({
        ...prev,
        guia_despacho: {
          ...prev.guia_despacho,
          [`${tipo}_archivo`]: null,
          [`${tipo}_file`]: null,
        },
      }));
    },
    [],
  );

  const cargarProgramacion = useCallback(
    (p: ProgramacionDetail) => {
      const fechaEstimada = p.fecha_estimada_llegada
        ? p.fecha_estimada_llegada.slice(0, 10)
        : "";

      const tipoIngreso = (p.tipo_ingreso ?? "") as
        | TipoIngresoProgramacion
        | "";
      const guiasEntradaExistentes = (p.guias ?? []).filter(
        (item) => (item.momento ?? "Entrada") === "Entrada",
      );
      const guiasSalidaLista = [
        ...((p.guias_salida ?? []) as typeof guiasEntradaExistentes),
        ...(p.guias ?? []).filter((item) => item.momento === "Salida"),
      ];
      const guiasSalidaVistas = new Set<number>();
      const guiasSalidaExistentes = guiasSalidaLista.filter((item) => {
        if (!item.id) return true;
        if (guiasSalidaVistas.has(item.id)) return false;
        guiasSalidaVistas.add(item.id);
        return true;
      });

      const idsProveedor = (p.proveedores ?? []).map(
        (prov) => prov.id_proveedor,
      );
      const idsCliente = (p.clientes ?? []).map((cli) => cli.id_cliente);

      if (tipoIngreso === "Recepción de Mineral") {
        idsProveedor.forEach((id) => {
          void cargarAuxProveedor(id);
        });
      }

      if (tipoIngreso === "Otros Servicios") {
        idsCliente.forEach((id) => {
          void cargarPuntosCliente(id);
        });
      }

      if (tipoIngreso === "Despacho de Mineral" && p.despacho_cliente_id) {
        void cargarPuntosDestinoCliente(p.despacho_cliente_id);
      }

      const guiasProveedor: GuiaProgramacionInput[] = idsProveedor.map(
        (idProveedor) => {
          const g = guiasEntradaExistentes.find(
            (item) =>
              Number(item.id_proveedor_emisor ?? item.id_proveedor ?? 0) ===
              idProveedor,
          );
          if (!g) return guiaProveedorVacia(idProveedor);
          return {
            id: g.id ?? null,
            id_proveedor: idProveedor,
            id_proveedor_emisor: idProveedor,
            id_punto_origen: g.id_punto_origen ?? null,
            id_punto_destino: null,
            id_concesion: g.id_concesion ?? null,
            peso_guia_remision:
              g.peso_guia_remision && Number(g.peso_guia_remision) > 0
                ? Number(g.peso_guia_remision)
                : "",
            fecha_emision: g.fecha_emision ? g.fecha_emision.slice(0, 10) : "",
            fecha_inicio_traslado: g.fecha_inicio_traslado
              ? g.fecha_inicio_traslado.slice(0, 10)
              : "",
            guia_remitente: g.guia_remitente ?? "",
            guia_transportista: g.guia_transportista ?? "",
            guia_remitente_archivo:
              g.guia_remitente_archivo ?? g.documentos?.guia_remitente ?? null,
            guia_transportista_archivo:
              g.guia_transportista_archivo ??
              g.documentos?.guia_transportista ??
              null,
            guia_remitente_file: null,
            guia_transportista_file: null,
          };
        },
      );

      const gEntradaEmp = guiasEntradaExistentes.find(
        (item) => item.emisor === "Empresa",
      );
      const guiaEntradaDespacho: GuiaProgramacionInput = gEntradaEmp
        ? {
            id: gEntradaEmp.id ?? null,
            id_proveedor: null,
            id_proveedor_emisor: null,
            id_punto_origen: null,
            id_punto_destino: null,
            id_concesion: null,
            peso_guia_remision:
              gEntradaEmp.peso_guia_remision &&
              Number(gEntradaEmp.peso_guia_remision) > 0
                ? Number(gEntradaEmp.peso_guia_remision)
                : "",
            fecha_emision: gEntradaEmp.fecha_emision
              ? gEntradaEmp.fecha_emision.slice(0, 10)
              : "",
            fecha_inicio_traslado: gEntradaEmp.fecha_inicio_traslado
              ? gEntradaEmp.fecha_inicio_traslado.slice(0, 10)
              : "",
            guia_remitente: gEntradaEmp.guia_remitente ?? "",
            guia_transportista: gEntradaEmp.guia_transportista ?? "",
            guia_remitente_archivo:
              gEntradaEmp.guia_remitente_archivo ??
              gEntradaEmp.documentos?.guia_remitente ??
              null,
            guia_transportista_archivo:
              gEntradaEmp.guia_transportista_archivo ??
              gEntradaEmp.documentos?.guia_transportista ??
              null,
            guia_remitente_file: null,
            guia_transportista_file: null,
          }
        : guiaDespachoVacia();

      const gDesp = guiasSalidaExistentes[0] ?? null;
      const guiaDespacho: GuiaProgramacionInput = gDesp
        ? {
            id: gDesp.id ?? null,
            id_proveedor: null,
            id_proveedor_emisor: null,
            id_punto_origen: null,
            id_punto_destino:
              gDesp.id_punto_destino ?? p.despacho_punto_destino_id ?? null,
            id_concesion: null,
            peso_guia_remision:
              gDesp.peso_guia_remision && Number(gDesp.peso_guia_remision) > 0
                ? Number(gDesp.peso_guia_remision)
                : "",
            fecha_emision: gDesp.fecha_emision
              ? gDesp.fecha_emision.slice(0, 10)
              : "",
            fecha_inicio_traslado: gDesp.fecha_inicio_traslado
              ? gDesp.fecha_inicio_traslado.slice(0, 10)
              : "",
            guia_remitente: gDesp.guia_remitente ?? "",
            guia_transportista: gDesp.guia_transportista ?? "",
            guia_remitente_archivo:
              gDesp.guia_remitente_archivo ??
              gDesp.documentos?.guia_remitente ??
              null,
            guia_transportista_archivo:
              gDesp.guia_transportista_archivo ??
              gDesp.documentos?.guia_transportista ??
              null,
            guia_remitente_file: null,
            guia_transportista_file: null,
          }
        : guiaDespachoVacia(p.despacho_punto_destino_id ?? null);

      const guiasClientes: GuiaProgramacionInput[] = idsCliente.map(
        (idCliente) => {
          const g = guiasEntradaExistentes.find(
            (item) =>
              item.emisor === "Cliente" &&
              Number(item.id_cliente_emisor ?? 0) === idCliente,
          );
          if (!g) return guiaClienteVacia(idCliente);
          return {
            id: g.id ?? null,
            id_proveedor: null,
            id_proveedor_emisor: null,
            id_cliente: idCliente,
            id_cliente_emisor: idCliente,
            id_punto_origen: g.id_punto_origen ?? null,
            id_punto_destino: null,
            id_concesion: null,
            peso_guia_remision:
              g.peso_guia_remision && Number(g.peso_guia_remision) > 0
                ? Number(g.peso_guia_remision)
                : "",
            fecha_emision: g.fecha_emision ? g.fecha_emision.slice(0, 10) : "",
            fecha_inicio_traslado: g.fecha_inicio_traslado
              ? g.fecha_inicio_traslado.slice(0, 10)
              : "",
            guia_remitente: g.guia_remitente ?? "",
            guia_transportista: g.guia_transportista ?? "",
            guia_remitente_archivo:
              g.guia_remitente_archivo ?? g.documentos?.guia_remitente ?? null,
            guia_transportista_archivo:
              g.guia_transportista_archivo ??
              g.documentos?.guia_transportista ??
              null,
            guia_remitente_file: null,
            guia_transportista_file: null,
          };
        },
      );

      setForm({
        id_empresa_transporte: p.id_empresa_transporte,
        tipo_ingreso: tipoIngreso,
        id_despacho: p.id_despacho ?? null,
        id_vehiculo: p.id_vehiculo ?? undefined,
        id_tipo_vehiculo: p.id_tipo_vehiculo ?? undefined,
        id_conductor: p.id_conductor ?? undefined,
        id_sucursal: p.id_sucursal ?? undefined,
        fecha_estimada_llegada: fechaEstimada,
        id_vehiculo_carreta: p.id_vehiculo_carreta ?? undefined,
        observacion: p.observacion ?? "",
        proveedores: tipoIngreso === "Recepción de Mineral" ? idsProveedor : [],
        clientes: tipoIngreso === "Otros Servicios" ? idsCliente : [],
        guias: guiasProveedor,
        guias_clientes: guiasClientes,
        guia_entrada_despacho: guiaEntradaDespacho,
        guia_despacho: guiaDespacho,
        incluir_guia_salida:
          tipoIngreso !== "Despacho de Mineral" && Boolean(gDesp),
      });
    },
    [cargarAuxProveedor, cargarPuntosCliente, cargarPuntosDestinoCliente],
  );

  const submit = async (): Promise<boolean> => {
    if (!form.id_empresa_transporte) {
      notifyError("Debe seleccionar la empresa de transporte.");
      return false;
    }
    if (!form.id_vehiculo) {
      notifyError("Debe seleccionar el vehículo.");
      return false;
    }
    if (form.tipo_ingreso === "Despacho de Mineral" && !form.id_despacho) {
      notifyError("Debe seleccionar el despacho asociado.");
      return false;
    }

    const idSucursalFinal = esEdicion
      ? form.id_sucursal
      : form.id_sucursal ||
        useUIStore.getState().sucursal_elegida?.id_sucursal ||
        useUIStore.getState().sucursales[0]?.id_sucursal;

    const guiasPayload: GuiaProgramacionPayload[] = [];
    const guiasArchivos: GuiaProgramacionArchivos = {};

    const toPayload = (
      g: GuiaProgramacionInput,
      momento: "Entrada" | "Salida",
    ): GuiaProgramacionPayload => ({
      id: g.id ?? null,
      momento,
      id_proveedor: g.id_proveedor ?? null,
      id_proveedor_emisor: g.id_proveedor_emisor ?? g.id_proveedor ?? null,
      id_cliente: g.id_cliente ?? null,
      id_cliente_emisor: g.id_cliente_emisor ?? g.id_cliente ?? null,
      id_punto_origen: g.id_punto_origen ?? null,
      id_punto_destino: g.id_punto_destino ?? null,
      id_concesion: g.id_concesion ?? null,
      peso_guia_remision:
        g.peso_guia_remision !== "" && g.peso_guia_remision !== null
          ? Number(g.peso_guia_remision)
          : null,
      fecha_emision: g.fecha_emision || null,
      fecha_inicio_traslado: g.fecha_inicio_traslado || null,
      guia_remitente: g.guia_remitente.trim().toUpperCase(),
      guia_transportista: g.guia_transportista.trim().toUpperCase(),
      guia_remitente_archivo: g.guia_remitente_archivo,
      guia_transportista_archivo: g.guia_transportista_archivo,
    });

    const pushGuiaConArchivos = (
      g: GuiaProgramacionInput,
      momento: "Entrada" | "Salida",
    ) => {
      const indice = guiasPayload.length;
      guiasPayload.push(toPayload(g, momento));
      const archivos: { guia_remitente?: File; guia_transportista?: File } = {};
      if (g.guia_remitente_file)
        archivos.guia_remitente = g.guia_remitente_file;
      if (g.guia_transportista_file)
        archivos.guia_transportista = g.guia_transportista_file;
      if (Object.keys(archivos).length > 0) guiasArchivos[indice] = archivos;
    };

    if (form.tipo_ingreso === "Recepción de Mineral") {
      form.guias.forEach((g) => pushGuiaConArchivos(g, "Entrada"));
      if (form.incluir_guia_salida && guiaTieneDatos(form.guia_despacho)) {
        pushGuiaConArchivos(form.guia_despacho, "Salida");
      }
    } else if (form.tipo_ingreso === "Otros Servicios") {
      form.guias_clientes.forEach((g) => pushGuiaConArchivos(g, "Entrada"));
      if (form.incluir_guia_salida && guiaTieneDatos(form.guia_despacho)) {
        pushGuiaConArchivos(form.guia_despacho, "Salida");
      }
    } else if (form.tipo_ingreso === "Despacho de Mineral") {
      if (guiaTieneDatos(form.guia_entrada_despacho)) {
        pushGuiaConArchivos(form.guia_entrada_despacho, "Entrada");
      }
      if (guiaTieneDatos(form.guia_despacho)) {
        pushGuiaConArchivos(form.guia_despacho, "Salida");
      }
    } else {
      if (guiaTieneDatos(form.guia_entrada_despacho)) {
        pushGuiaConArchivos(form.guia_entrada_despacho, "Entrada");
      }
      if (form.incluir_guia_salida && guiaTieneDatos(form.guia_despacho)) {
        pushGuiaConArchivos(form.guia_despacho, "Salida");
      }
    }

    const payload: CrearProgramacionRequest = {
      id_empresa_transporte: form.id_empresa_transporte,
      id_vehiculo: form.id_vehiculo,
      id_tipo_vehiculo: form.id_tipo_vehiculo,
      id_conductor: form.id_conductor,
      id_sucursal: idSucursalFinal,
      fecha_estimada_llegada: form.fecha_estimada_llegada,
      id_vehiculo_carreta: form.id_vehiculo_carreta ?? null,
      observacion: form.observacion,
      tipo_ingreso: form.tipo_ingreso || null,
      id_despacho:
        form.tipo_ingreso === "Despacho de Mineral" ? form.id_despacho : null,
      proveedores:
        form.tipo_ingreso === "Recepción de Mineral" ? form.proveedores : [],
      clientes:
        form.tipo_ingreso === "Otros Servicios" ? form.clientes : [],
      guias: guiasPayload,
      guias_archivos: guiasArchivos,
    };

    setLoading(true);
    try {
      const nueva =
        esEdicion && programacion
          ? await ProgramarRecepcionService.actualizarProgramacion(
              programacion.id,
              payload,
            )
          : await ProgramarRecepcionService.crearProgramacion(payload);

      notifySuccess(
        esEdicion
          ? "Programación actualizada correctamente"
          : "Programación registrada correctamente",
      );
      onSuccess(nueva);
      reset();
      return true;
    } catch (e) {
      console.error(e);
      notifyError(
        extractErrorMessage(
          e,
          esEdicion
            ? "Error al actualizar la programación"
            : "Error al registrar la programación",
        ),
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleEmpresaCreada = useCallback(
    (nueva: EmpresaTransporteResponse) => {
      const resEmp: RES_EmpresaTransporte = {
        id_empresa_transporte: nueva.id,
        ruc: nueva.ruc,
        razon_social: nueva.razon_social,
        estado: nueva.estado,
      };
      setEmpresas((prev) => [
        resEmp,
        ...prev.filter((e) => e.id_empresa_transporte !== nueva.id),
      ]);
      setField("id_empresa_transporte", nueva.id);
    },
    [setField],
  );

  const handleVehiculoCreado = useCallback(
    (nuevo: RES_Vehiculo) => {
      setVehiculos((prev) => [
        nuevo,
        ...prev.filter((v) => v.id_vehiculo !== nuevo.id_vehiculo),
      ]);
      setField("id_vehiculo", nuevo.id_vehiculo);
    },
    [setField],
  );

  const handleClienteCreado = useCallback((nuevo: PlantaDestinoResponse) => {
    const item: ClienteCatalogItem = {
      id: nuevo.id,
      ruc: nuevo.ruc || null,
      razon_social: nuevo.razon_social,
      direccion: nuevo.direccion ?? null,
      para_venta_mineral: Boolean(nuevo.para_venta_mineral),
    };
    setClientesCatalog((prev) => [
      item,
      ...prev.filter((c) => c.id !== nuevo.id),
    ]);
    setForm((prev) => {
      if (
        prev.tipo_ingreso !== "Otros Servicios" ||
        prev.clientes.includes(nuevo.id)
      ) {
        return prev;
      }
      return {
        ...prev,
        clientes: [...prev.clientes, nuevo.id],
        guias_clientes: [...prev.guias_clientes, guiaClienteVacia(nuevo.id)],
      };
    });
  }, []);

  const handleProveedorCreado = useCallback(
    (nuevo: ProveedorResponse) => {
      const resProv: RES_Proveedor = {
        id_proveedor: nuevo.id_proveedor,
        razon_social: nuevo.razon_social,
        direccion: nuevo.direccion,
        documento: nuevo.ruc || nuevo.dni || null,
        telefono: nuevo.telefono,
      };
      setProveedores((prev) => [
        resProv,
        ...prev.filter((p) => p.id_proveedor !== nuevo.id_proveedor),
      ]);
      setProveedoresSeleccionados([
        ...form.proveedores.map(String),
        String(nuevo.id_proveedor),
      ]);
    },
    [form.proveedores, setProveedoresSeleccionados],
  );

  const handleCarretaCreada = useCallback(
    (nueva: RES_Vehiculo) => {
      setVehiculos((prev) => [
        nueva,
        ...prev.filter((v) => v.id_vehiculo !== nueva.id_vehiculo),
      ]);
      setField("id_vehiculo_carreta", nueva.id_vehiculo);
    },
    [setField],
  );

  const handleTipoVehiculoCreado = useCallback(
    (nuevo: RES_TipoVehiculo) => {
      setTiposVehiculo((prev) => [
        nuevo,
        ...prev.filter((t) => t.id_tipo_vehiculo !== nuevo.id_tipo_vehiculo),
      ]);
      setField("id_tipo_vehiculo", nuevo.id_tipo_vehiculo);
    },
    [setField],
  );

  const handleConductorCreado = useCallback(
    (nuevo: RES_Conductor) => {
      setConductores((prev) => [
        nuevo,
        ...prev.filter((c) => c.id_conductor !== nuevo.id_conductor),
      ]);
      setField("id_conductor", nuevo.id_conductor);
    },
    [setField],
  );

  const handlePuntoOrigenCreado = useCallback(
    (idProveedor: number, nuevo: PuntoGuiaItem) => {
      setPuntosOrigenPorProveedor((prev) => {
        const actuales = prev[idProveedor] ?? [];
        return {
          ...prev,
          [idProveedor]: [
            nuevo,
            ...actuales.filter((p) => p.id !== nuevo.id),
          ],
        };
      });
      updateGuiaProveedor(idProveedor, { id_punto_origen: nuevo.id });
    },
    [updateGuiaProveedor],
  );

  const handleConcesionCreada = useCallback(
    (idProveedor: number, nueva: ConcesionProveedorItem) => {
      setConcesionesPorProveedor((prev) => {
        const actuales = prev[idProveedor] ?? [];
        const idNueva = nueva.id;
        return {
          ...prev,
          [idProveedor]: [
            { ...nueva, es_del_proveedor: true },
            ...actuales.filter((c) => c.id !== idNueva),
          ],
        };
      });
      updateGuiaProveedor(idProveedor, { id_concesion: nueva.id });
    },
    [updateGuiaProveedor],
  );

  return {
    form,
    setField,
    setTipoIngreso,
    setDespachoSeleccionado,
    reset,
    submit,
    loading,
    esEdicion,
    empresas,
    vehiculos,
    proveedores,
    clientesCatalog,
    despachosActivos,
    tiposVehiculo,
    conductores,
    puntosOrigenPorProveedor,
    concesionesPorProveedor,
    loadingProveedorAux,
    puntosPorCliente,
    loadingClienteAux,
    puntosDestinoDespacho,
    loadingPuntosDestino,
    loadingEmpresas,
    loadingVehiculos,
    loadingProveedores,
    loadingClientes,
    loadingDespachos,
    loadingTiposVehiculo,
    loadingConductores,
    cargarCatalogos,
    cargarProgramacion,
    setProveedoresSeleccionados,
    setClientesSeleccionados,
    updateGuiaProveedor,
    removeArchivoGuiaProveedor,
    updateGuiaCliente,
    removeArchivoGuiaCliente,
    updateGuiaEntradaDespacho,
    removeArchivoGuiaEntradaDespacho,
    updateGuiaDespacho,
    removeArchivoGuiaDespacho,
    handleEmpresaCreada,
    handleVehiculoCreado,
    handleProveedorCreado,
    handleClienteCreado,
    handleCarretaCreada,
    handleTipoVehiculoCreado,
    handleConductorCreado,
    handlePuntoOrigenCreado,
    handleConcesionCreada,
  };
};
